import SwiftUI

/// Un événement de la frise ; `debut` et `duree` sont en jours.
struct EvenementFrise {
    var debut: Double, duree: Double, rangee: Int
    var couleur: Color
}

/// Frise élastique (sHADEX)
/// La frise s'écarte sous le curseur : les jours visés s'ouvrent en heures, les autres se resserrent sans disparaître.
struct FriseElastique: View {
    var jours: Int
    /// L'instant présent, en jours depuis le début de la frise.
    var maintenant: Double
    var evenements: [EvenementFrise]
    var libelle = "Jour affiché"
    var ouverture: Double = 6 // sx:ouverture
    var joursOuverts: Double = 3 // sx:jours
    var ressort: Double = 0.62 // sx:ressort
    /// Couleur de l'instant présent ; sans valeur, un ambre adapté au thème.
    var accent: Color?

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    // Écarts à l'instant présent, en jours : le centre ouvert, et celui qu'un clic a retenu.
    @State private var ecart = 0.0
    @State private var repos = 0.0
    @State private var taille = CGSize(width: 206, height: 96)
    @FocusState private var vise: Bool

    var body: some View {
        DessinFrise(centre: maintenant + ecart, echelle: echelle, maintenant: maintenant, evenements: evenements, couleur: couleur)
            .aspectRatio(206.0 / 96, contentMode: .fit)
            .onGeometryChange(for: CGSize.self) { $0.size } action: { taille = $0 }
            .contentShape(.rect)
            .onContinuousHover { if case .active(let p) = $0 { aller(lire(p)) } else { aller(repos) } }
            .onTapGesture { repos = lire($0); aller(repos) } // un clic garde ce jour ouvert
            .gesture(DragGesture(minimumDistance: 4).onChanged { aller(lire($0.location)) }.onEnded { _ in aller(repos) })
            .overlay { if vise { RoundedRectangle(cornerRadius: 10).stroke(couleur, lineWidth: 2).padding(-10) } }
            .focusable(interactions: .activate).focused($vise).focusEffectDisabled()
            .onKeyPress(keys: [.leftArrow, .rightArrow, .home, .end, .escape]) { touche in
                switch touche.key {
                case .home: retenir(0.5)
                case .end: retenir(Double(jours) - 0.5)
                case .escape: retenir(maintenant)
                default: avancer(touche.key == .leftArrow ? -1 : 1)
                }
                return .handled
            }
            .accessibilityElement()
            .accessibilityLabel(libelle)
            .accessibilityValue("\(min(jours, Int(maintenant + ecart) + 1))")
            .accessibilityAdjustableAction { avancer($0 == .increment ? 1 : -1) }
    }

    private var couleur: Color { accent ?? (theme == .dark ? Color(red: 0.984, green: 0.749, blue: 0.141) : Color(red: 0.851, green: 0.467, blue: 0.024)) }
    private var echelle: EchelleFrise { EchelleFrise(jours: Double(jours), gain: ouverture - 1, demi: joursOuverts / 2) }

    private func aller(_ but: Double) {
        withAnimation(calme ? nil : .spring(response: 2 * .pi / 19, dampingFraction: ressort)) { ecart = but }
    }
    private func retenir(_ jour: Double) {
        repos = min(max(jour, 0.5), Double(jours) - 0.5) - maintenant
        aller(repos)
    }
    private func avancer(_ pas: Double) { retenir((maintenant + repos).rounded(.down) + pas + 0.5) }

    /// Le centre à viser pour que l'instant agrandi se trouve exactement sous le curseur.
    private func lire(_ p: CGPoint) -> Double {
        let x = min(max(p.x / max(1, taille.width), 0), 1)
        var a = 0.0, b = Double(jours)
        for _ in 0..<22 { let m = (a + b) / 2; if echelle.place(m, centre: m) < x { a = m } else { b = m } }
        return (a + b) / 2 - maintenant
    }
}

/// Du temps vers la largeur (0 à 1) : une densité continue dont le total est constant, la frise ne déborde donc jamais.
private struct EchelleFrise {
    var jours: Double, gain: Double, demi: Double

    func place(_ t: Double, centre: Double) -> Double {
        let a = brut(0, centre)
        return (brut(t, centre) - a) / (brut(jours, centre) - a)
    }
    private func brut(_ t: Double, _ centre: Double) -> Double {
        let d = 0.2, s = t - centre // intégrale d'un plateau adouci
        return t + gain * d * (lnexp((s + demi) / d) - lnexp((s - demi) / d))
    }
    private func lnexp(_ x: Double) -> Double { x > 30 ? x : log(1 + exp(x)) }
}

private struct DessinFrise: View, @preconcurrency Animatable {
    var centre: Double
    var echelle: EchelleFrise, maintenant: Double, evenements: [EvenementFrise], couleur: Color
    var animatableData: Double { get { centre } set { centre = newValue } }

    var body: some View {
        Canvas { dessin, taille in
            let u = taille.height / 96, l = taille.width / u, bas = 82.0, n = Int(echelle.jours)
            func x(_ t: Double) -> Double { echelle.place(t, centre: centre) * l }
            func cadre(_ x: Double, _ y: Double, _ l: Double, _ h: Double) -> CGRect { CGRect(x: x * u, y: y * u, width: l * u, height: h * u) }
            func trait(_ x: Double, _ y1: Double, _ y2: Double) -> Path { Path { $0.move(to: .init(x: x * u, y: y1 * u)); $0.addLine(to: .init(x: x * u, y: y2 * u)) } }
            let bords = (0...n).map { x(Double($0)) }

            for i in 0..<n {
                let large = bords[i + 1] - bords[i], ouvert = passe(13, 24, large)
                let fond = Path(roundedRect: cadre(bords[i] + 0.5, 0, max(0, large - 1), bas), cornerRadius: min(3, large * 0.3) * u)
                dessin.fill(fond, with: .color(.primary.opacity(0.035 + 0.045 * ouvert)))
                for h in [6, 12, 18] where ouvert > 0 {
                    let xh = x(Double(i) + Double(h) / 24), midi = h == 12
                    dessin.stroke(trait(xh, bas - (midi ? 6.5 : 4), bas - 1), with: .color(.secondary.opacity(0.6 * ouvert)), lineWidth: 1)
                    let vu = midi ? passe(22, 28, large) : passe(28, 33, large)
                    dessin.draw(Text("\(h)").font(.system(size: 4.8 * u)).monospacedDigit().foregroundStyle(.secondary.opacity(0.75 * vu)), at: .init(x: xh * u, y: (bas - 10.7) * u))
                }
            }
            for (i, y, o) in dates(bords, l) {
                let present = i == Int(maintenant)
                let texte = Text("\(i + 1)").font(.system(size: 7.4 * u, weight: present ? .bold : .semibold)).monospacedDigit()
                dessin.draw(texte.foregroundStyle(present ? AnyShapeStyle(couleur) : AnyShapeStyle(.secondary.opacity(o))), at: .init(x: y * u, y: 91.3 * u))
            }
            for e in evenements {
                let a = x(e.debut), large = max(4.2, x(e.debut + e.duree) - a), h = 9.5 * (0.62 + 0.38 * passe(4, 16, large))
                let place = cadre(min(max(a, 0.5), l - large - 0.5), 13 + Double(e.rangee) * 15 + (9.5 - h) / 2, large, h)
                dessin.fill(Path(roundedRect: place, cornerRadius: min(place.width, place.height) / 2), with: .color(e.couleur))
            }
            let ici = x(maintenant)
            dessin.stroke(trait(ici, 5, bas), with: .color(couleur), style: .init(lineWidth: 1.5, lineCap: .round))
            dessin.fill(Path(ellipseIn: cadre(ici - 2.1, 1.9, 4.2, 4.2)), with: .color(couleur))
        }
    }

    /// Aujourd'hui d'abord, puis les jours les plus ouverts, puis le début des semaines, jamais l'un contre l'autre.
    private func dates(_ bords: [Double], _ l: Double) -> [(Int, Double, Double)] {
        let present = Int(maintenant), n = bords.count - 1
        func poids(_ i: Int) -> Double { i == present ? 99 : bords[i + 1] - bords[i] + (i % 7 == 0 ? 4 : 0) }
        var posees: [(Int, Double, Double)] = []
        for i in (0..<n).sorted(by: { poids($0) > poids($1) }) {
            let milieu = min(max((bords[i] + bords[i + 1]) / 2, 4), l - 4)
            let base = i == present || i % 7 == 0 ? 1 : passe(12, 15.5, bords[i + 1] - bords[i])
            let voisin = posees.filter { $0.2 > 0.25 }.map { abs($0.1 - milieu) }.min() ?? 99
            posees.append((i, milieu, base * passe(10.5, 13.5, voisin)))
        }
        return posees
    }

    private func passe(_ a: Double, _ b: Double, _ x: Double) -> Double {
        let t = min(max((x - a) / (b - a), 0), 1)
        return t * t * (3 - 2 * t)
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let a = teinte(0xC8975A, 0xBE8640), b = teinte(0x8F9D7D, 0x7B8A65), c = teinte(0xA2798A, 0x91697C)
        let evenements: [(Double, Double, Int, Color)] = [
            (0.4, 1.9, 0, a), (2.4, 0.35, 1, b), (3.2, 0.5, 0, c), (3.7, 1.6, 2, b), (4.9, 0.4, 1, a), (6.35, 0.45, 0, b), (6.7, 2.1, 1, c),
            (8.4, 0.4, 2, a), (9.38, 0.42, 0, a), (10.3, 0.32, 1, b), (10.72, 1.1, 0, c), (11.25, 0.4, 2, a), (11.76, 0.34, 1, b), (12.36, 0.5, 0, b),
            (12.6, 1.3, 2, c), (14.4, 0.4, 1, a), (15.3, 2.2, 0, a), (16.5, 0.4, 2, b), (17.4, 0.5, 1, c), (18.4, 0.4, 0, b), (18.9, 1.6, 2, a),
        ]
        FriseElastique(jours: 21, maintenant: 11.625, evenements: evenements.map { EvenementFrise(debut: $0.0, duree: $0.1, rangee: $0.2, couleur: $0.3) })
            .frame(width: 444)
            .padding(24)
            .background(teinte(0x1C1C1F, 0xF7F1E3), in: .rect(cornerRadius: 26))
            .overlay(RoundedRectangle(cornerRadius: 26).strokeBorder(teinte(0x303035, 0xD6C9AB)))
    }

    private func teinte(_ sombre: Int, _ clair: Int) -> Color {
        let v = theme == .dark ? sombre : clair
        return Color(red: Double(v >> 16 & 255) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255)
    }
}

#Preview { Essai() }
