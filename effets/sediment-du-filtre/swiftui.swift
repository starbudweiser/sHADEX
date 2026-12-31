import SwiftUI

/// Sédiment du filtre (sHADEX)
/// Une grille dont les éléments écartés par un filtre tombent et se tassent au fond, une strate chacun ; un clic les remonte.
struct SedimentDuFiltre<Donnee: Identifiable, Tuile: View>: View {
    var elements: [Donnee]
    /// Vrai pour ce qui reste dans la grille ; le reste tombe. Quand la réponse change, le mouvement part.
    var garde: (Donnee) -> Bool
    /// Les éléments de même rang se déposent ensemble, et prennent la même famille de couleur.
    var sorte: (Donnee) -> Int
    var couleur: (Donnee) -> Color
    /// Clic sur une strate : à l'appli de garder de nouveau cet élément.
    var remonter: (Donnee) -> Void
    var colonnes = 4
    var hauteurTuile: CGFloat = 55
    var ecart: CGFloat = 15
    var marge: CGFloat = 30
    var gravite: Double = 1 // sx:gravite
    var decalage: Double = 0.06 // sx:decalage
    var relief: Double = 0.6 // sx:relief
    @ViewBuilder var tuile: (Donnee) -> Tuile

    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var lit = Lit()
    @State private var bouge = false

    /// Le mouvement est réglé pour des tuiles hautes de 26 unités : tout suit cette échelle.
    private var u: CGFloat { hauteurTuile / 26 }

    var body: some View {
        TimelineView(.animation(paused: !bouge)) { temps in
            ZStack(alignment: .topLeading) {
                Color.clear
                if lit.corps.count == elements.count {
                    ForEach(Array(elements.enumerated()), id: \.element.id) { i, element in
                        piece(element, lit.corps[i], i)
                    }
                    Canvas { dessin, _ in peindre(&dessin) }.allowsHitTesting(false).zIndex(2)
                    Text("\(lit.ordre.count)").font(.system(size: 18, weight: .semibold)).monospacedDigit().foregroundStyle(.secondary)
                        .frame(width: lit.l * u - marge, alignment: .trailing)
                        .offset(y: (lit.h - lit.niveau(lit.l * 0.94) - 14) * u)
                        .opacity(lit.ordre.map { lit.corps[$0].ecarte ? lit.corps[$0].tas?.f ?? 0 : 0 }.min() ?? 0) // paraît quand tout est posé
                }
            }
            .onChange(of: temps.date) { avant, apres in
                let dt = apres.timeIntervalSince(avant)
                bouge = lit.avancer(dt > 0.1 ? 1 / 60 : dt, gravite)
            }
        }
        .clipped()
        .contentShape(.rect)
        .onContinuousHover { if case .active(let p) = $0 { viser(lit.strate(lit.h - p.y / u)) } else { viser(nil) } }
        .onGeometryChange(for: CGSize.self) { $0.size } action: { ranger($0) }
        .onChange(of: elements.map(\.id)) { ranger(CGSize(width: lit.l * u, height: lit.h * u)) }
        .onChange(of: elements.map(garde)) { _, gardes in
            guard lit.corps.count == gardes.count else { return }
            lit.repartir(gardes, sortes: elements.map(sorte), gravite, decalage)
            if calme { lit.poser() } else { bouge = true }
        }
    }

    private func viser(_ i: Int?) {
        guard i != lit.visee else { return }
        lit.visee = i
        if calme { lit.poser() } else { bouge = true }
    }

    private func ranger(_ taille: CGSize) {
        lit = Lit(l: taille.width / u, h: taille.height / u, marge: marge / u, ecart: ecart / u, colonnes: colonnes, nombre: elements.count)
        lit.repartir(elements.map(garde), sortes: elements.map(sorte), gravite, decalage)
        lit.poser()
    }

    @ViewBuilder private func piece(_ element: Donnee, _ c: Corps, _ i: Int) -> some View {
        let posee = c.vol == nil ? c.tas : nil
        let bas = posee == nil ? 0 : lit.niveau(lit.l / 2, sous: i)
        tuile(element)
            .scaleEffect(posee == nil ? 1 : 0.7)
            .opacity(posee.map { max(0.01, borner(($0.h - 6) / 7) * $0.f) } ?? 1) // jamais nul : reste lisible par VoiceOver
            .frame(width: (posee == nil ? lit.large : lit.l) * u, height: (posee?.h ?? 26) * u)
            .background { if posee == nil { RoundedRectangle(cornerRadius: 5.5 * u).fill(couleur(element)) } }
            .contentShape(.rect)
            .rotationEffect(.radians(c.a))
            .offset(x: posee == nil ? c.x * u : 0, y: (posee.map { lit.h - bas - $0.h } ?? c.y) * u)
            .onTapGesture { if posee?.f == 1 { remonter(element) } }
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(posee == nil ? [] : .isButton)
            .zIndex(posee != nil ? 4 : c.vol?.chute == true ? 3 : 1) // on tombe devant le sédiment, on en ressort par derrière
    }

    /// Les strates, de la plus haute à la plus basse : chacune est peinte jusqu'au fond, la suivante la recouvre.
    private func peindre(_ dessin: inout GraphicsContext) {
        let xs = stride(from: -1, through: lit.l + 1, by: 1.5).map { $0 }
        var cumul = xs.map { _ in 0.0 }, traces: [(Path, Color)] = []
        for i in lit.ordre {
            guard let t = lit.corps[i].tas else { continue }
            let (p1, p2, f) = lit.corps[i].phase
            var trace = Path()
            trace.move(to: .init(x: -u, y: (lit.h + 1) * u))
            for (k, x) in xs.enumerated() {
                let h = t.hauteur(x)
                cumul[k] += h
                let grain = (sin(x * 0.045 * f + p1) * 0.6 + sin(x * 0.11 * f + p2) * 0.4) * 0.95 * relief * t.f * min(1, h / Lit.epaisseur)
                trace.addLine(to: .init(x: x * u, y: (lit.h - cumul[k] + grain) * u))
            }
            trace.addLine(to: .init(x: (lit.l + 2) * u, y: (lit.h + 1) * u))
            traces.append((trace, couleur(elements[i])))
        }
        for (trace, teinte) in traces.reversed() { dessin.fill(trace, with: .color(teinte)) }
    }
}

/// Une part du fond : un profil de hauteur, étroit au contact, puis étalé d'un bord à l'autre à volume presque constant.
private struct Tas {
    var cx: Double, w: Double, s: Double, h: Double
    var f = 0.0, vide: Double?, depart: (w: Double, s: Double, aire: Double)?

    func profil(_ x: Double) -> Double { doux(borner(((x - cx + w / 2) / s + 1) / 2)) * doux(borner(((cx + w / 2 - x) / s + 1) / 2)) }
    func hauteur(_ x: Double) -> Double { h * profil(x) }
    /// Largeur utile, une fois le profil coupé par les parois.
    func base(_ l: Double) -> Double { max(1, (0..<40).reduce(0) { $0 + profil((Double($1) + 0.5) / 40 * l) } * l / 40) }
}

private struct Corps {
    var x = 0.0, y = 0.0, a = 0.0, ecarte = false
    var vol: (chute: Bool, t: Double, duree: Double, sort: Bool, de: (Double, Double, Double), but: (Double, Double))?
    var tas: Tas?
    let roulis = Double.random(in: -0.1...0.1)
    let phase = (Double.random(in: 0...6.28), Double.random(in: 0...6.28), Double.random(in: 0.7...1.2))
}

/// Le panneau et son tas, en unités de scène. Les profils s'additionnent : aucun vide ne s'ouvre entre deux strates.
private struct Lit {
    static let epaisseur = 3.6, ouverte = 15.0
    var l = 0.0, h = 0.0, marge = 0.0, ecart = 0.0, colonnes = 1
    var corps: [Corps] = []
    var ordre: [Int] = [] // du bas vers le haut, y compris ce qui tombe ou s'en va
    var visee: Int?
    var large: Double { (l - 2 * marge - ecart * Double(colonnes - 1)) / Double(colonnes) }

    init() {}
    init(l: Double, h: Double, marge: Double, ecart: Double, colonnes: Int, nombre: Int) {
        (self.l, self.h, self.marge, self.ecart, self.colonnes) = (l, h, marge, ecart, colonnes)
        corps = (0..<nombre).map { i in var c = Corps(); (c.x, c.y) = place(i); return c }
    }

    func place(_ k: Int) -> (Double, Double) { (marge + Double(k % colonnes) * (large + ecart), Double(k / colonnes) * (26 + ecart)) }
    func niveau(_ x: Double, sous q: Int? = nil) -> Double { ordre.prefix { $0 != q }.reduce(0) { $0 + (corps[$1].tas?.hauteur(x) ?? 0) } }

    /// La strate affichée à la hauteur `y` depuis le fond, si tout est posé.
    func strate(_ y: Double) -> Int? {
        guard ordre.allSatisfy({ corps[$0].ecarte && corps[$0].tas?.f == 1 }) else { return nil }
        var bas = 0.0
        return ordre.first { bas += corps[$0].tas?.h ?? 0; return bas > y }
    }

    mutating func repartir(_ gardes: [Bool], sortes: [Int], _ gravite: Double, _ decalage: Double) {
        // par sorte, le bas de la grille d'abord : les strates se lisent comme un relevé
        let partants = corps.indices.filter { !gardes[$0] && !corps[$0].ecarte }
            .sorted { (sortes[$0], -corps[$0].y, corps[$0].x) < (sortes[$1], -corps[$1].y, corps[$1].x) }
        ordre = ordre.filter { !partants.contains($0) } + partants
        var contact = 0.0
        for (k, i) in partants.enumerated() {
            // les départs sont calés pour que les contacts se suivent dans l'ordre des strates
            let temps = sqrt(2 * max(4, h - corps[i].y - 26 - Double(k) * Self.epaisseur) / (760 * gravite))
            contact = max(contact + decalage, temps)
            corps[i].ecarte = true
            corps[i].tas = nil
            corps[i].vol = (true, temps - contact, temps, false, (corps[i].x, corps[i].y, 0), (0, 0))
        }
        let sortants = Array(ordre.filter { corps[$0].ecarte && gardes[$0] }.reversed()) // le dessus part en premier
        let restants = corps.indices.filter { gardes[$0] }
        for (k, i) in restants.enumerated() {
            let but = place(k), rang = sortants.firstIndex(of: i)
            corps[i].ecarte = false
            if let rang, corps[i].tas != nil {
                // la tuile ressort de derrière le sédiment pendant que sa strate se vide
                (corps[i].x, corps[i].y, corps[i].a) = (but.0, h + 1, 0)
                corps[i].tas!.vide = -0.12 - Double(rang) * 0.04
                corps[i].tas!.depart = nil
                corps[i].vol = (false, -0.12 - Double(rang) * 0.04, 0.62, true, (but.0, h + 1, 0), but)
                continue
            }
            if rang != nil { ordre.removeAll { $0 == i } } // rattrapée en plein vol
            let c = corps[i]
            // la grille s'ouvre avant que les strates remontent, et ne se referme qu'une fois les tuiles tombées
            let retard = partants.isEmpty ? Double(restants.count - 1 - k) * 0.015 : contact * 0.7 + Double(k) * 0.03
            corps[i].vol = abs(but.0 - c.x) + abs(but.1 - c.y) + abs(c.a) < 0.01 ? nil : (false, -retard, 0.42, false, (c.x, c.y, c.a), but)
        }
        visee = nil
    }

    /// Place finale de tout le monde, sans mouvement.
    mutating func poser() {
        ordre.removeAll { !corps[$0].ecarte }
        for i in corps.indices {
            corps[i].tas = corps[i].ecarte ? Tas(cx: l / 2, w: 4 * l, s: 60, h: i == visee ? Self.ouverte : Self.epaisseur, f: 1) : nil
            if let vol = corps[i].vol, !vol.chute { (corps[i].x, corps[i].y) = vol.but }
            corps[i].vol = nil
            corps[i].a = 0
        }
    }

    mutating func avancer(_ dt: Double, _ gravite: Double) -> Bool {
        var bouge = false
        for i in corps.indices {
            var c = corps[i]
            if var v = c.vol {
                bouge = true
                v.t += dt
                c.vol = v
                if v.chute, v.t > 0 {
                    c.y = v.de.1 + 380 * gravite * v.t * v.t
                    c.a = c.roulis * sin(.pi * borner(v.t / v.duree)) // elle se redresse avant de toucher
                    let cx = c.x + large / 2, sol = h - niveau(cx, sous: i)
                    if c.y + 26 >= sol {
                        // contact : la tuile devient un tas de même forme et de même couleur, qui va s'affaisser
                        (c.y, c.a, c.vol) = (sol - 26, 0, nil)
                        c.tas = Tas(cx: cx, w: large, s: 2.2, h: 26, vide: 0)
                    }
                } else if !v.chute, v.t > 0 {
                    let f = borner(v.t / v.duree), e = v.sort ? 1 - pow(1 - f, 3) : doux(f)
                    (c.x, c.y, c.a) = (entre(v.de.0, v.but.0, e), entre(v.de.1, v.but.1, e), v.de.2 * (1 - e))
                    if f == 1 { c.vol = nil }
                }
            }
            if var s = c.tas {
                if !c.ecarte {
                    // la strate se vide vers le point d'où sort sa tuile
                    bouge = true
                    s.vide = (s.vide ?? 0) + dt
                    let f = doux(borner(s.vide! / 0.42))
                    if f > 0 {
                        if s.depart == nil {
                            if s.f == 1 { (s.cx, s.w) = (c.x + large / 2, 3 * l) } // uniforme : la recentrer ne se voit pas
                            s.depart = (s.w, s.s, s.h * s.base(l))
                        }
                        (s.w, s.s) = (entre(s.depart!.w, large, f), entre(s.depart!.s, 26, f))
                        s.h = min(26, s.depart!.aire * (1 - f) / s.base(l))
                    }
                    c.tas = f == 1 ? nil : s
                    if f == 1 { ordre.removeAll { $0 == i } }
                } else if s.f < 1 {
                    bouge = true
                    s.f = borner(s.f + dt / 0.62)
                    let e = 1 - pow(1 - s.f, 3)
                    s.w = entre(large, 2 * max(s.cx, l - s.cx) + 116, e)
                    // la tuile s'arrondit aussitôt en butte, puis la butte s'étire en pente douce : jamais de marche
                    s.s = entre(2.2, min(58, s.w * 0.46), doux(borner(s.f * 7)))
                    s.h = min(26, entre(large * 26 * 0.94, l * Self.epaisseur, e) / s.base(l))
                    c.tas = s.f == 1 ? Tas(cx: l / 2, w: 4 * l, s: 60, h: s.h, f: 1) : s
                } else {
                    let but = i == visee ? Self.ouverte : Self.epaisseur
                    s.h += (but - s.h) * (1 - exp(-dt / 0.06))
                    if abs(but - s.h) < 0.02 { s.h = but } else { bouge = true }
                    c.tas = s
                }
            }
            corps[i] = c
        }
        return bouge
    }
}

private func borner(_ a: Double) -> Double { max(0, min(1, a)) }
private func doux(_ t: Double) -> Double { t * t * (3 - 2 * t) }
private func entre(_ a: Double, _ b: Double, _ t: Double) -> Double { a + (b - a) * t }

// MARK: - Essai

private struct EssaiVignette: Identifiable { let id: Int, sorte: Int }

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var filtre: Int? = 0
    @State private var rappeles: Set<Int> = []
    private let vignettes = [0, 1, 2, 0, 0, 1, 2, 1, 0, 1, 2, 0].enumerated().map { EssaiVignette(id: $0.offset, sorte: $0.element) }
    private let symboles = ["circle.fill", "square.fill", "triangle.fill"]

    var body: some View {
        VStack(alignment: .leading, spacing: 21) {
            HStack(spacing: 8) {
                ForEach(0..<3) { s in
                    Button { filtre = filtre == s ? nil : s; rappeles = [] } label: {
                        Image(systemName: symboles[s]).font(.system(size: 13)).foregroundStyle(famille(s))
                            .frame(width: 51, height: 36)
                            .background(filtre == s ? teinte(0x404046, 0xD3C5A4) : .clear, in: .capsule)
                            .overlay(Capsule().strokeBorder(filtre == s ? famille(s) : teinte(0x404046, 0xC0B08C), lineWidth: filtre == s ? 1.5 : 1))
                            .contentShape(.capsule)
                    }
                    .buttonStyle(.plain)
                    .accessibilityLabel(["Ronds", "Carrés", "Triangles"][s])
                    .accessibilityAddTraits(filtre == s ? .isSelected : [])
                }
            }
            .padding([.top, .leading], 23)
            .padding(.leading, 7)
            SedimentDuFiltre(
                elements: vignettes,
                garde: { filtre == nil || $0.sorte == filtre || rappeles.contains($0.id) },
                sorte: \.sorte,
                couleur: { famille($0.sorte).mix(with: $0.id % 3 == 1 ? .black : .white, by: $0.id % 3 == 0 ? 0 : 0.12) },
                remonter: { rappeles.insert($0.id) }
            ) { v in
                Image(systemName: symboles[v.sorte]).font(.system(size: 19)).foregroundStyle(.white.opacity(0.5))
                    .accessibilityLabel("Vignette \(v.id + 1)")
            }
        }
        .frame(width: 479, height: 339)
        .background(teinte(0x1C1C1F, 0xF7F1E3))
        .clipShape(.rect(cornerRadius: 30))
        .overlay(RoundedRectangle(cornerRadius: 30).strokeBorder(teinte(0x303035, 0xD6C9AB)))
    }

    private func famille(_ s: Int) -> Color { [teinte(0xC89A5C, 0xC08A42), teinte(0x8B9A7A, 0x7E8D69), teinte(0x9A7889, 0x8F6A7C)][s] }
    private func teinte(_ sombre: Int, _ clair: Int) -> Color {
        let v = theme == .dark ? sombre : clair
        return Color(red: Double(v >> 16 & 255) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255)
    }
}

#Preview { Essai() }
