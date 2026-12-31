import SwiftUI

/// Jours en semaines (sHADEX)
/// Changer d'échelle regroupe les barres sous vos yeux : celles d'une semaine se rejoignent, puis s'égalisent en leur moyenne.
struct JoursEnSemaines: View {
    var valeurs: [Double] // une par jour ; les jours d'une semaine incomplète à la fin sont ignorés
    var enSemaines: Bool
    var par = 7 // barres par groupe
    var teintes: [Color]? // une par semaine, reprises dans l'ordre ; par défaut, des terres mates
    var duree: Double = 0.95 // sx:duree
    var decalage: Double = 0.12 // sx:decalage
    var fantome: Double = 0.17 // sx:fantome

    @State private var vise: (semaine: Int, jour: Int)?
    @State private var pose = true // plus rien ne bouge : les chiffres au survol sont permis
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let n = valeurs.count / par, max = valeurs.max() ?? 1, couleurs = teintes ?? terres
        GeometryReader { g in
            // une semaine garde la même place dans les deux échelles
            let vide = g.size.width * 0.034, large = (g.size.width - vide * CGFloat(n - 1)) / CGFloat(Swift.max(1, n))
            HStack(spacing: vide) {
                ForEach(0..<n, id: \.self) { s in
                    let jours = Array(valeurs[(s * par)..<(s * par + par)]), ici = pose && vise?.semaine == s
                    SemaineBarres(jours: jours, max: max, teinte: couleurs[s % couleurs.count], fantome: fantome, recul: decalage * Double(n - 1), retard: Double(s) * decalage,
                                  p: enSemaines ? 1 : 0, etale: ici && enSemaines ? 1 : 0, jour: ici && !enSemaines ? vise?.jour : nil, efface: pose && vise != nil && !ici)
                        .animation(calme ? nil : .linear(duration: duree), value: enSemaines)
                        .animation(calme ? nil : .easeOut(duration: 0.25), value: ici)
                        .accessibilityElement()
                        .accessibilityLabel("Semaine \(s + 1)")
                        .accessibilityValue(enSemaines ? "moyenne \(Int((jours.reduce(0, +) / Double(par)).rounded()))" : jours.map { "\(Int($0.rounded()))" }.joined(separator: ", "))
                }
            }
            .contentShape(Rectangle())
            .onContinuousHover { phase in
                guard case .active(let p) = phase, n > 0 else { vise = nil; return }
                let s = min(n - 1, Swift.max(0, Int(p.x / (large + vide))))
                vise = (s, min(par - 1, Swift.max(0, Int((p.x - CGFloat(s) * (large + vide)) / (large / CGFloat(par))))))
            }
        }
        .onChange(of: enSemaines) { vise = nil; pose = false }
        .task(id: enSemaines) { try? await Task.sleep(for: .seconds(calme ? 0 : duree)); if !Task.isCancelled { pose = true } }
    }

    private var terres: [Color] {
        theme == .dark
            ? [Color(red: 0.553, green: 0.518, blue: 0.455), Color(red: 0.655, green: 0.561, blue: 0.408), Color(red: 0.741, green: 0.561, blue: 0.333), Color(red: 0.812, green: 0.541, blue: 0.282)]
            : [Color(red: 0.545, green: 0.502, blue: 0.412), Color(red: 0.631, green: 0.522, blue: 0.31), Color(red: 0.71, green: 0.498, blue: 0.235), Color(red: 0.725, green: 0.416, blue: 0.173)]
    }
}

/// une semaine : un seul tracé pour ses barres, donc aucune couture quand elles se touchent
private struct SemaineBarres: View, Animatable {
    var jours: [Double], max: Double, teinte: Color, fantome: Double, recul: Double, retard: Double
    var p: Double, etale: Double // 0 : jours, 1 : semaine ; etale : au survol, la moyenne rouvre ses jours
    var jour: Int?, efface: Bool

    nonisolated var animatableData: AnimatablePair<Double, Double> {
        get { AnimatablePair(p, etale) }
        set { p = newValue.first; etale = newValue.second }
    }

    var body: some View {
        let n = jours.count, moyenne = jours.reduce(0, +) / Double(n)
        let t = borner(p * (1 + recul) - retard)
        let joint = doux(borner(t / 0.58)) // les barres se rapprochent
        let egal = doux(borner((t - 0.36) / 0.64)) * (1 - etale) // puis leurs sommets s'égalisent
        GeometryReader { g in
            let W = g.size.width, H = g.size.height, u = H / 104, haut = H - 13 * u, pas = W / CGFloat(n), plein = pas * 0.66
            let barres = jours.indices.map { j in
                let x = CGFloat(j) * pas + entre((pas - plein) / 2, j > 0 ? -0.3 : 0, joint)
                let l = entre(plein, pas + (j > 0 ? 0.3 : 0) + (j < n - 1 ? 0.3 : 0), joint)
                let h = entre(jours[j], moyenne, egal) / max * haut
                let dehors = entre(1.7, 4, joint) * u, dedans = 1.7 * (1 - joint) * u
                return UnevenRoundedRectangle(topLeadingRadius: j > 0 ? dedans : dehors, topTrailingRadius: j < n - 1 ? dedans : dehors).path(in: CGRect(x: x, y: H - h, width: l, height: h))
            }
            // au-dessus des voisines plus hautes, pour ne jamais les recouvrir
            let sommet = jour.map { j in jours[Swift.max(0, j - 1)...min(n - 1, j + 1)].max()! } ?? entre(jours.max()!, moyenne, egal)
            UnevenRoundedRectangle(topLeadingRadius: 4 * u, topTrailingRadius: 4 * u)
                .fill(teinte.opacity(fantome)).frame(height: moyenne / max * haut).frame(maxHeight: .infinity, alignment: .bottom)
            Path { c in for (j, b) in barres.enumerated() where j != jour { c.addPath(b) } }
                .fill(teinte).opacity(efface || jour != nil ? 0.42 : 1)
                .animation(.easeOut(duration: 0.22), value: efface || jour != nil)
            if let jour { barres[jour].fill(teinte) }
            Text(Int((jour.map { jours[$0] } ?? moyenne).rounded()), format: .number)
                .font(.system(size: 7.4 * u, weight: .semibold)).monospacedDigit()
                .fixedSize()
                .position(x: jour.map { (CGFloat($0) + 0.5) * pas } ?? W / 2, y: H - sommet / max * haut - 7 * u)
                .opacity(jour != nil ? 1 : borner((t - 0.72) / 0.28))
                .transaction { if jour != nil { $0.animation = nil } }
        }
    }

    private func borner(_ a: Double) -> Double { min(1, Swift.max(0, a)) }
    private func doux(_ t: Double) -> Double { t * t * t * (t * (6 * t - 15) + 10) }
    private func entre(_ a: Double, _ b: Double, _ t: Double) -> Double { a + (b - a) * t }
}

// MARK: - Essai

struct Essai: View {
    private let valeurs: [Double] = [34, 42, 38, 47, 51, 22, 18, 40, 45, 52, 49, 58, 27, 23, 37, 44, 41, 50, 46, 24, 17, 48, 55, 61, 57, 66, 35, 28]
    @State private var enSemaines = false
    @State private var scenario: Task<Void, Never>?
    @Namespace private var choix
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let sombre = theme == .dark
        VStack(spacing: 18) {
            HStack(spacing: 0) {
                ForEach([false, true], id: \.self) { s in
                    Button { scenario?.cancel(); enSemaines = s } label: {
                        Text(s ? "Semaines" : "Jours").font(.system(size: 13, weight: .semibold))
                            .foregroundStyle(enSemaines == s ? .primary : .secondary)
                            .frame(width: 92, height: 27)
                            .background { if enSemaines == s { RoundedRectangle(cornerRadius: 8).fill(sombre ? Color(red: 0.251, green: 0.251, blue: 0.275) : Color(red: 0.827, green: 0.773, blue: 0.643)).matchedGeometryEffect(id: "choix", in: choix) } }
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain).accessibilityAddTraits(enSemaines == s ? .isSelected : [])
                }
            }
            .padding(3)
            .background(sombre ? Color(red: 0.047, green: 0.047, blue: 0.055) : Color(red: 0.902, green: 0.863, blue: 0.769), in: .rect(cornerRadius: 11))
            .animation(calme ? nil : .timingCurve(0.3, 0.7, 0.2, 1, duration: 0.28), value: enSemaines)
            JoursEnSemaines(valeurs: valeurs, enSemaines: enSemaines).frame(width: 382, height: 203)
        }
        .padding(EdgeInsets(top: 21, leading: 29, bottom: 27, trailing: 29))
        .background(sombre ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 23))
        .overlay { RoundedRectangle(cornerRadius: 23).strokeBorder(.primary.opacity(0.1)).allowsHitTesting(false) }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay(alignment: .bottomTrailing) {
            Button("Rejouer", systemImage: "arrow.counterclockwise") {
                scenario?.cancel()
                scenario = Task {
                    if enSemaines { enSemaines = false; try? await Task.sleep(for: .seconds(1.2)) }
                    guard !Task.isCancelled else { return }
                    enSemaines = true
                    try? await Task.sleep(for: .seconds(1.6))
                    if !Task.isCancelled { enSemaines = false }
                }
            }
            .labelStyle(.iconOnly).buttonStyle(.plain).foregroundStyle(.secondary).padding(18)
        }
    }
}

#Preview { Essai() }
