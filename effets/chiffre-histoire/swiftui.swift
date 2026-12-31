import SwiftUI

/// Chiffre et son histoire (sHADEX)
/// Le grand chiffre est rempli par la courbe de ses valeurs passées ; la parcourir remonte le temps.
struct ChiffreHistoire: View {
    /// Une valeur par jour, de la plus ancienne à celle d'aujourd'hui (deux au moins).
    var valeurs: [Double]
    var taille: CGFloat = 200
    /// Changer ce nombre rejoue l'historique, du premier jour à aujourd'hui.
    var lecture = 0
    var libelle = "Valeur du jour"
    var format: (Double) -> String = { $0.formatted(.number.precision(.fractionLength(0)).grouping(.never)) }
    var clair: Double = 0.17 // sx:clair
    var duree: Double = 2.3 // sx:duree
    var jours = true // sx:jours
    /// Couleur du point ; sans valeur, un ambre adapté au thème.
    var accent: Color?

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var ici = Double.infinity // jour montré, fractionnaire pendant le glissement
    @State private var cible = Double.infinity
    @State private var film: (temps: Double, de: Double)?
    @State private var bouge = false
    @FocusState private var vise: Bool

    private var dernier: Double { Double(valeurs.count - 1) }
    private var jour: Double { min(ici, dernier) }

    var body: some View {
        let courbe = CourbeHistoire(valeurs: valeurs, corps: taille)
        TimelineView(.animation(paused: !bouge)) { temps in
            ZStack(alignment: .topLeading) {
                chiffre.opacity(clair)
                chiffre.opacity(0.32).mask { AireHistoire(courbe: courbe, jusqua: dernier) }
                chiffre.mask { AireHistoire(courbe: courbe, jusqua: jour) }
            }
            .overlay { Canvas { dessin, zone in tracer(courbe, dans: &dessin, zone) } .padding(-taille * 0.06) }
            .onChange(of: temps.date) { avant, apres in
                let dt = apres.timeIntervalSince(avant)
                avancer(dt > 0.1 ? 1 / 60 : dt)
            }
        }
        .contentShape(.rect)
        .overlay { if vise { RoundedRectangle(cornerRadius: 12).stroke(couleur, lineWidth: 2).padding(-8) } }
        .modifier(ParcoursHistoire(vise: { aller(($0 - 0.012) / 0.973 * dernier) }, quitte: { aller(dernier) }))
        .focusable(interactions: .activate).focused($vise).focusEffectDisabled()
        .onKeyPress(keys: [.leftArrow, .rightArrow, .home, .end]) { touche in
            let but = min(cible, dernier)
            aller(touche.key == .home ? 0 : touche.key == .end ? dernier : but + (touche.key == .leftArrow ? -1 : 1))
            return .handled
        }
        .onChange(of: vise) { if !vise { aller(dernier) } }
        .onChange(of: lecture) {
            guard !calme else { return }
            film = (0, jour)
            bouge = true
        }
        .accessibilityElement()
        .accessibilityLabel(libelle)
        .accessibilityValue(format(valeurs[Int(jour.rounded())]))
        .accessibilityAdjustableAction { aller(min(cible, dernier) + ($0 == .increment ? 1 : -1)) }
    }

    private var couleur: Color { accent ?? (theme == .dark ? Color(red: 0.984, green: 0.749, blue: 0.141) : Color(red: 0.851, green: 0.467, blue: 0.024)) }

    private var chiffre: some View {
        Text(format(valeurs[Int(jour.rounded())]))
            .font(.system(size: taille, weight: .heavy)).monospacedDigit().tracking(-taille * 0.03)
            .fixedSize()
            .alignmentGuide(.top) { $0[.firstTextBaseline] - taille * 0.794 }
            .frame(height: taille * 0.98, alignment: .top)
    }

    /// Le fil de la courbe, les repères des jours et le point, avec une marge pour que rien ne soit coupé.
    private func tracer(_ courbe: CourbeHistoire, dans dessin: inout GraphicsContext, _ zone: CGSize) {
        let marge = taille * 0.06, l = zone.width - marge * 2, bas = taille * 0.98
        dessin.translateBy(x: marge, y: marge)
        dessin.stroke(courbe.ligne(l, jusqua: dernier), with: .color(.primary.opacity(0.3)), style: .init(lineWidth: taille * 0.0065 + 0.4, lineCap: .round, lineJoin: .round))
        if jours {
            for k in valeurs.indices {
                let p = max(0, 1 - abs(Double(k) - jour) / 1.6), x = courbe.x(Double(k), l)
                let trait = Path { $0.move(to: .init(x: x, y: bas)); $0.addLine(to: .init(x: x, y: bas - taille * (0.012 + 0.026 * p))) }
                dessin.stroke(trait, with: .color(.secondary.opacity(0.34 + 0.6 * p)), style: .init(lineWidth: taille * 0.009 + 0.3, lineCap: .round))
            }
        }
        let r = taille * 0.032 + 0.6, bord = taille * 0.0085 + 0.2
        let point = CGRect(x: courbe.x(jour, l) - r, y: courbe.y(jour) - r, width: r * 2, height: r * 2)
        dessin.fill(Path(ellipseIn: point.insetBy(dx: -bord, dy: -bord)), with: .style(.background))
        dessin.fill(Path(ellipseIn: point.insetBy(dx: bord, dy: bord)), with: .color(couleur))
    }

    private func aller(_ but: Double) {
        ici = jour
        film = nil
        cible = min(max(but.rounded(), 0), dernier)
        if calme { ici = cible } else { bouge = true }
    }

    private func avancer(_ dt: Double) {
        if let (temps, de) = film {
            // retour rapide au premier jour, puis lecture jusqu'à aujourd'hui
            let p = min(1, (temps + dt) / duree), q = (p - 0.16) / 0.84
            film = (temps + dt, de)
            ici = p < 0.16 ? de * (1 - doux(p / 0.16)) : dernier * (doux(q) * 0.6 + q * 0.4)
            if p == 1 { film = nil; cible = dernier; ici = dernier; bouge = false }
        } else {
            ici = jour + (min(cible, dernier) - jour) * (1 - exp(-dt / 0.07))
            if abs(cible - ici) < 0.01 { ici = cible; bouge = false }
        }
    }

    private func doux(_ t: Double) -> Double { t * t * (3 - 2 * t) }
}

/// Le survol, ou le doigt qui glisse, en fraction de la largeur.
private struct ParcoursHistoire: ViewModifier {
    var vise: (Double) -> Void, quitte: () -> Void
    @State private var largeur: CGFloat = 1

    func body(content: Content) -> some View {
        content
            .onGeometryChange(for: CGFloat.self) { $0.size.width } action: { largeur = max(1, $0) }
            .onContinuousHover { if case .active(let p) = $0 { vise(p.x / largeur) } else { quitte() } }
            .gesture(DragGesture(minimumDistance: 4).onChanged { vise($0.location.x / largeur) }.onEnded { _ in quitte() })
    }
}

/// Courbe lissée (Catmull-Rom) : le point suit exactement le bord du remplissage.
private struct CourbeHistoire {
    var valeurs: [Double], corps: CGFloat

    func lire(_ d: Double) -> Double {
        let n = valeurs.count, i = min(max(Int(d), 0), n - 2), f = d - Double(i)
        let v = (i - 1...i + 2).map { valeurs[min(max($0, 0), n - 1)] }
        let b = v[2] - v[0], c = 2 * v[0] - 5 * v[1] + 4 * v[2] - v[3], a = 3 * v[1] - v[0] - 3 * v[2] + v[3]
        return 0.5 * (2 * v[1] + b * f + c * f * f + a * f * f * f)
    }
    func x(_ d: Double, _ l: CGFloat) -> CGFloat { l * (0.012 + 0.973 * d / Double(valeurs.count - 1)) }
    /// La courbe occupe la hauteur utile des chiffres : jamais tout à fait vide, jamais tout à fait plein.
    func y(_ d: Double) -> CGFloat {
        let bas = valeurs.min() ?? 0, haut = valeurs.max() ?? 1
        return corps * (0.655 - 0.49 * (lire(d) - bas) / (haut == bas ? 1 : haut - bas))
    }
    func ligne(_ l: CGFloat, jusqua d: Double) -> Path {
        Path { p in
            p.move(to: .init(x: x(0, l), y: y(0)))
            for q in stride(from: 0.2, to: d, by: 0.2) { p.addLine(to: .init(x: x(q, l), y: y(q))) }
            p.addLine(to: .init(x: x(d, l), y: y(d)))
        }
    }
}

private struct AireHistoire: Shape {
    var courbe: CourbeHistoire, jusqua: Double

    func path(in r: CGRect) -> Path {
        let fin = jusqua >= Double(courbe.valeurs.count - 1) ? r.width + 9 : courbe.x(jusqua, r.width)
        var p = courbe.ligne(r.width, jusqua: jusqua)
        for (x, y) in [(fin, courbe.y(jusqua)), (fin, r.height), (-4, r.height), (-4, courbe.y(0))] { p.addLine(to: .init(x: x, y: y)) }
        p.closeSubpath()
        return p
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var lecture = 0

    var body: some View {
        ChiffreHistoire(
            valeurs: [512, 548, 531, 586, 624, 603, 571, 590, 642, 688, 715, 702, 661, 634, 648, 695, 742, 781, 768, 729, 705, 718, 764, 812, 839, 861, 832, 806, 823, 847],
            taille: 230, lecture: lecture
        )
        .foregroundStyle(theme == .dark ? Color(red: 0.953, green: 0.918, blue: 0.847) : Color(red: 0.11, green: 0.094, blue: 0.055))
        .backgroundStyle(theme == .dark ? Color(red: 0.075, green: 0.075, blue: 0.086) : Color(red: 0.925, green: 0.89, blue: 0.816))
        .onTapGesture { lecture += 1 } // toucher le chiffre rejoue ses trente jours
    }
}

#Preview { Essai() }
