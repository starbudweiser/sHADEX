import SwiftUI

/// Duplication par division (sHADEX)
/// L'objet dupliqué s'étire, se pince et se sépare ; repasser `divise` à faux fait se rejoindre les deux moitiés.
struct Mitose<Carte: View>: View {
    var divise: Bool
    /// distance entre les deux cartes une fois séparées, puis coin et marge intérieure de la carte
    var ecart: CGFloat = 48
    var rayon: CGFloat = 28
    var marge: CGFloat = 14
    /// couleur du corps ; sans valeur, un gris chaud selon le thème
    var fond: Color?
    var duree: Double = 0.95 // sx:duree
    var rebond: Double = 0.5 // sx:rebond
    var marque: Double = 2 // sx:marque
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141) // sx:couleur
    /// contenu de la carte, sans son fond ; `true` pour la copie
    @ViewBuilder var carte: (Bool) -> Carte

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var taille = CGSize.zero
    @State private var t = 0.0
    @State private var sens = 0.0
    @State private var avant: Date?
    @State private var eteint = true
    @State private var veille: Task<Void, Never>?

    var body: some View {
        TimelineView(.animation(paused: sens == 0)) { instant in
            let g = Division(t: t, L: taille.width, H: taille.height, R: rayon, ecart: ecart, marge: marge, duree: duree, rebond: rebond)
            ZStack {
                if g.L > 0 { corps(g) }
                exemplaire(false, g)
                exemplaire(true, g).opacity(t > 0 ? 1 : 0).allowsHitTesting(t > 0).accessibilityHidden(!divise)
                if g.L > 0 {
                    let trait = LinearGradient(colors: [ton.opacity(g.rompu ? 1 : 0), ton], startPoint: UnitPoint(x: 0.5 + g.creux * 0.2 / largeur, y: 0),
                                               endPoint: UnitPoint(x: 0.5 + (g.creux + g.L / 2) / largeur, y: 0))
                    g.moitie(1).offsetBy(dx: largeur / 2, dy: g.H / 2).stroke(trait, lineWidth: 2)
                        .opacity(eteint || t <= 0 ? 0 : min(1, max(0, g.g * 1.3 - 0.15)))
                        .allowsHitTesting(false)
                }
            }
            .frame(width: largeur, height: taille.height)
            .onChange(of: instant.date) { _, date in avancer(date) }
        }
        .onChange(of: divise, initial: true) { ancien, nouveau in
            if ancien == nouveau { t = nouveau ? duree + Division.detente : 0 } else { lancer() }
        }
    }

    private var largeur: CGFloat { max(1, 2 * taille.width + ecart) }
    private var ton: Color { theme == .dark ? couleur : couleur.mix(with: Color(red: 0.541, green: 0.247, blue: 0), by: 0.42, in: .device) }

    private func corps(_ g: Division) -> some View {
        let peau = g.corps.offsetBy(dx: largeur / 2, dy: g.H / 2)
        return ZStack {
            peau.fill(theme == .dark ? .black.opacity(0.34) : Color(red: 0.353, green: 0.239, blue: 0.071).opacity(0.2))
                .offset(x: g.H * 0.015, y: g.H * 0.06).blur(radius: g.H * 0.06)
            peau.fill(fond ?? (theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89)))
            peau.stroke(.primary.opacity(theme == .dark ? 0.14 : 0.22), lineWidth: 1)
        }
        .allowsHitTesting(false)
    }

    private func exemplaire(_ copie: Bool, _ g: Division) -> some View {
        carte(copie).fixedSize()
            .onGeometryChange(for: CGSize.self) { $0.size } action: { if !copie { taille = $0 } }
            .clipShape(g.decoupe(copie ? 1 : -1))
            .offset(x: (copie ? 1 : -1) * g.s / 2)
    }

    private func lancer() {
        veille?.cancel()
        eteint = false
        guard !calme else { t = divise ? duree + Division.detente : 0; return finir() }
        avant = nil
        sens = divise ? 1 : -1.5
    }

    private func avancer(_ date: Date) {
        guard sens != 0 else { return }
        let dt = avant.map { min(0.034, date.timeIntervalSince($0)) } ?? 1 / 60, fin = duree + Division.detente
        avant = date
        // au retour, la détente se rembobine vite : seule la fusion se regarde
        t = min(fin, max(0, t + sens * dt * (sens < 0 && t > duree + 0.12 ? 3 : 1)))
        if sens > 0 ? t >= fin : t <= 0 { finir() }
    }

    private func finir() {
        sens = 0
        guard divise else { return }
        veille = Task {
            try? await Task.sleep(for: .seconds(max(0, marque - Division.detente)))
            if !Task.isCancelled { withAnimation(.easeInOut(duration: 0.5)) { eteint = true } }
        }
    }
}

/// Géométrie à l'instant t, origine au milieu : écartement des centres, col, creux et contours.
private struct Division {
    static let detente = 0.75
    let t: Double, L: Double, H: Double, R: Double, marge: Double, fin: Double
    var s = 0.0, col = 0.0, creux = 0.0, g = 1.0, a = 0.0, rompu = false
    /// bord intérieur haut d'une moitié, du col vers l'extérieur, y compté vers le haut
    var bord: [CGPoint] = []

    init(t: Double, L: Double, H: Double, R: Double, ecart: Double, marge: Double, duree: Double, rebond: Double) {
        (self.t, self.L, self.H, self.R, self.marge, fin) = (t, L, H, R, marge, duree + Self.detente)
        let sb = L * 1.05, n = 34
        rompu = t >= duree
        if !rompu {
            let q = t / duree
            g = max(0, (q - 0.16) / 0.84)
            s = sb * (0.55 * Self.doux(q) + 0.45 * pow(sin(q * .pi / 2), 1.6))
            col = H / 2 * pow(cos(g * .pi / 2), 0.9)
            creux = L * (0.2 + 0.2 * g)
        } else {
            let u = t - duree, amorti = 13 - 7 * rebond, w = 6 + 12 * rebond
            // le reste d'oscillation est éteint avant la fin pour un arrêt sans à-coup
            let reste = 1 - Self.doux(min(1, max(0, (u - Self.detente * 0.6) / (Self.detente * 0.4))))
            s = L + ecart + (sb - L - ecart) * exp(-amorti * u) * (cos(w * u) + amorti / w * sin(w * u)) * reste
            a = exp(-(17 - 7 * rebond) * u) * cos((10 + 13 * rebond) * u) * reste
            creux = L * 0.4
        }
        bord = (0...n).map { i in
            let u = Double(i) / Double(n), k = u * u * (3 - 2 * u)
            guard rompu else { return CGPoint(x: creux * u, y: col + (H / 2 - col) * k) }
            let y = H / 2 * k, dy = y - (H / 2 - R), droit = s / 2 - L / 2 + (dy > 0 ? R - max(0, R * R - dy * dy).squareRoot() : 0)
            // pointe d'étirement, arrondie de plus en plus à mesure qu'elle se rétracte
            let rond = 0.004 + 0.5 * min(1, max(0, 1 - a)), v = min(1, hypot(k, rond * (1 - k)))
            return CGPoint(x: droit + (creux * (0.5 - sin(asin(1 - 2 * v) / 3)) - droit) * a, y: y)
        }
    }

    private static func doux(_ u: Double) -> Double { u * u * u * (u * (6 * u - 15) + 10) }

    /// une moitié, du col au col ; `c` vaut 1 à droite, -1 à gauche
    func moitie(_ c: Double) -> Path {
        Path { p in
            p.addLines(bord.map { CGPoint(x: c * $0.x, y: -$0.y) })
            bout(&p, c, -1)
            for q in bord.reversed() { p.addLine(to: CGPoint(x: c * q.x, y: q.y)) }
            if rompu { p.closeSubpath() }
        }
    }

    private func bout(_ p: inout Path, _ c: Double, _ v: Double) {
        let x = c * (s / 2 + L / 2), r = min(R, H / 2)
        p.addArc(tangent1End: CGPoint(x: x, y: v * H / 2), tangent2End: CGPoint(x: x, y: -v * H / 2), radius: r)
        p.addArc(tangent1End: CGPoint(x: x, y: -v * H / 2), tangent2End: CGPoint(x: x - c * L / 2, y: -v * H / 2), radius: r)
    }

    /// avant la rupture : un seul contour continu ; ensuite, deux
    var corps: Path {
        if rompu { var p = moitie(1); p.addPath(moitie(-1)); return p }
        return Path { p in
            p.addLines(bord.reversed().map { CGPoint(x: -$0.x, y: -$0.y) } + bord.map { CGPoint(x: $0.x, y: -$0.y) })
            bout(&p, 1, -1)
            p.suivre(bord.reversed().map { CGPoint(x: $0.x, y: $0.y) } + bord.map { CGPoint(x: -$0.x, y: $0.y) })
            bout(&p, -1, 1)
            p.closeSubpath()
        }
    }

    /// le contenu est coupé net sur la ligne médiane et garde sa marge le long du creux
    func decoupe(_ c: Double) -> Path {
        guard t > 0, t < fin, L > 0 else { return Path(CGRect(x: -4000, y: -4000, width: 8000, height: 8000)) }
        var sol: [CGPoint] = []
        for i in bord.indices {
            let a = bord[max(0, i - 1)], b = bord[min(bord.count - 1, i + 1)], l = max(1e-6, hypot(b.x - a.x, b.y - a.y))
            let q = CGPoint(x: bord[i].x + (b.y - a.y) / l * marge, y: bord[i].y - (b.x - a.x) / l * marge)
            if q.y > 0.2, rompu || sol.last.map({ q.x >= $0.x - 0.01 }) ?? true { sol.append(q) }
        }
        // la jointure reste invisible tant que l'écart tient en quelques points, puis un trait fin la marque
        let milieu = min(2, H * 0.013) * Self.doux(min(1, max(0, (s - 4) / 14))) / 2
        if !rompu, col > marge + 0.2 { sol = [CGPoint(x: milieu, y: sol.first?.y ?? 0)] + sol.filter { $0.x > milieu } }
        guard let haut = sol.last?.y else { return Path() }
        sol.append(CGPoint(x: s / 2 + L / 2, y: haut))
        func vers(_ p: CGPoint, _ v: Double) -> CGPoint { CGPoint(x: c * p.x - c * s / 2 + L / 2, y: H / 2 - v * p.y) }
        return Path { p in p.addLines(sol.map { vers($0, 1) } + sol.reversed().map { vers($0, -1) }); p.closeSubpath() }
    }
}

private extension Path {
    /// suite de segments reliée au tracé en cours
    mutating func suivre(_ points: [CGPoint]) { for p in points { addLine(to: p) } }
}

// MARK: - Essai

struct Essai: View {
    @State private var divise = false

    var body: some View {
        Mitose(divise: divise) { copie in
            VStack(spacing: 12) {
                EssaiDecor().frame(width: 168, height: 142).clipShape(RoundedRectangle(cornerRadius: 16)).padding(.bottom, 8)
                Capsule().fill(.secondary).opacity(0.7).frame(width: 84, height: 9)
                Capsule().fill(.secondary).opacity(0.4).frame(width: 50, height: 9)
            }
            .frame(width: 168, height: 208, alignment: .top).padding(14)
            .contentShape(Rectangle())
            .onTapGesture { divise.toggle() }
            .accessibilityElement()
            .accessibilityLabel(copie ? "Copie" : "Original")
            .accessibilityAddTraits(.isButton)
            .accessibilityAction { divise.toggle() }
        }
    }
}

/// décor dessiné : une colline au couchant
private struct EssaiDecor: View {
    var body: some View {
        ZStack {
            LinearGradient(colors: [Color(red: 0.42, green: 0.34, blue: 0.36), Color(red: 0.91, green: 0.66, blue: 0.4)], startPoint: .top, endPoint: .bottom)
            Circle().fill(Color(red: 1, green: 0.87, blue: 0.62)).frame(width: 34).offset(x: 34, y: 2)
            Ellipse().fill(Color(red: 0.45, green: 0.29, blue: 0.24)).frame(width: 220, height: 110).offset(x: -52, y: 66)
            Ellipse().fill(Color(red: 0.27, green: 0.18, blue: 0.17)).frame(width: 240, height: 100).offset(x: 58, y: 82)
        }
    }
}

#Preview { Essai() }
