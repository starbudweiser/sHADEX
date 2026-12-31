import SwiftUI

/// Sélection fusionnée (sHADEX)
/// Les éléments choisis d'une grille se soudent sous un seul contour, comme des gouttes qui se touchent.
struct GrilleFusionnee<Donnee: Identifiable, Tuile: View>: View {
    var elements: [Donnee]
    @Binding var choisis: Set<Donnee.ID>
    var colonnes = 4
    var espace: CGFloat = 18
    /// rayon des coins de vos tuiles
    var rayon: CGFloat = 14
    var raccord: Double = 22 // sx:raccord
    var marge: Double = 6 // sx:marge
    var duree: Double = 0.5 // sx:duree
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141) // sx:couleur
    @ViewBuilder var tuile: (Donnee) -> Tuile

    @Environment(\.colorScheme) private var theme
    @State private var cadres: [Int: CGRect] = [:]
    @State private var ajoute: Bool?
    @FocusState private var focus: Int?

    var body: some View {
        LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: espace), count: colonnes), spacing: espace) {
            ForEach(Array(elements.enumerated()), id: \.element.id) { i, e in
                let choisi = choisis.contains(e.id)
                tuile(e)
                    .onGeometryChange(for: CGRect.self) { $0.frame(in: .named("fusion")) } action: { cadres[i] = $0 }
                    .overlay {
                        if focus == i { RoundedRectangle(cornerRadius: max(2, rayon - 5)).strokeBorder(.primary, lineWidth: 2).padding(5) }
                    }
                    .focusable(interactions: .activate)
                    .focusEffectDisabled()
                    .focused($focus, equals: i)
                    .onKeyPress(keys: [.space, .return, .leftArrow, .rightArrow, .upArrow, .downArrow]) { clavier($0.key, i) }
                    .accessibilityElement(children: .combine)
                    .accessibilityAddTraits(choisi ? [.isButton, .isSelected] : .isButton)
                    .accessibilityAction { basculer(i, !choisi) }
            }
        }
        .overlay(alignment: .topLeading) {
            ContourFusionne(choisis: elements.map { choisis.contains($0.id) }, cadres: elements.indices.map { cadres[$0] ?? .zero },
                            colonnes: colonnes, rayon: rayon, raccord: raccord, marge: marge, duree: duree, ton: ton,
                            fond: couleur.mix(with: Color(red: 0.847, green: 0.263, blue: 0.122), by: 0.38, in: .device).opacity(0.24))
        }
        .coordinateSpace(.named("fusion"))
        .contentShape(Rectangle())
        .gesture(balayage)
    }

    private var ton: Color { theme == .dark ? couleur : couleur.mix(with: Color(red: 0.541, green: 0.247, blue: 0), by: 0.42, in: .device) }

    /// un clic ajoute ou retire ; en glissant, le geste s'applique à toutes les tuiles traversées
    private var balayage: some Gesture {
        DragGesture(minimumDistance: 0, coordinateSpace: .named("fusion"))
            .onChanged { g in
                guard let i = elements.indices.first(where: { cadres[$0]?.contains(g.location) == true }) else { return }
                if ajoute == nil { ajoute = !choisis.contains(elements[i].id) }
                basculer(i, ajoute == true)
            }
            .onEnded { _ in ajoute = nil }
    }

    private func basculer(_ i: Int, _ choisi: Bool) {
        if choisi { choisis.insert(elements[i].id) } else { choisis.remove(elements[i].id) }
    }

    private func clavier(_ touche: KeyEquivalent, _ i: Int) -> KeyPress.Result {
        let sauts: [KeyEquivalent: Int] = [.leftArrow: -1, .rightArrow: 1, .upArrow: -colonnes, .downArrow: colonnes]
        guard let saut = sauts[touche] else { basculer(i, !choisis.contains(elements[i].id)); return .handled }
        if elements.indices.contains(i + saut), abs(saut) > 1 || (i + saut) / colonnes == i / colonnes { focus = i + saut }
        return .handled
    }
}

/// Une tuile dans le contour : présence `p`, vitesse `v`, côté d'où la matière arrive ou s'arrache.
private struct Goutte { var choisi = false, p = 0.0, v = 0.0, sens: CGVector?, part = false }

private enum Forme {
    case bloc(CGPoint, CGFloat, CGFloat, CGFloat)
    case col(CGPoint, CGPoint, CGFloat)
}

/// Le contour : union lissée de rectangles arrondis dans un champ de distances, relevée en vraies courbes.
private struct ContourFusionne: View {
    var choisis: [Bool], cadres: [CGRect], colonnes: Int, rayon: CGFloat
    var raccord: Double, marge: Double, duree: Double, ton: Color, fond: Color

    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var gouttes: [Goutte] = []
    @State private var contour = Path()
    @State private var avant: Date?
    @State private var anime = false

    var body: some View {
        TimelineView(.animation(paused: !anime)) { instant in
            ZStack {
                contour.fill(fond)
                contour.stroke(ton, style: StrokeStyle(lineWidth: 2, lineJoin: .round))
            }
            .onChange(of: instant.date) { _, date in avancer(date) }
        }
        .onChange(of: choisis, initial: true) { poser() }
        .onChange(of: cadres) { contour = isoligne(formes(gouttes)) }
        .onChange(of: [raccord, marge]) { contour = isoligne(formes(gouttes)) }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    private func voisins(_ i: Int) -> [(Int, CGVector)] {
        var v: [(Int, CGVector)] = []
        if i % colonnes > 0 { v.append((i - 1, CGVector(dx: -1, dy: 0))) }
        if i % colonnes < colonnes - 1, i + 1 < choisis.count { v.append((i + 1, CGVector(dx: 1, dy: 0))) }
        if i >= colonnes { v.append((i - colonnes, CGVector(dx: 0, dy: -1))) }
        if i + colonnes < choisis.count { v.append((i + colonnes, CGVector(dx: 0, dy: 1))) }
        return v
    }

    private func poser() {
        guard gouttes.count == choisis.count, !calme else {
            let nettes = choisis.map { Goutte(choisi: $0, p: $0 ? 1 : 0) }
            gouttes = nettes
            return contour = isoligne(formes(nettes))
        }
        for i in choisis.indices where gouttes[i].choisi != choisis[i] {
            let sens = voisins(i).filter { gouttes[$0.0].choisi }.max { gouttes[$0.0].p < gouttes[$1.0].p }?.1
            gouttes[i].choisi = choisis[i]
            if choisis[i] {
                if gouttes[i].p <= 0.02 { gouttes[i].sens = sens; gouttes[i].v = 0 }
                gouttes[i].part = false
            } else {
                gouttes[i].sens = sens
                gouttes[i].part = sens != nil
                gouttes[i].p = min(1, gouttes[i].p)
            }
            if !anime { avant = nil; anime = true }
        }
    }

    private func avancer(_ date: Date) {
        let dt = avant.map { min(0.034, date.timeIntervalSince($0)) } ?? 1 / 60, w = 5.6 / duree
        avant = date
        var vivant = false, suite = gouttes
        for i in suite.indices {
            var g = suite[i]
            let but: Double = g.choisi ? 1 : 0
            if g.p == but, g.v == 0 { continue }
            if g.choisi {
                g.v += (w * w * (1 - g.p) - 2 * 0.78 * w * g.v) * dt
                g.p += g.v * dt
            } else {
                g.v = 0
                g.p -= dt / (duree * 1.05)
            }
            if g.choisi ? abs(1 - g.p) < 0.002 && abs(g.v) < 0.03 : g.p <= 0 { g = Goutte(choisi: g.choisi, p: but) } else { vivant = true }
            suite[i] = g
        }
        gouttes = suite
        contour = isoligne(formes(suite))
        anime = vivant
    }

    /// Rectangles arrondis et cols à unir pour l'état courant.
    private func formes(_ gouttes: [Goutte]) -> [Forme] {
        guard gouttes.count == cadres.count, cadres.allSatisfy({ $0.width > 0 }) else { return [] }
        var f: [Forme] = []
        let m = marge, R = rayon + m
        for (g, b) in zip(gouttes, cadres) where g.p > 0.004 {
            let hx = b.width / 2 + m, hy = b.height / 2 + m, cx = b.midX, cy = b.midY, p = g.p
            func pousser(_ x: Double, _ y: Double, _ a: Double, _ c: Double, _ rond: Double) {
                if a > 0.3, c > 0.3 { f.append(.bloc(CGPoint(x: x, y: y), a, c, min(rond, a, c))) }
            }
            guard let s = g.sens, p < 0.999 || g.part else { pousser(cx, cy, hx * p, hy * p, R); continue }
            if !g.part {
                // la matière coule depuis le voisin : une langue ronde avance, puis s'élargit
                let large = min(max(1, p), 0.34 + p * 0.9), reste = 1 - min(1, max(0, p)), racines = m * 2.5 * reste
                let a = s.dx != 0 ? hx * p : hx * large, c = s.dy != 0 ? hy * p : hy * large
                pousser(cx + s.dx * (hx - a + racines), cy + s.dy * (hy - c + racines), a + abs(s.dx) * racines, c + abs(s.dy) * racines, R * (1 + reste * 1.2))
                continue
            }
            // départ : la goutte se retire vers le bord opposé, un col la retient puis cède
            let q = 1 - p, reduit = 1 - 0.92 * min(1, q * 1.12), fx = hx * reduit, fy = hy * reduit, recul = min(1, q * 1.5) * 0.45
            let o = CGPoint(x: cx - s.dx * (hx - fx) * recul, y: cy - s.dy * (hy - fy) * recul)
            let a = CGPoint(x: cx + s.dx * (hx + m), y: cy + s.dy * (hy + m))
            pousser(o.x, o.y, fx, fy, R)
            let col = min(hx, hy) * 0.62 * pow(max(0, 1 - q / 0.62), 1.5)
            if q < 0.62, col > 1.6 { f.append(.col(a, o, col)); continue }
            // après la rupture, chaque bout se rétracte
            let z = min(1, 1 - (q - 0.5) / 0.22)
            guard z > 0.02 else { continue }
            let dx = (o.x - a.x) * 0.45 * z, dy = (o.y - a.y) * 0.45 * z
            f.append(.col(a, CGPoint(x: a.x + dx, y: a.y + dy), 1.6 + 2 * z))
            f.append(.col(o, CGPoint(x: o.x - dx, y: o.y - dy), 1.6 + 2 * z))
        }
        // carré de quatre éléments choisis : une goutte bouche le trou laissé au croisement
        for i in gouttes.indices where i % colonnes < colonnes - 1 && i + colonnes + 1 < gouttes.count {
            let q = i + colonnes + 1, z = min(1, ([i, i + 1, q - 1, q].map { gouttes[$0].p }.min()! - 0.7) / 0.3)
            guard z > 0 else { continue }
            let b = cadres[i], c = cadres[q], a = ((c.minX - b.maxX) / 2 + rayon * 0.5) * z
            f.append(.bloc(CGPoint(x: (b.maxX + c.minX) / 2, y: (b.maxY + c.minY) / 2), a, a, a))
        }
        return f
    }

    /// Ligne de niveau 0 du champ (« marching squares »), en boucles fermées passant par les milieux.
    private func isoligne(_ formes: [Forme]) -> Path {
        guard !formes.isEmpty else { return Path() }
        let tout = cadres.reduce(CGRect.null) { $0.union($1) }.insetBy(dx: -marge - 8, dy: -marge - 8)
        let k = raccord, pas: Double = tout.width < 320 ? 2 : 3
        let nx = Int(tout.width / pas) + 2, ny = Int(tout.height / pas) + 2
        var proche = [Double](repeating: 99, count: nx * ny), somme = [Double](repeating: 0, count: nx * ny)
        for f in formes {
            let zone: CGRect = switch f {
            case let .bloc(o, a, b, _): CGRect(x: o.x - a, y: o.y - b, width: 2 * a, height: 2 * b)
            case let .col(a, b, r): CGRect(x: min(a.x, b.x) - r, y: min(a.y, b.y) - r, width: abs(a.x - b.x) + 2 * r, height: abs(a.y - b.y) + 2 * r)
            }
            let i0 = max(0, Int((zone.minX - k - tout.minX) / pas)), i1 = min(nx - 1, Int((zone.maxX + k - tout.minX) / pas) + 1)
            let j0 = max(0, Int((zone.minY - k - tout.minY) / pas)), j1 = min(ny - 1, Int((zone.maxY + k - tout.minY) / pas) + 1)
            guard i0 <= i1, j0 <= j1 else { continue }
            for j in j0...j1 { for i in i0...i1 {
                let x = tout.minX + Double(i) * pas, y = tout.minY + Double(j) * pas, d: Double
                switch f {
                case let .bloc(o, a, b, r):
                    let qx = abs(x - o.x) - a + r, qy = abs(y - o.y) - b + r
                    d = (qx > 0 && qy > 0 ? hypot(qx, qy) : max(qx, qy)) - r
                case let .col(a, b, r):
                    let vx = b.x - a.x, vy = b.y - a.y, h = min(1, max(0, ((x - a.x) * vx + (y - a.y) * vy) / max(1e-6, vx * vx + vy * vy)))
                    d = hypot(x - a.x - vx * h, y - a.y - vy * h) - r
                }
                let n = j * nx + i
                if d < proche[n] { proche[n] = d }
                if d < k { somme[n] += (k - d) * (k - d) }
            } }
        }
        // union à raccord circulaire : hors des jonctions, chaque forme garde son bord exact
        let champ = zip(proche, somme).map { max(k, $0) - $1.squareRoot() }
        // arêtes d'une case : 0 haut, 1 droite, 2 bas, 3 gauche
        let cas: [[Int]] = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []]
        var suite: [Int: Int] = [:], points: [Int: CGPoint] = [:]
        for j in 0..<(ny - 1) { for i in 0..<(nx - 1) {
            let n = j * nx + i, a = champ[n], b = champ[n + 1], c = champ[n + nx + 1], d = champ[n + nx]
            let type = (a < 0 ? 1 : 0) | (b < 0 ? 2 : 0) | (c < 0 ? 4 : 0) | (d < 0 ? 8 : 0)
            if type == 0 || type == 15 { continue }
            var arretes = cas[type]
            if a + b + c + d < 0 { if type == 5 { arretes = [3, 2, 1, 0] } else if type == 10 { arretes = [0, 3, 2, 1] } }
            let x = tout.minX + Double(i) * pas, y = tout.minY + Double(j) * pas
            let cles = arretes.map { q in
                switch q {
                case 0: points[n * 2] = CGPoint(x: x + pas * a / (a - b), y: y); return n * 2
                case 1: points[n * 2 + 3] = CGPoint(x: x + pas, y: y + pas * b / (b - c)); return n * 2 + 3
                case 2: points[(n + nx) * 2] = CGPoint(x: x + pas * d / (d - c), y: y + pas); return (n + nx) * 2
                default: points[n * 2 + 1] = CGPoint(x: x, y: y + pas * a / (a - d)); return n * 2 + 1
                }
            }
            for s in stride(from: 0, to: cles.count, by: 2) { suite[cles[s]] = cles[s + 1] }
        } }
        var trace = Path()
        while let debut = suite.keys.first {
            var boucle: [CGPoint] = [], cle = debut
            while let suivant = suite.removeValue(forKey: cle) { boucle.append(points[cle]!); cle = suivant }
            guard boucle.count > 4 else { continue }
            func milieu(_ a: CGPoint, _ b: CGPoint) -> CGPoint { CGPoint(x: (a.x + b.x) / 2, y: (a.y + b.y) / 2) }
            trace.move(to: milieu(boucle[boucle.count - 1], boucle[0]))
            for (i, p) in boucle.enumerated() { trace.addQuadCurve(to: milieu(p, boucle[(i + 1) % boucle.count]), control: p) }
            trace.closeSubpath()
        }
        return trace
    }
}

// MARK: - Essai

private struct EssaiElement: Identifiable { let id: Int }

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var choisis: Set<Int> = [8, 3, 5, 6, 7]

    var body: some View {
        GrilleFusionnee(elements: (0..<12).map(EssaiElement.init), choisis: $choisis) { e in
            RoundedRectangle(cornerRadius: 14)
                .fill(theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89))
                .strokeBorder(.primary.opacity(0.1))
                .frame(height: 78)
                .overlay(alignment: .bottomLeading) {
                    Capsule().fill(.secondary).opacity(0.5).frame(width: e.id % 3 == 1 ? 50 : 34, height: 7).padding(16)
                }
                .accessibilityLabel("Élément \(e.id + 1)")
        }
        .frame(width: 446)
    }
}

#Preview { Essai() }
