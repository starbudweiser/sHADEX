import SwiftUI

/// Sillage des changements (sHADEX)
/// Une valeur qui change garde l'ancienne et le sens à côté d'elle, jusqu'à ce qu'on la regarde.
struct SillageDesChangements: ViewModifier {
    /// Texte affiché ; « 1 234,5 € », « −3 % » ou « 1,2 Go » sont comparés comme des nombres.
    let valeur: String
    var force: Double = 0.9 // sx:force
    var duree: Double = 0.5 // sx:duree/1000
    var hausse = Color(red: 0.227, green: 0.616, blue: 0.408) // sx:hausse
    var baisse = Color(red: 0.812, green: 0.416, blue: 0.298) // sx:baisse
    var ancienne = true // sx:ancienne

    private enum Sens { case hausse, baisse, autre }
    @State private var derniere: String?
    @State private var origine: String?
    @State private var trace: (sens: Sens, avant: String) = (.autre, "")
    @Environment(\.isFocused) private var clavier
    @Environment(\.locale) private var langue
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        let vue = origine != nil
        content
            .accessibilityHint(vue ? "\(mot), avant : \(trace.avant)" : "")
            .overlay(alignment: .leading) {
                HStack(spacing: 5) {
                    Image(systemName: trace.sens == .hausse ? "arrowtriangle.up.fill" : trace.sens == .baisse ? "arrowtriangle.down.fill" : "circle.fill")
                        .imageScale(.small)
                        .scaleEffect(trace.sens == .autre ? 0.5 : 0.8)
                    if ancienne { Text(trace.avant).monospacedDigit() }
                }
                .fontWeight(.medium)
                .foregroundStyle(teinte)
                .fixedSize()
                .scaleEffect(0.75, anchor: .trailing)
                .accessibilityHidden(true)
                .allowsHitTesting(false)
                .opacity(vue ? force : 0)
                .offset(x: vue || calme ? 0 : 4)
                .alignmentGuide(.leading) { $0.width + 10 }
                // apparition rapide, effacement lent après un court délai
                .animation(calme ? nil : vue ? .timingCurve(0.25, 0.1, 0.25, 1, duration: 0.22) : .timingCurve(0.25, 0.1, 0.25, 1, duration: duree).delay(0.2), value: vue)
            }
            .contentShape(Rectangle())
            .onHover { if $0 { origine = nil } }
            .onChange(of: clavier) { if clavier { origine = nil } }
            .onChange(of: valeur, initial: true) { relever() }
    }

    private var teinte: Color {
        switch trace.sens {
        case .hausse: hausse.mix(with: .primary, by: 0.2)
        case .baisse: baisse.mix(with: .primary, by: 0.2)
        case .autre: .secondary
        }
    }

    private var mot: String { trace.sens == .hausse ? "en hausse" : trace.sens == .baisse ? "en baisse" : "modifié" }

    /// « origine » reste la première valeur non vue : plusieurs changements se cumulent.
    private func relever() {
        let texte = valeur.trimmingCharacters(in: .whitespaces)
        // pendant un chargement, on garde la dernière vraie valeur
        if ["", "-", "–", "—", "…", "...", "n/a"].contains(texte.lowercased()) { return }
        let avant = origine ?? derniere
        derniere = texte
        guard let avant, let sens = comparer(avant, texte) else { origine = nil; return }
        trace = (sens, avant)
        origine = avant
    }

    private func comparer(_ avant: String, _ apres: String) -> Sens? {
        if avant == apres { return nil }
        guard let a = lireNombre(avant), let b = lireNombre(apres) else { return .autre }
        return a == b ? nil : b > a ? .hausse : .baisse
    }

    /// Lit un nombre affiché ; rend nil pour un texte, une date, une heure ou une plage.
    private func lireNombre(_ texte: String) -> Double? {
        let s = texte.filter { !" \u{a0}\u{202f}'\t".contains($0) }.replacingOccurrences(of: "\u{2212}", with: "-")
        guard let m = s.wholeMatch(of: #/(\()?([^\d()+\-.,:/]{0,4})([+-])?([^\d()+\-.,:/]{0,4})(\d+(?:[.,]\d+)*)([^\d:\-][^\d]{0,7}?)??(\))?/#), (m.1 == nil) == (m.7 == nil) else { return nil }
        let brut = String(m.5), unite = String(m.6 ?? "")
        let anglais = langue.language.languageCode == .english, francais = langue.language.languageCode == .french
        var n = brut
        if brut.contains(","), brut.contains("."), let decimale = brut.last(where: { $0 == "," || $0 == "." }) {
            if brut.filter({ $0 == decimale }).count > 1 { return nil }
            n = brut.filter { $0.isNumber || $0 == decimale }.replacingOccurrences(of: ",", with: ".")
        } else if let sep = brut.first(where: { !$0.isNumber }) {
            let groupes = brut.split(separator: sep)
            let milliers = groupes.dropFirst().allSatisfy { $0.count == 3 } && groupes[0] != "0"
                && (groupes.count > 2 || (sep == "," ? anglais : !anglais && !francais))
            if groupes.count > 2 && !milliers { return nil }
            n = milliers ? groupes.joined() : brut.replacingOccurrences(of: ",", with: ".")
        }
        let echelles: [(String, Double)] = [("Md", 1e9), ("k", 1e3), ("K", 1e3), ("M", 1e6), ("G", 1e9), ("T", 1e12)]
        let echelle = echelles.first { e in unite.hasPrefix(e.0) && (unite.count == e.0.count || "oB€$".contains(unite.dropFirst(e.0.count).first!)) }?.1 ?? 1
        return Double(n).map { $0 * echelle * (m.3 == "-" || m.1 != nil ? -1 : 1) }
    }
}

extension View {
    /// À poser sur la valeur, avant sa police : Text(cours).sillage(cours).font(.title).
    /// La trace s'écrit à gauche, aux trois quarts de la taille : lui laisser la place.
    func sillage(_ valeur: String) -> some View {
        modifier(SillageDesChangements(valeur: valeur))
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var tirage = 0
    @Environment(\.colorScheme) private var theme

    private let tirages = [[128, 64, 42], [146, 51, 42], [119, 77, 42], [137, 77, 39]]

    var body: some View {
        VStack(spacing: 0) {
            ForEach(0..<3) { i in
                let valeur = "\(tirages[tirage][i])"
                HStack {
                    Text(["Commandes", "Retours", "Avis"][i]).foregroundStyle(.secondary)
                    Spacer()
                    Text(valeur).sillage(valeur).font(.title.bold()).monospacedDigit()
                }
                .font(.title3)
                .padding(.horizontal, 28)
                .frame(height: 80)
                .overlay(alignment: .top) { Rectangle().fill(.primary.opacity(i > 0 ? 0.1 : 0)).frame(height: 1) }
                .focusable()
            }
        }
        .frame(width: 420)
        .background(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 14))
        .overlay(RoundedRectangle(cornerRadius: 14).strokeBorder(.primary.opacity(0.1)))
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        // un clic à côté des valeurs les fait changer ; passer sur l'une d'elles efface sa trace
        .onTapGesture { tirage = tirage % 3 + 1 }
    }
}

#Preview { Essai() }
