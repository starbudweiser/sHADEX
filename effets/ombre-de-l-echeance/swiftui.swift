import SwiftUI

/// Ombre de l'échéance (sHADEX)
/// L'ombre d'un jalon s'allonge et sa lumière se réchauffe quand l'échéance approche ; dépassée, il est dans la nuit.
struct OmbreDeLEcheance<Donnee: Identifiable, Contenu: View>: View {
    /// Six jalons au plus, du plus lointain au plus proche.
    var elements: [Donnee]
    /// Jours restants, négatifs une fois l'échéance dépassée.
    var jours: (Donnee) -> Double
    /// Clic : sept jours de plus. Flèches et VoiceOver : un jour. À l'appli d'enregistrer la nouvelle valeur.
    var reporter: (Donnee, Double) -> Void
    var taille = CGSize(width: 86, height: 122)
    var espacement: CGFloat = 41
    /// Matière du sol ; sans valeur, elle suit le thème. Le sol se fond dans la page, quel que soit son fond.
    var sol: Color?
    var horizon: Double = 4 // sx:horizon
    var longueur: Double = 1.3 // sx:longueur
    var ombre: Double = 0.9 // sx:ombre
    var duree: Double = 0.7 // sx:duree/1000
    /// Reçoit l'élément, le nombre de jours à afficher et la couleur d'encre du moment.
    @ViewBuilder var contenu: (Donnee, Int, Color) -> Contenu

    @Environment(\.colorScheme) private var theme
    @Environment(\.displayScale) private var echelle
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var course: (de: [Double], vers: [Double], depart: Date)?
    @FocusState private var vise: Donnee.ID?

    var body: some View {
        TimelineView(.animation(paused: course == nil)) { temps in
            let restants = affiches(temps.date)
            HStack(spacing: espacement) {
                ForEach(Array(elements.enumerated()), id: \.element.id) { i, e in jalon(e, restants[i]) }
            }
            .background { calque(restants) }
        }
        .onChange(of: elements.map(jours)) { avant, apres in
            course = calme || avant.count != apres.count ? nil : (course == nil ? avant : affiches(.now), apres, .now)
        }
        .task(id: course?.depart) {
            guard course != nil else { return }
            try? await Task.sleep(for: .seconds(duree + 0.05))
            if !Task.isCancelled { course = nil }
        }
    }

    /// Les jours montrés à un instant : ils glissent vers leur nouvelle valeur, puis se posent.
    private func affiches(_ date: Date) -> [Double] {
        guard let course, course.vers.count == elements.count else { return elements.map(jours) }
        let a = min(max(date.timeIntervalSince(course.depart) / duree, 0), 1), e = 1 - pow(1 - a, 3)
        return zip(course.de, course.vers).map { $0 + ($1 - $0) * e }
    }

    private func jalon(_ e: Donnee, _ restants: Double) -> some View {
        let l = LumiereJalon(jours: restants, horizon: horizon, clair: theme == .light), n = Int(restants.rounded())
        let forme = UnevenRoundedRectangle(topLeadingRadius: 8.4, bottomLeadingRadius: 2.4, bottomTrailingRadius: 2.4, topTrailingRadius: 8.4)
        return contenu(e, n, l.encre)
            .frame(width: taille.width, height: taille.height)
            .background {
                forme.fill(l.dessus).offset(y: -4) // le chant du dessus
                forme.fill(l.face).shadow(color: l.lueur.opacity(0.8), radius: 11)
                forme.fill(l.arete).mask(alignment: .leading) { Rectangle().frame(width: 1.8) }
            }
            .overlay {
                LinearGradient(colors: [l.lueur.opacity(0.55), l.lueur.opacity(0.15), l.lueur.opacity(0)], startPoint: .bottom, endPoint: UnitPoint(x: 0.5, y: 0.8)).clipShape(forme)
                forme.strokeBorder(l.braise, lineWidth: 1.4)
                if vise == e.id { forme.stroke(.primary, lineWidth: 2).padding(-6) }
            }
            .contentShape(.rect)
            .onTapGesture { reporter(e, 7) }
            .focusable(interactions: .activate).focused($vise, equals: e.id).focusEffectDisabled()
            .onKeyPress(keys: [.upArrow, .rightArrow, .downArrow, .leftArrow]) { touche in
                reporter(e, touche.key == .upArrow || touche.key == .rightArrow ? 1 : -1)
                return .handled
            }
            .accessibilityElement(children: .combine)
            .accessibilityValue(n < 0 ? "En retard de \(-n) jours" : "Dans \(n) jours")
            .accessibilityAdjustableAction { reporter(e, $0 == .increment ? 1 : -1) }
    }

    private func calque(_ restants: [Double]) -> some View {
        let h = taille.height, cote = h * 1.25 - taille.width / 2, haut = h * 0.8, pas = taille.width + espacement
        return GeometryReader { g in
            let jalons = restants.prefix(6).enumerated().flatMap { i, r -> [Float] in
                let c = exp(-max(r, 0) / horizon), angle = (8 + 50 * c) * .pi / 180, long = (0.22 + 1.05 * c) * longueur // il descend et il tourne
                return [cote + taille.width / 2 + Double(i) * pas, haut + h, taille.width / 2, h, sin(angle) * long, cos(angle) * long, c, LumiereJalon.nuit(r)].map { Float($0) }
            }
            Rectangle().colorEffect(ShaderLibrary.shadexCadran(
                .float(1 / echelle), .floatArray(jalons), .float(8.4), .float(pas), .float(ombre), .float(theme == .dark ? 0 : 1),
                .float4(g.size.width / 2, haut + h * 1.12, g.size.width / 2, h * 1.9), .color(sol ?? (theme == .dark ? Color(red: 0.255, green: 0.243, blue: 0.23) : Color(red: 0.944, green: 0.908, blue: 0.832)))))
        }
        .padding(EdgeInsets(top: -haut, leading: -cote, bottom: -h * 2.02, trailing: -cote))
        .allowsHitTesting(false).accessibilityHidden(true)
    }
}

/// Couleurs d'un jalon à contre-jour : la face ne reçoit que la lumière du ciel, elle se teinte et s'assombrit.
private struct LumiereJalon {
    let face: Color, dessus: Color, arete: Color, braise: Color, lueur: Color, encre: Color

    static func nuit(_ jours: Double) -> Double { palier(0.35, -0.9, jours) }
    private static func palier(_ a: Double, _ b: Double, _ x: Double) -> Double { let t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

    init(jours: Double, horizon: Double, clair: Bool) {
        let c = exp(-max(jours, 0) / horizon), nuit = Self.nuit(jours), or = Self.palier(0.1, 0.7, c) * (1 - nuit)
        func meler(_ a: [Double], _ b: [Double], _ k: Double) -> [Double] { zip(a, b).map { $0 + ($1 - $0) * k } }
        func teinte(_ v: [Double], _ o: Double = 1) -> Color { Color(red: v[0], green: v[1], blue: v[2]).opacity(o) }
        let chaud = meler([1, 0.97, 0.92], [1, 0.72, 0.38], or)
        let f = zip(clair ? [0.985, 0.95, 0.885] : [0.33, 0.32, 0.31], [0.1, 0.24, 0.42]).map { $0 * (1 - or * $1 * (clair ? 0.75 : 1)) * (1 - nuit * (clair ? 0.74 : 0.6)) }
        face = teinte(f)
        dessus = teinte(meler(f, chaud, (clair ? 0.5 : 0.42) * (1 - nuit) * (0.55 + 0.45 * or)), 1 - Self.palier(0.3, 0.9, nuit))
        arete = teinte(chaud, (1 - nuit) * (0.28 + 0.62 * or))
        braise = teinte([1, 0.47, 0.18], nuit * 0.85)
        lueur = teinte([1, 0.4, 0.12], nuit * (clair ? 0.7 : 0.5))
        encre = teinte(meler(clair ? [0.2, 0.17, 0.11] : [0.92, 0.88, 0.81], [1, 0.56, 0.27], nuit))
    }
}

// MARK: - Essai

private struct EssaiJalon: Identifiable { let id: Int; var jours: Double; let a: CGFloat, b: CGFloat }

struct Essai: View {
    @State private var jalons = [(12, 62, 40), (5, 74, 52), (1, 56, 68), (-2, 70, 44)].enumerated().map { EssaiJalon(id: $0.offset, jours: $0.element.0, a: $0.element.1, b: $0.element.2) }
    private let depart: [Double] = [12, 5, 1, -2]

    var body: some View {
        OmbreDeLEcheance(elements: jalons, jours: \.jours) { jalon, d in
            // au-delà de deux semaines, retour à la date d'origine
            let i = jalon.id, but = jalons[i].jours + d
            jalons[i].jours = but > 14 ? depart[i] : but
        } contenu: { jalon, jours, encre in
            VStack(alignment: .leading, spacing: 9) {
                Text(jours < 0 ? "\u{2212}\(-jours)" : "\(jours)").font(.system(size: 41, weight: .semibold)).monospacedDigit().tracking(-0.8).fixedSize()
                Spacer(minLength: 0)
                Capsule().frame(width: 58 * jalon.a / 100, height: 7.2).opacity(0.5)
                Capsule().frame(width: 58 * jalon.b / 100, height: 6).opacity(0.28)
            }
            .foregroundStyle(encre)
            .padding(EdgeInsets(top: 8, leading: 14, bottom: 14, trailing: 14))
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .scaleEffect(0.86).offset(y: -66)
    }
}

#Preview { Essai() }
