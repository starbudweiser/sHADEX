import SwiftUI

/// Lueurs hors champ (sHADEX)
/// Un élément signalé hors de la zone visible envoie une lueur au bord, dans sa direction ; la cliquer y conduit.
///
/// `.signale("nom")` sur les éléments à signaler et `.recoitLesLueurs()` sur les autres, avant leur fond.
/// La zone défile elle-même. Les éléments hors champ doivent exister : `VStack` ou `Grid`, pas `LazyVStack`.
struct LueursHorsChamp<Contenu: View>: View {
    var portee: Double = 260 // sx:portee
    var hauteur: Double = 58 // sx:hauteur
    var force: Double = 0.9 // sx:force
    var duree: Double = 0.65 // sx:duree/1000
    var accent = Color(red: 0.984, green: 0.749, blue: 0.141)
    /// Défilement de départ, en points.
    var depart: CGFloat = 0
    @ViewBuilder var contenu: () -> Contenu

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var plan = PlanDesSignaux()
    @State private var position = ScrollPosition()
    @State private var vue = CGRect.zero // la zone visible, dans le contenu
    @State private var trajet: (de: CGFloat, a: CGFloat, t: Double)?
    @State private var recus: [UUID: Double] = [:] // lumière gardée un instant par l'élément qui vient d'entrer
    @State private var bouge = false

    var body: some View {
        let teintes = TeintesLueur(accent: accent, clair: theme == .light), lueurs = plan.signaux.map { lueur($0.key, $0.value) }
        TimelineView(.animation(paused: !bouge)) { temps in
            ScrollView {
                contenu()
                    .coordinateSpace(.named(PlanDesSignaux.repere))
                    .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { plan.hauteur = $0 }
                    .environment(plan)
                    .environment(\.lueurs, EtatDesLueurs(vue: vue, hauteur: hauteur, feux: lueurs, teintes: teintes))
            }
            .scrollPosition($position)
            .onChange(of: temps.date) { avant, apres in
                let dt = apres.timeIntervalSince(avant)
                avancer(dt > 0.1 ? 1 / 60 : dt)
            }
        }
        .onScrollGeometryChange(for: CGRect.self) { $0.visibleRect } action: { _, r in vue = r; suivre() }
        .onScrollPhaseChange { _, phase in if phase == .interacting { trajet = nil } }
        .overlay {
            ZStack { ForEach(lueurs) { bouton($0, teintes) } }
                .frame(maxWidth: .infinity, maxHeight: .infinity)
        }
        .clipped()
        .onAppear { if depart > 0 { position.scrollTo(y: depart) } }
    }

    /// Loin, la lueur est large et pâle ; proche, étroite et vive. Elle s'éteint à mesure que l'élément entre.
    private func lueur(_ id: UUID, _ s: Signal) -> Lueur {
        let dessus = vue.minY - s.cadre.maxY, dessous = s.cadre.minY - vue.maxY, d = max(dessus, dessous)
        let vu = min(max(-d / max(1, s.cadre.height), 0), 1), pres = exp(-max(d, 0) / portee)
        return Lueur(id: id, nom: s.nom, x: s.cadre.midX, base: s.cadre.width, largeur: vue.width * 1.15 * pow(1 - pres, 1.15) + s.cadre.width * 1.45 * pres, pres: pres,
                     eclat: (0.3 + 0.7 * pow(pres, 1.2)) * (1 - vu * vu * (3 - 2 * vu)) * force, haut: dessus > dessous, vu: vu,
                     recu: max(recus[id] ?? 0, vu < 1 ? vu * vu * (3 - 2 * vu) * 0.9 : 0))
    }

    private func bouton(_ l: Lueur, _ c: TeintesLueur) -> some View {
        let h = hauteur * (0.62 + 0.38 * l.pres), bord = l.haut ? Alignment.top : .bottom, lampe = c.lampe
        let halo = Gradient(stops: [(0.88, 0), (0.46, 0.26), (0.15, 0.58), (0, 1)].map { .init(color: lampe.opacity($0.0), location: $0.1) })
        let fil = Gradient(stops: [.init(color: lampe.opacity(0), location: 0), .init(color: lampe.opacity(0.8), location: 0.29), .init(color: c.vif, location: 0.5), .init(color: lampe.opacity(0.8), location: 0.71), .init(color: lampe.opacity(0), location: 1)])
        return Button { conduire(l.id) } label: { Color.clear.contentShape(.rect) }
            .buttonStyle(.plain)
            .frame(width: l.base, height: h)
            .background(alignment: bord) {
                EllipticalGradient(gradient: halo, center: .center, startRadiusFraction: 0, endRadiusFraction: 0.5)
                    .frame(width: l.largeur, height: h * 2).offset(y: l.haut ? -h : h)
                    .allowsHitTesting(false)
            }
            .overlay(alignment: bord) {
                LinearGradient(gradient: fil, startPoint: .leading, endPoint: .trailing).frame(width: l.largeur * 0.86, height: 0.8 + 1.1 * l.pres).allowsHitTesting(false)
            }
            .opacity(l.eclat)
            .position(x: l.x, y: l.haut ? h / 2 : vue.height - h / 2)
            .allowsHitTesting(l.vu <= 0.4)
            .accessibilityHidden(l.vu > 0.4)
            .accessibilityLabel(l.nom)
            .accessibilityHint(l.haut ? "Plus haut" : "Plus bas")
    }

    private func conduire(_ id: UUID) {
        guard let c = plan.signaux[id]?.cadre else { return }
        let but = min(max(c.midY - vue.height / 2, 0), max(0, plan.hauteur - vue.height))
        if calme { position.scrollTo(y: but) } else { trajet = (vue.minY, but, 0); bouge = true }
    }

    /// En entrant, l'élément garde la lumière un instant, puis redevient calme.
    private func suivre() {
        for (id, s) in plan.signaux {
            let l = lueur(id, s)
            if l.vu >= 1, recus[id] == nil { recus[id] = calme ? 0 : 0.9; bouge = true }
            if l.vu <= 0, recus[id] != nil { recus[id] = nil }
        }
    }

    private func avancer(_ dt: Double) {
        if var t = trajet {
            t.t += dt
            let a = min(1, t.t / duree)
            position.scrollTo(y: t.de + (t.a - t.de) * a * a * (3 - 2 * a))
            trajet = a < 1 ? t : nil
        }
        for (id, r) in recus where r > 0 { recus[id] = max(0, r - dt / 0.75) }
        bouge = trajet != nil || recus.values.contains { $0 > 0 }
    }
}

extension View {
    /// L'élément à signaler. Son contenu peut lire `\.eclatDuSignal` (0 à 1) pour rester lisible quand il s'allume.
    func signale(_ nom: String, arrondi: CGFloat = 12) -> some View { modifier(SousLesLueurs(nom: nom, arrondi: arrondi)) }
    /// Une tuile ordinaire : près du bord, sa tranche s'éclaire du côté de la source.
    func recoitLesLueurs(arrondi: CGFloat = 12) -> some View { modifier(SousLesLueurs(nom: nil, arrondi: arrondi)) }
}

extension EnvironmentValues {
    @Entry var eclatDuSignal = 0.0
    @Entry fileprivate var lueurs = EtatDesLueurs()
}

private struct Signal { var nom: String, cadre: CGRect }
private struct Lueur: Identifiable { var id: UUID, nom: String, x: CGFloat, base: CGFloat, largeur: CGFloat, pres: Double, eclat: Double, haut: Bool, vu: Double, recu: Double }
private struct EtatDesLueurs { var vue = CGRect.zero, hauteur = 1.0, feux: [Lueur] = [], teintes = TeintesLueur(accent: .orange, clair: false) }

@Observable @MainActor private final class PlanDesSignaux {
    nonisolated static let repere = "shadex.lueurs"
    var signaux: [UUID: Signal] = [:]
    var hauteur: CGFloat = .infinity
}

private struct TeintesLueur {
    var lampe: Color, vif: Color, coeur: Color, bord: Color

    init(accent: Color, clair: Bool) {
        let creme = Color(red: 1, green: 0.965, blue: 0.894)
        lampe = clair ? accent.mix(with: Color(red: 0.94, green: 0.44, blue: 0.06), by: 0.55, in: .device) : accent.mix(with: Color(red: 1, green: 0.518, blue: 0.212), by: 0.48, in: .device)
        vif = creme.mix(with: accent, by: clair ? 0.7 : 0.25, in: .device)
        coeur = creme.mix(with: lampe, by: 0.62, in: .device)
        bord = creme.mix(with: lampe, by: 0.92, in: .device)
    }
}

private struct SousLesLueurs: ViewModifier {
    var nom: String?, arrondi: CGFloat
    @Environment(PlanDesSignaux.self) private var plan: PlanDesSignaux?
    @Environment(\.lueurs) private var etat
    @State private var id = UUID()
    @State private var cadre = CGRect.zero

    func body(content: Content) -> some View {
        let recu = nom == nil ? 0 : etat.feux.first { $0.id == id }?.recu ?? 0, (e, haut) = eclairage, forme = RoundedRectangle(cornerRadius: arrondi), c = etat.teintes
        content
            .environment(\.eclatDuSignal, recu)
            .background {
                if recu > 0 {
                    forme.fill(EllipticalGradient(colors: [c.coeur, c.bord], center: UnitPoint(x: 0.5, y: 0.46), endRadiusFraction: 1))
                        .shadow(color: c.lampe.opacity(0.58), radius: 15).opacity(recu)
                }
            }
            .overlay {
                if e > 0.02 {
                    forme.fill(LinearGradient(colors: [c.lampe.opacity(0.34), c.lampe.opacity(0)], startPoint: haut ? .top : .bottom, endPoint: UnitPoint(x: 0.5, y: haut ? 0.62 : 0.38)))
                        .overlay { forme.strokeBorder(c.vif, lineWidth: 1.3).mask(alignment: haut ? .top : .bottom) { Rectangle().frame(height: arrondi * 0.4) } }
                        .opacity(e).allowsHitTesting(false)
                }
            }
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .named(PlanDesSignaux.repere)) } action: { r in
                cadre = r
                if let nom { plan?.signaux[id] = Signal(nom: nom, cadre: r) }
            }
            .onDisappear { plan?.signaux[id] = nil }
    }

    /// La lueur la plus forte ici, et le bord d'où elle vient.
    private var eclairage: (Double, Bool) {
        guard cadre.maxY > etat.vue.minY, cadre.minY < etat.vue.maxY else { return (0, false) }
        return etat.feux.filter { $0.eclat > 0.01 }.map { f in
            let loin = max(0, f.haut ? cadre.minY - etat.vue.minY : etat.vue.maxY - cadre.maxY), dx = (cadre.midX - f.x) / (f.largeur * 0.5)
            return (f.eclat * exp(-loin / (etat.hauteur * 0.42)) * exp(-dx * dx * 1.6), f.haut)
        }.max { $0.0 < $1.0 } ?? (0, false)
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    private let signales = [1: "Erreur de la ligne 1", 20: "Erreur de la ligne 7", 27: "Erreur de la ligne 10"]

    var body: some View {
        LueursHorsChamp(depart: 263) {
            Grid(horizontalSpacing: 17, verticalSpacing: 17) {
                ForEach(0..<12) { rang in
                    GridRow { ForEach(0..<3) { colonne in tuile(rang * 3 + colonne) } }
                }
            }
            .padding(20)
        }
        .scrollIndicators(.hidden)
        .frame(width: 448, height: 312)
        .background(teinte(0x1C1C1F, 0xE1D6BD))
        .clipShape(.rect(cornerRadius: 21))
        .overlay(RoundedRectangle(cornerRadius: 21).strokeBorder(teinte(0x303035, 0xC0B08C)))
    }

    @ViewBuilder private func tuile(_ i: Int) -> some View {
        let lignes = EssaiLignes(a: [0.58, 0.44, 0.66, 0.5, 0.62, 0.4, 0.54][i % 7], b: [0.34, 0.46, 0.3, 0.4, 0.26][i % 5], signale: signales[i] != nil)
            .frame(maxWidth: .infinity, alignment: .bottomLeading).frame(height: 80, alignment: .bottomLeading)
        Group { if let nom = signales[i] { lignes.signale(nom) } else { lignes.recoitLesLueurs() } }
            .background {
                RoundedRectangle(cornerRadius: 12).fill(teinte(0x1B1B1E, 0xBDAC85)).offset(y: 2)
                RoundedRectangle(cornerRadius: 12).fill(teinte(0x2C2C31, 0xF7F1E3))
            }
    }

    private func teinte(_ sombre: Int, _ clair: Int) -> Color {
        let v = theme == .dark ? sombre : clair
        return Color(red: Double(v >> 16 & 255) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255)
    }
}

private struct EssaiLignes: View {
    var a: CGFloat, b: CGFloat, signale: Bool
    @Environment(\.eclatDuSignal) private var eclat

    var body: some View {
        VStack(alignment: .leading, spacing: 7) {
            Capsule().fill(signale ? AnyShapeStyle(Color(red: 0.95, green: 0.63, blue: 0.1).mix(with: Color(red: 0.29, green: 0.17, blue: 0.016), by: eclat)) : AnyShapeStyle(.secondary.opacity(0.75)))
                .frame(width: 92 * a, height: 7.2)
            Capsule().fill(.secondary.opacity(0.4)).frame(width: 92 * b, height: 5.4)
        }
        .padding([.leading, .bottom], 16)
    }
}

#Preview { Essai() }
