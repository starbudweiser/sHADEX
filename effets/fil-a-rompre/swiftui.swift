import SwiftUI

/// Fil à rompre (sHADEX)
/// Tirer un élément hors de son groupe étire un fil visqueux : il s'amincit, rougit, puis cède. Rapprocher l'élément le ressoude.
struct GroupeARompre<Donnee: Identifiable, Jeton: View>: View {
    var elements: [Donnee]
    /// côté d'un élément, espace entre eux, marge et coins du groupe
    var cote: CGFloat = 66
    var espace: CGFloat = 16
    var marge: CGFloat = 13
    var rayon: CGFloat = 28
    /// place du groupe dans le cadre donné au composant ; un élément détaché reste dans ce cadre
    var place = UnitPoint.top
    var seuil: Double = 1.3 // sx:seuil
    var resistance: Double = 0.2 // sx:resistance
    var epaisseur: Double = 0.35 // sx:epaisseur
    var couleur = Color(red: 0.933, green: 0.416, blue: 0.235) // sx:couleur
    var detacher: (Donnee) -> Void = { _ in }
    var rattacher: (Donnee) -> Void = { _ in }
    @ViewBuilder var jeton: (Donnee) -> Jeton

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var cadre = CGSize.zero
    @State private var m = Matiere()
    @State private var contour = Path()
    @State private var prise: CGSize?
    @State private var avant: Date?
    @State private var anime = false
    @FocusState private var focus: Int?

    var body: some View {
        TimelineView(.animation(paused: !anime)) { instant in
            ZStack {
                peau.offset(x: centre.x - cadre.width / 2, y: centre.y - cadre.height / 2).allowsHitTesting(false).accessibilityHidden(true)
                if m.jetons.count == elements.count {
                    ForEach(Array(elements.enumerated()), id: \.element.id) { i, e in
                        jeton(e)
                            .frame(width: cote, height: cote)
                            .overlay { if focus == i { RoundedRectangle(cornerRadius: rayon - marge).stroke(.primary, lineWidth: 2) } }
                            .contentShape(Rectangle())
                            .gesture(traction(i))
                            .focusable(interactions: .activate).focusEffectDisabled().focused($focus, equals: i)
                            .onKeyPress(keys: [.space, .return, .escape, .leftArrow, .rightArrow]) { clavier($0.key, i) }
                            .accessibilityElement(children: .combine).accessibilityAddTraits(.isButton)
                            .accessibilityAction { basculer(i) }
                            .position(x: centre.x + m.jetons[i].x, y: centre.y + m.jetons[i].y)
                            .zIndex(m.tire == i ? 2 : 1)
                    }
                }
            }
            .onChange(of: instant.date) { _, date in avancer(date) }
        }
        .coordinateSpace(.named("fil"))
        .onGeometryChange(for: CGSize.self) { $0.size } action: { cadre = $0 }
        .onChange(of: elements.count, initial: true) { let n = Matiere(nombre: elements.count, pas: cote + espace); m = n; tracer(n) }
        .onChange(of: regles) { tracer(m) }
    }

    private var centre: CGPoint {
        let l = Double(elements.count) * (cote + espace) - espace + 2 * marge, h = cote + 2 * marge
        return CGPoint(x: l / 2 + (cadre.width - l) * place.x, y: h / 2 + (cadre.height - h) * place.y)
    }

    /// groupe, fil et élément tiré : un seul contour, tracé autour de l'origine
    private var peau: some View {
        let r = regles, e = m.tire.map { m.ecart(m.jetons[$0], r) }
        let corps = contour.offsetBy(dx: cadre.width / 2, dy: cadre.height / 2)
        let t = min(1, (e?.l ?? 0) / r.seuil), chaud = m.tire == nil ? 0 : m.lie ? pow(min(1, max(0, t * 1.25 - 0.15)), 1.4) : min(1, max(0, m.bout)) * 0.9
        let ton = theme == .dark ? couleur : couleur.mix(with: Color(red: 0.478, green: 0.133, blue: 0), by: 0.12, in: .device)
        let fond = theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89)
        let bout = { (p: CGPoint) in UnitPoint(x: 0.5 + p.x / max(1, cadre.width), y: 0.5 + p.y / max(1, cadre.height)) }
        return ZStack {
            corps.fill(theme == .dark ? .black.opacity(0.32) : Color(red: 0.353, green: 0.239, blue: 0.071).opacity(0.18))
                .offset(x: cote * 0.03, y: cote * 0.11).blur(radius: cote * 0.1)
            corps.fill(fond)
            corps.stroke(.primary.opacity(theme == .dark ? 0.14 : 0.22), lineWidth: 1)
            if m.creux > 0.01, m.lie, let i = m.tire, let k = m.ordre.firstIndex(of: i) {
                RoundedRectangle(cornerRadius: rayon - marge)
                    .fill(theme == .dark ? .black.opacity(0.26) : Color(red: 0.6, green: 0.48, blue: 0.2).opacity(0.1))
                    .frame(width: cote, height: cote).offset(x: m.place(k, m.ordre.count)).opacity(m.creux)
            }
            if let e, chaud > 0 {
                corps.fill(LinearGradient(stops: [(0, 0), (0.3, 0.55), (0.5, 1), (0.7, 0.55), (1, 0)].map { .init(color: ton.opacity($0.1), location: $0.0) },
                                          startPoint: bout(e.a), endPoint: bout(e.b))).opacity(chaud)
            }
        }
    }

    private var regles: Regles {
        Regles(cote: cote, espace: espace, marge: marge, rayon: rayon, seuil: seuil * cote, resistance: resistance, epaisseur: epaisseur * cote)
    }

    // MARK: gestes

    private func traction(_ i: Int) -> some Gesture {
        DragGesture(minimumDistance: 0, coordinateSpace: .named("fil"))
            .onChanged { g in
                if prise == nil {
                    m.choisir(i)
                    let main = m.reprendre(i, regles)
                    prise = CGSize(width: main.x - g.startLocation.x, height: main.y - g.startLocation.y)
                }
                m.main = CGPoint(x: g.location.x + prise!.width, y: g.location.y + prise!.height)
                animer()
            }
            .onEnded { _ in
                prise = nil
                m.main = m.lie ? nil : m.main.map(borner)
                animer()
            }
    }

    /// un élément détaché se pose sans sortir du cadre
    private func borner(_ p: CGPoint) -> CGPoint {
        let u = cote / 2 + marge
        return CGPoint(x: max(u, min(cadre.width - u, p.x + centre.x)) - centre.x, y: max(u, min(cadre.height - u, p.y + centre.y)) - centre.y)
    }

    private func clavier(_ touche: KeyEquivalent, _ i: Int) -> KeyPress.Result {
        switch touche {
        case .leftArrow: focus = max(0, i - 1)
        case .rightArrow: focus = min(elements.count - 1, i + 1)
        case .escape: if m.lie { m.main = nil } else { basculer(i) }
        default: basculer(i)
        }
        animer()
        return .handled
    }

    /// clavier et VoiceOver : le geste complet, sans la main
    private func basculer(_ i: Int) {
        if m.tire == i, !m.lie {
            m.souder(i, regles)
            m.main = nil
            rattacher(elements[i])
        } else {
            let r = regles, bas = cote + 2 * marge
            m.choisir(i)
            m.jetons[i].x += 0.01
            m.jetons[i].y = max(m.jetons[i].y, bas + r.seuil * 0.9)
            m.main = borner(CGPoint(x: m.jetons[i].x, y: bas * 1.1 + r.seuil))
            m.rompre(i)
            detacher(elements[i])
        }
        animer()
    }

    private func tracer(_ m: Matiere) {
        contour = Union(formes: m.formes(regles), raccord: max(0.01, min(cote * 0.42, m.sortie(regles) * 0.8)), pas: cote < 50 ? 1.6 : 2.4).contour
    }

    private func animer() { if !anime { avant = nil; anime = true } }

    private func avancer(_ date: Date) {
        guard anime else { return }
        let dt = avant.map { min(0.034, date.timeIntervalSince($0)) } ?? 1 / 60
        var n = m
        avant = date
        let vivant = n.avancer(dt, regles, calme)
        if let i = n.tire, n.lie != m.lie { if n.lie { rattacher(elements[i]) } else { detacher(elements[i]) } }
        m = n
        tracer(n)
        anime = vivant
    }
}

private struct Regles: Equatable { var cote, espace, marge, rayon, seuil, resistance, epaisseur: Double; var pas: Double { cote + espace }; var haut: Double { cote + 2 * marge } }
private struct Point { var x = 0.0, y = 0.0, vx = 0.0, vy = 0.0 }

/// État du groupe et de l'élément tiré, l'origine au centre du groupe.
private struct Matiere {
    var jetons: [Point] = [], ordre: [Int] = [], tire: Int?, lie = true
    /// largeur animée du groupe en nombre d'éléments, position voulue par la main, longueur des bouts rompus
    var large = 0.0, vlarge = 0.0, main: CGPoint?, bout = 0.0, vbout = 0.0, creux = 0.0, pas = 1.0

    init(nombre: Int = 0, pas: Double = 1) {
        self.pas = pas
        large = Double(nombre)
        ordre = Array(0..<nombre)
        jetons = ordre.map { Point(x: (Double($0) - Double(nombre - 1) / 2) * pas) }
    }

    func place(_ k: Int, _ n: Int) -> Double { (Double(k) - Double(n - 1) / 2) * pas }
    private func rang(_ x: Double, _ n: Int) -> Int { min(n - 1, max(0, Int((x / pas + Double(n - 1) / 2).rounded()))) }
    private func groupe(_ r: Regles) -> CGSize { CGSize(width: (large * pas + 2 * r.marge - r.espace) / 2, height: r.haut / 2) }

    /// segment le plus court entre le groupe et l'élément tiré
    func ecart(_ j: Point, _ r: Regles) -> (a: CGPoint, b: CGPoint, u: CGVector, l: Double) {
        let R = groupe(r), c = r.haut / 2 - r.rayon, bx = R.width - r.rayon, by = R.height - r.rayon
        var gx = 0.0, gy = 0.0, cx = j.x, cy = j.y
        for _ in 0..<2 { gx = min(bx, max(-bx, cx)); gy = min(by, max(-by, cy)); cx = min(j.x + c, max(j.x - c, gx)); cy = min(j.y + c, max(j.y - c, gy)) }
        let d = max(1e-6, hypot(cx - gx, cy - gy)), u = CGVector(dx: (cx - gx) / d, dy: (cy - gy) / d)
        return (CGPoint(x: gx + u.dx * r.rayon, y: gy + u.dy * r.rayon), CGPoint(x: cx - u.dx * r.rayon, y: cy - u.dy * r.rayon), u, max(0, d - 2 * r.rayon))
    }

    /// ce qui dépasse du groupe : à sa place, l'élément ne gonfle pas le bord
    func sortie(_ r: Regles) -> Double {
        guard let j = tire.map({ jetons[$0] }) else { return 0 }
        return max(0, abs(j.y) + r.haut / 2 - groupe(r).height, abs(j.x) + r.haut / 2 - groupe(r).width)
    }

    func formes(_ r: Regles) -> [Forme] {
        let R = groupe(r)
        var f: [Forme] = [.bloc(.zero, R.width, R.height, r.rayon)]
        guard let j = tire.map({ jetons[$0] }) else { return f }
        let e = ecart(j, r), t = min(1, e.l / r.seuil)
        f.append(.bloc(CGPoint(x: j.x, y: j.y), r.haut / 2, r.haut / 2, r.rayon))
        if lie, e.l > 1 {
            // fil : épais aux attaches, resserré au milieu
            let mince = max(1.25, r.epaisseur * pow(1 - t, 1.15)), gros = min(r.rayon, mince + r.epaisseur * 0.5), k = gros * 0.8
            f.append(.fil(CGPoint(x: e.a.x - e.u.dx * k, y: e.a.y - e.u.dy * k), CGPoint(x: e.b.x + e.u.dx * k, y: e.b.y + e.u.dy * k), mince, gros))
        } else if !lie, abs(bout) > 0.01 {
            let mx = (e.a.x + e.b.x) / 2, my = (e.a.y + e.b.y) / 2, l = min(1, r.seuil / max(1, e.l)) * max(0, bout)
            for p in [e.a, e.b] { f.append(.pointe(p, CGPoint(x: p.x + (mx - p.x) * l, y: p.y + (my - p.y) * l), 1.3, r.epaisseur * 0.75 * max(0, bout) + 1)) }
        }
        return f
    }

    mutating func choisir(_ i: Int) {
        // un autre élément est déjà sorti : il rentre d'abord
        if let t = tire, t != i, !lie { lie = true; ordre.append(t) }
        tire = i
    }
    mutating func rompre(_ i: Int) { lie = false; bout = 1; vbout = -9; ordre.removeAll { $0 == i } }
    mutating func souder(_ i: Int, _ r: Regles) { lie = true; ordre.insert(i, at: rang(jetons[i].x, ordre.count + 1)) }

    /// position de la main qui donnerait la position actuelle, pour reprendre un geste sans saut
    func reprendre(_ i: Int, _ r: Regles) -> CGPoint {
        let j = jetons[i]
        guard lie, let k = ordre.firstIndex(of: i) else { return CGPoint(x: j.x, y: j.y) }
        let x0 = place(k, ordre.count), q = 1 / max(0.2, 1 - r.resistance * hypot(j.x - x0, j.y) / (r.seuil + r.haut))
        return CGPoint(x: x0 + (j.x - x0) * q, y: j.y * q)
    }

    mutating func avancer(_ dt: Double, _ r: Regles, _ net: Bool) -> Bool {
        var vivant = false
        if let i = tire, let main {
            var j = jetons[i]
            if lie, let k = ordre.firstIndex(of: i) {
                // la main tire, la matière résiste
                let x0 = place(k, ordre.count), dx = main.x - x0, q = 1 / (1 + r.resistance * hypot(dx, main.y) / (r.seuil + r.haut))
                j.vers(x0 + dx * q, main.y * q, 1500, 74, dt, net)
                jetons[i] = j
                // tant qu'il reste contre le groupe, le glisser de côté change son rang
                let rang = rang(j.x, ordre.count), l = ecart(j, r).l
                if l <= 1, rang != k { ordre.remove(at: k); ordre.insert(i, at: rang) }
                if l > r.seuil * 0.985 { rompre(i) }
            } else {
                j.vers(main.x, main.y, 420, 30, dt, net)
                jetons[i] = j
                if ecart(j, r).l < r.cote * 0.12, bout < 0.05 { souder(i, r) }
            }
            if hypot(j.vx, j.vy) > 0.6 || !lie && hypot(main.x - j.x, main.y - j.y) > 0.1 { vivant = true }
        }
        let n = ordre.count
        for (k, i) in ordre.enumerated() where i != tire || main == nil {
            let x = place(k, n)
            jetons[i].vers(x, 0, i == tire ? 230 : 260, i == tire ? 17 : 26, dt, net)
            let j = jetons[i]
            if abs(j.x - x) + abs(j.y) + (abs(j.vx) + abs(j.vy)) * 0.03 > 0.08 { vivant = true } else { jetons[i] = Point(x: x); if i == tire { tire = nil } }
        }
        if net { large = Double(n); bout = 0; vbout = 0 } else {
            vlarge += ((Double(n) - large) * 230 - vlarge * 25) * dt
            large += vlarge * dt
            vbout += (-bout * 700 - vbout * 34) * dt
            bout += vbout * dt
        }
        if abs(large - Double(n)) + abs(vlarge) * 0.05 > 0.002 { vivant = true } else { large = Double(n); vlarge = 0 }
        if abs(bout) + abs(vbout) * 0.02 > 0.006 { vivant = true } else { bout = 0; vbout = 0 }
        if let i = tire, lie, let k = ordre.firstIndex(of: i) { creux = min(1, max(0, (hypot(jetons[i].x - place(k, n), jetons[i].y) / r.cote - 0.15) * 2)) } else { creux = 0 }
        return vivant
    }
}

private extension Point {
    mutating func vers(_ bx: Double, _ by: Double, _ k: Double, _ c: Double, _ dt: Double, _ net: Bool) {
        if net { self = Point(x: bx, y: by); return }
        // quatre pas par image : un ressort raide reste stable même si l'affichage ralentit
        for _ in 0..<4 {
            vx += ((bx - x) * k - vx * c) * dt / 4
            vy += ((by - y) * k - vy * c) * dt / 4
            x += vx * dt / 4
            y += vy * dt / 4
        }
    }
}

private enum Forme {
    case bloc(CGPoint, CGFloat, CGFloat, CGFloat), fil(CGPoint, CGPoint, CGFloat, CGFloat), pointe(CGPoint, CGPoint, CGFloat, CGFloat)
    var zone: CGRect {
        switch self {
        case let .bloc(o, a, b, _): CGRect(x: o.x - a, y: o.y - b, width: 2 * a, height: 2 * b)
        case let .fil(a, b, _, e), let .pointe(a, b, _, e): CGRect(x: min(a.x, b.x) - e, y: min(a.y, b.y) - e, width: abs(a.x - b.x) + 2 * e, height: abs(a.y - b.y) + 2 * e)
        }
    }
}

/// Union à raccords circulaires d'un champ de distances, relevée en vraies courbes.
private struct Union {
    var formes: [Forme], raccord: Double, pas: Double

    private func distance(_ x: Double, _ y: Double, _ f: Forme) -> Double {
        func axe(_ a: CGPoint, _ b: CGPoint) -> (Double, Double) {
            let vx = b.x - a.x, vy = b.y - a.y, h = min(1, max(0, ((x - a.x) * vx + (y - a.y) * vy) / max(1e-6, vx * vx + vy * vy)))
            return (h, hypot(x - a.x - vx * h, y - a.y - vy * h))
        }
        switch f {
        case let .bloc(o, a, b, r):
            let qx = abs(x - o.x) - a + r, qy = abs(y - o.y) - b + r
            return (qx > 0 && qy > 0 ? hypot(qx, qy) : max(qx, qy)) - r
        case let .fil(a, b, milieu, bout): let (h, d) = axe(a, b); return d - milieu - (bout - milieu) * pow(abs(2 * h - 1), 2.6)
        case let .pointe(a, b, pointe, base): let (h, d) = axe(a, b); return d - pointe - (base - pointe) * pow(1 - h, 1.7)
        }
    }

    var contour: Path {
        var tout = CGRect.null
        for case let f in formes { if case .bloc = f { tout = tout.union(f.zone) } }
        tout = tout.insetBy(dx: -10, dy: -10)
        let nx = Int(tout.width / pas) + 2, ny = Int(tout.height / pas) + 2, k = raccord
        var proche = [Double](repeating: 99, count: nx * ny), somme = [Double](repeating: 0, count: nx * ny)
        for f in formes {
            // seules les cases voisines d'une forme la voient
            let zone = f.zone.insetBy(dx: -k - pas, dy: -k - pas)
            let i0 = max(0, Int((zone.minX - tout.minX) / pas)), i1 = min(nx, Int((zone.maxX - tout.minX) / pas) + 1)
            let j0 = max(0, Int((zone.minY - tout.minY) / pas)), j1 = min(ny, Int((zone.maxY - tout.minY) / pas) + 1)
            for j in stride(from: j0, to: j1, by: 1) { for i in stride(from: i0, to: i1, by: 1) {
                let d = distance(tout.minX + Double(i) * pas, tout.minY + Double(j) * pas, f), n = j * nx + i
                if d < proche[n] { proche[n] = d }
                if d < k { somme[n] += (k - d) * (k - d) }
            } }
        }
        let champ = zip(proche, somme).map { max(k, $0) - $1.squareRoot() }
        // « marching squares » ; arêtes d'une case : 0 haut, 1 droite, 2 bas, 3 gauche
        let cas: [[Int]] = [[], [3, 0], [0, 1], [3, 1], [1, 2], [3, 0, 1, 2], [0, 2], [3, 2], [2, 3], [2, 0], [0, 1, 2, 3], [2, 1], [1, 3], [1, 0], [0, 3], []]
        var suite: [Int: Int] = [:], points: [Int: CGPoint] = [:]
        for j in 0..<(ny - 1) { for i in 0..<(nx - 1) {
            let n = j * nx + i, a = champ[n], b = champ[n + 1], c = champ[n + nx + 1], d = champ[n + nx]
            let type = (a < 0 ? 1 : 0) | (b < 0 ? 2 : 0) | (c < 0 ? 4 : 0) | (d < 0 ? 8 : 0)
            if type == 0 || type == 15 { continue }
            var aretes = cas[type]
            if a + b + c + d < 0 { if type == 5 { aretes = [3, 2, 1, 0] } else if type == 10 { aretes = [0, 3, 2, 1] } }
            let x = tout.minX + Double(i) * pas, y = tout.minY + Double(j) * pas
            let cles = aretes.map { q in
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

private struct EssaiOutil: Identifiable { let id: String; let nom: String }

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    private let outils = [("house", "Accueil"), ("magnifyingglass", "Recherche"), ("heart", "Favoris"), ("bell", "Alertes"), ("person", "Compte")].map(EssaiOutil.init)

    var body: some View {
        GroupeARompre(elements: outils) { o in
            RoundedRectangle(cornerRadius: 17)
                .fill(theme == .dark ? Color(red: 0.251, green: 0.251, blue: 0.275) : Color(red: 0.827, green: 0.773, blue: 0.643))
                .overlay { Image(systemName: o.id).font(.system(size: 25)) }
                .accessibilityLabel(o.nom)
        }
        .frame(width: 460, height: 268)
    }
}

#Preview { Essai() }
