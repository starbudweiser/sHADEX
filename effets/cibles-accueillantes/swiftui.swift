import SwiftUI

/// Cibles accueillantes (sHADEX)
/// Dès qu'un objet est saisi, les bacs qui l'acceptent se tournent vers lui et s'ouvrent ; les autres se détournent et ternissent.
struct CiblesAccueillantes<Objet: View>: View {
    var cibles: [CibleAccueillante]
    var taille = CGSize(width: 132, height: 98)
    /// place de l'objet au repos, dans le cadre donné au composant
    var depart = UnitPoint(x: 0.5, y: 0.51)
    var angle: Double = 32 // sx:angle
    var ouverture: Double = 48 // sx:ouverture
    var refus: Double = 0.55 // sx:refus
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141) // sx:couleur
    var deposer: (CibleAccueillante) -> Void = { _ in }
    @ViewBuilder var objet: () -> Objet

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var cadre = CGSize.zero
    @State private var bacs: [Bac] = []
    @State private var tenu = Tenu()
    @State private var but = CGPoint.zero
    @State private var prise: CGPoint?
    @State private var avale: Avale?
    @State private var avant: Date?
    @State private var anime = false
    @FocusState private var focus: Bool

    var body: some View {
        TimelineView(.animation(paused: !anime)) { instant in
            ZStack {
                ForEach(Array(cibles.enumerated()), id: \.element.id) { i, c in
                    let bac = bacs.indices.contains(i) ? bacs[i] : Bac(), o = centre(c)
                    DosDeBac(ton: ton, vif: bac.vif, sombre: theme == .dark)
                        .frame(width: taille.width, height: taille.height)
                        .modifier(voile(bac, c, 0))
                        .projectionEffect(pose(bac, rabat: false)).position(o)
                    RabatDeBac(symbole: c.symbole, sombre: theme == .dark)
                        .frame(width: taille.width, height: taille.height)
                        .modifier(voile(bac, c, bac.o * 0.0016))
                        .projectionEffect(pose(bac, rabat: true)).position(o)
                        .zIndex(3)
                        .accessibilityElement().accessibilityLabel(c.nom)
                }
                saisissable
            }
            .onChange(of: instant.date) { _, date in avancer(date) }
        }
        .coordinateSpace(.named("cibles"))
        .onGeometryChange(for: CGSize.self) { $0.size } action: { cadre = $0 }
    }

    private var saisissable: some View {
        let l = min(1, max(0, tenu.leve)), em = taille.width * 0.106
        return objet().compositingGroup()
            .overlay { if focus { RoundedRectangle(cornerRadius: 12).stroke(.primary, lineWidth: 2).padding(-4) } }
            .shadow(color: .black.opacity(0.25 + 0.17 * l), radius: (0.25 + l) * em, y: (0.15 + 1.1 * l) * em)
            .scaleEffect((1 + 0.08 * l) * tenu.echelle)
            .rotationEffect(.degrees(tenu.tour))
            .opacity(tenu.opacite)
            .gesture(geste)
            .focusable(interactions: .activate).focusEffectDisabled().focused($focus)
            .onKeyPress(keys: [.space, .return, .escape, .leftArrow, .rightArrow, .upArrow, .downArrow]) { clavier($0.key) }
            .accessibilityElement(children: .combine).accessibilityAddTraits(.isButton)
            .accessibilityActions {
                ForEach(cibles.filter(\.accepte)) { c in Button(c.nom) { deposer(c) } }
            }
            .position(x: cadre.width * depart.x + tenu.x, y: cadre.height * depart.y + tenu.y)
            .zIndex(avale?.dedans == true ? 2 : 5)
    }

    private var ton: Color {
        theme == .dark ? couleur.mix(with: Color(red: 0.886, green: 0.337, blue: 0.102), by: 0.28, in: .device)
            : couleur.mix(with: Color(red: 0.784, green: 0.314, blue: 0.039), by: 0.32, in: .device)
    }

    private func centre(_ c: CibleAccueillante) -> CGPoint {
        CGPoint(x: taille.width / 2 + (cadre.width - taille.width) * c.place.x, y: taille.height / 2 + (cadre.height - taille.height) * c.place.y)
    }
    /// centre du bac, compté depuis la place de l'objet
    private func ecart(_ c: CibleAccueillante) -> CGPoint {
        let o = centre(c)
        return CGPoint(x: o.x - cadre.width * depart.x, y: o.y - cadre.height * depart.y)
    }
    private func dessous() -> Int? {
        cibles.indices.first { i in
            let b = ecart(cibles[i])
            return cibles[i].accepte && abs(tenu.x - b.x) < taille.width * 0.62 && abs(tenu.y - b.y) < taille.height * 0.72
        }
    }

    // MARK: apparence d'un bac

    /// lumière en haut à gauche : la face qui s'en détourne s'assombrit ; un bac qui refuse s'efface
    private func voile(_ b: Bac, _ c: CibleAccueillante, _ ombre: Double) -> VoileDeBac {
        VoileDeBac(lumiere: 1 + (b.rx * 0.22 - b.ry * 0.2) / 100 - ombre, opacite: c.accepte ? 1 : 1 - refus * min(1, max(0, tenu.leve)))
    }

    private func pose(_ b: Bac, rabat: Bool) -> ProjectionTransform {
        let l = taille.width, h = taille.height, e = b.s + b.gorge * 0.05
        func rad(_ d: Double) -> Double { d * .pi / 180 }
        var t = CATransform3DIdentity
        t.m34 = -1 / (l * 4.2)
        t = CATransform3DTranslate(t, b.dx, b.dy, 0)
        t = CATransform3DRotate(t, rad(b.rx), 1, 0, 0)
        t = CATransform3DRotate(t, rad(b.ry), 0, 1, 0)
        t = CATransform3DScale(t, e, e, 1)
        if rabat {
            t = CATransform3DTranslate(t, 0, h / 2, 0)
            t = CATransform3DRotate(t, rad(-b.o), 1, 0, 0)
            t = CATransform3DTranslate(t, 0, -h / 2, 0)
        }
        let milieu = CATransform3DConcat(CATransform3DMakeTranslation(-l / 2, -h / 2, 0), t)
        return ProjectionTransform(CATransform3DConcat(milieu, CATransform3DMakeTranslation(l / 2, h / 2, 0)))
    }

    /// où chaque bac veut aller, selon la position de l'objet et sa levée
    private func viser(_ c: CibleAccueillante, _ tenu: Tenu) -> [Double] {
        let b = ecart(c), h = min(1, max(0, tenu.leve)), ex = tenu.x - b.x, ey = tenu.y - b.y, d = max(1, hypot(ex, ey)), l = taille.width
        let pres = min(1, max(0, 1 - (d - l * 0.35) / max(1, hypot(b.x, b.y)))), k = calme ? 0 : min(1, d / (l * 0.55))
        let ux = ex / d * k, uy = ey / d * k
        guard c.accepte else {
            let a = angle * 0.8 * h
            return [a * uy, -a * ux, 0, 1 - (k > 0 ? 0.1 : 0) * h, -ux * l * 0.05 * h, -uy * l * 0.05 * h, 0]
        }
        let a = angle * (0.62 + 0.38 * pres) * h
        // un bac tourné vers le haut cache son ouverture : son rabat s'écarte davantage
        return [-a * uy, a * ux, ouverture * (0.5 + 0.5 * pres) * h + max(0, -a * uy) * 0.95, 1 + (k > 0 ? 0.07 : 0) * pres * h, ux * l * 0.06 * h, uy * l * 0.06 * h, h * (0.35 + 0.65 * pres)]
    }

    // MARK: gestes

    private var geste: some Gesture {
        DragGesture(minimumDistance: 0, coordinateSpace: .named("cibles"))
            .onChanged { g in
                if prise == nil { saisir() }
                but = CGPoint(x: prise!.x + g.translation.width, y: prise!.y + g.translation.height)
                animer()
            }
            .onEnded { _ in lacher(true) }
    }
    private func saisir() {
        if avale != nil { avale = nil; tenu = Tenu() }
        prise = CGPoint(x: tenu.x, y: tenu.y)
        but = prise!
        animer()
    }
    private func lacher(_ valider: Bool) {
        guard prise != nil else { return }
        prise = nil
        but = .zero
        if valider, let i = dessous() {
            if calme { deposer(cibles[i]) } else { avale = Avale(bac: i, x: tenu.x, y: tenu.y) }
        }
        animer()
    }
    private func clavier(_ touche: KeyEquivalent) -> KeyPress.Result {
        if touche == .space || touche == .return { if prise == nil { saisir() } else { lacher(true) }; return .handled }
        guard prise != nil else { return .ignored }
        if touche == .escape { lacher(false); return .handled }
        let sens: [KeyEquivalent: (Double, Double)] = [.leftArrow: (-1, 0), .rightArrow: (1, 0), .upArrow: (0, -1), .downArrow: (0, 1)]
        guard let (x, y) = sens[touche] else { return .ignored }
        let vers = cibles.filter(\.accepte).map(ecart).filter { $0.x * x + $0.y * y > 0 }
        if let b = vers.min(by: { hypot($0.x - but.x, $0.y - but.y) < hypot($1.x - but.x, $1.y - but.y) }) { but = CGPoint(x: b.x, y: b.y - taille.height * 0.12) }
        animer()
        return .handled
    }

    // MARK: mouvement

    private func animer() {
        if bacs.count != cibles.count { bacs = cibles.map { _ in Bac() } }
        if !anime { avant = nil; anime = true }
    }

    private func avancer(_ date: Date) {
        guard anime, bacs.count == cibles.count else { return }
        let dt = avant.map { min(0.034, date.timeIntervalSince($0)) } ?? 1 / 60
        avant = date
        var vivant = avale != nil, suite = tenu
        if avale != nil { suite = avaler(dt) } else {
            var n = tenu
            let ox = n.x, k: Double = prise != nil ? 900 : 190, c: Double = prise != nil ? 58 : 24, voulu: Double = prise != nil ? 1 : 0
            if calme { n.x = but.x; n.y = but.y; n.leve = voulu } else {
                ressort(&n.x, &n.vx, but.x, k, c, dt)
                ressort(&n.y, &n.vy, but.y, k, c, dt)
                ressort(&n.leve, &n.vl, voulu, 210, 25, dt)
                n.tour += (min(7, max(-7, (n.x - ox) / dt / 90)) - n.tour) * (1 - exp(-dt / 0.09))
            }
            let arrive = hypot(n.x - but.x, n.y - but.y) + abs(n.vx) * 0.02 + abs(n.leve - voulu) * 40 <= 0.12
            suite = arrive ? Tenu(x: but.x, y: but.y, leve: voulu) : n
            if !arrive { vivant = true }
        }
        tenu = suite
        for i in bacs.indices {
            let vise = viser(cibles[i], suite)
            var b = bacs[i]
            b.gorge = b.gorge > 0.002 ? b.gorge * exp(-dt / 0.12) : 0
            if b.gorge > 0 { vivant = true }
            for q in vise.indices {
                if calme { b.v[q] = vise[q]; continue }
                ressort(&b.v[q], &b.d[q], vise[q], 150, 19, dt)
                if abs(vise[q] - b.v[q]) + abs(b.d[q]) * 0.05 > (q == 3 || q == 6 ? 0.001 : 0.05) { vivant = true } else { b.v[q] = vise[q]; b.d[q] = 0 }
            }
            bacs[i] = b
        }
        anime = vivant
    }

    /// dépôt : l'objet se présente devant l'ouverture, descend entre dos et rabat, puis revient à sa place
    private func avaler(_ dt: Double) -> Tenu {
        guard var a = avale else { return tenu }
        a.t += dt
        let b = ecart(cibles[a.bac]), haut = b.y - taille.height * 0.52, fond = b.y + taille.height * 0.12
        func part(_ d: Double, _ l: Double) -> Double { min(1, max(0, (a.t - d) / l)) }
        func doux(_ u: Double) -> Double { u * u * (3 - 2 * u) }
        let p1 = doux(part(0, 0.2)), p2 = pow(part(0.2, 0.2), 1.7), p3 = part(0.85, 0.35)
        if p3 > 0 {
            a.dedans = false
            avale = p3 < 1 ? a : nil
            return Tenu(echelle: 0.86 + 0.14 * (1 - pow(1 - p3, 3)), opacite: doux(p3))
        }
        a.dedans = p1 >= 1
        if p2 >= 1, !a.fait { a.fait = true; bacs[a.bac].gorge = 1; deposer(cibles[a.bac]) }
        avale = a
        return Tenu(x: a.x + (b.x - a.x) * p1, y: a.y + (haut - a.y) * p1 + (fond - haut) * p2, leve: 1 - doux(part(0.38, 0.3)),
                    echelle: 1 - 0.38 * p1, opacite: p2 >= 1 ? 0 : 1, tour: tenu.tour * (1 - p1))
    }
}

struct CibleAccueillante: Identifiable {
    var nom: String
    /// SF Symbol posé sur le rabat
    var symbole: String
    var accepte: Bool
    /// place du bac dans le cadre : (0, 0) en haut à gauche, (1, 1) en bas à droite
    var place: UnitPoint
    var id: String { nom }
}

private func ressort(_ p: inout Double, _ v: inout Double, _ but: Double, _ k: Double, _ c: Double, _ dt: Double) {
    // quatre pas par image : un ressort raide reste stable même si l'affichage ralentit
    for _ in 0..<4 {
        v += ((but - p) * k - v * c) * dt / 4
        p += v * dt / 4
    }
}

/// inclinaisons, ouverture, échelle, décalages et lueur, animés par ressort
private struct Bac {
    var v: [Double] = [0, 0, 0, 1, 0, 0, 0], d = [Double](repeating: 0, count: 7), gorge = 0.0
    var rx: Double { v[0] }; var ry: Double { v[1] }; var o: Double { v[2] }; var s: Double { v[3] }
    var dx: Double { v[4] }; var dy: Double { v[5] }; var vif: Double { v[6] }
}
private struct Tenu { var x = 0.0, y = 0.0, vx = 0.0, vy = 0.0, leve = 0.0, vl = 0.0, echelle = 1.0, opacite = 1.0, tour = 0.0 }
private struct Avale { var bac: Int, x: Double, y: Double, t = 0.0, dedans = false, fait = false }

private struct VoileDeBac: ViewModifier {
    var lumiere: Double, opacite: Double
    func body(content: Content) -> some View {
        content.compositingGroup().colorMultiply(Color(white: min(1, lumiere))).brightness(max(0, lumiere - 1) * 0.3)
            .saturation(1 + (1 - lumiere) * 3).opacity(opacite)
    }
}

private struct DosDeBac: View {
    var ton: Color, vif: Double, sombre: Bool
    var body: some View {
        let teinte = sombre ? Color(red: 0.22, green: 0.22, blue: 0.243) : Color(red: 0.796, green: 0.741, blue: 0.616)
        let jour = LinearGradient(colors: [.white.opacity(sombre ? 0.1 : 0.9), .clear], startPoint: .top, endPoint: UnitPoint(x: 0.5, y: 0.2))
        GeometryReader { g in
            let r = g.size.width * 0.106, onglet = UnevenRoundedRectangle(topLeadingRadius: r * 0.6, topTrailingRadius: r * 0.6)
            RoundedRectangle(cornerRadius: r).fill(teinte).shadow(color: .black.opacity(0.22), radius: r * 0.5, y: r * 0.35)
            RoundedRectangle(cornerRadius: r)
                .fill(LinearGradient(stops: [.init(color: ton.opacity(0), location: 0.12), .init(color: ton.opacity(vif * 0.62), location: 0.34), .init(color: ton.opacity(vif * 0.34), location: 1)], startPoint: .top, endPoint: .bottom))
                .strokeBorder(jour, lineWidth: 1)
            onglet.fill(teinte).strokeBorder(jour, lineWidth: 1)
                .frame(width: g.size.width * 0.36, height: r * 1.5).offset(x: g.size.width * 0.09, y: -r * 0.5)
        }
    }
}

private struct RabatDeBac: View {
    var symbole: String, sombre: Bool
    var body: some View {
        GeometryReader { g in
            let r = g.size.width * 0.106, h = g.size.height
            RoundedRectangle(cornerRadius: r)
                .fill(sombre ? Color(red: 0.161, green: 0.161, blue: 0.18) : Color(red: 0.969, green: 0.945, blue: 0.89))
                .fill(LinearGradient(colors: [.white.opacity(0.05), .clear], startPoint: .top, endPoint: UnitPoint(x: 0.5, y: 0.6)))
                .strokeBorder(LinearGradient(colors: [.white.opacity(sombre ? 0.1 : 0.9), .clear], startPoint: .top, endPoint: UnitPoint(x: 0.5, y: 0.2)))
                .overlay { Image(systemName: symbole).font(.system(size: h * 0.29)).foregroundStyle(.secondary) }
                .frame(height: h * 0.78).shadow(color: .black.opacity(0.18), radius: 2.5, y: -1).offset(y: h * 0.22)
        }
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme

    var body: some View {
        ZStack {
            RoundedRectangle(cornerRadius: 13).fill(.primary.opacity(0.06)).frame(width: 112, height: 84).offset(y: 3)
            CiblesAccueillantes(cibles: [
                CibleAccueillante(nom: "Musique", symbole: "music.note", accepte: false, place: UnitPoint(x: 0, y: 0.05)),
                CibleAccueillante(nom: "Photos", symbole: "photo", accepte: true, place: UnitPoint(x: 1, y: 0.05)),
                CibleAccueillante(nom: "Favoris", symbole: "star", accepte: true, place: UnitPoint(x: 0, y: 1)),
                CibleAccueillante(nom: "Notes", symbole: "text.alignleft", accepte: false, place: UnitPoint(x: 1, y: 1)),
            ]) {
                EssaiPhoto().frame(width: 104, height: 76).clipShape(RoundedRectangle(cornerRadius: 9)).padding(4)
                    .background(theme == .dark ? Color(red: 0.953, green: 0.918, blue: 0.847) : .white, in: RoundedRectangle(cornerRadius: 13))
                    .accessibilityLabel("Photo à ranger")
            }
        }
        .frame(width: 460, height: 300)
    }
}

/// décor dessiné : une colline au couchant
private struct EssaiPhoto: View {
    var body: some View {
        ZStack {
            LinearGradient(colors: [Color(red: 0.42, green: 0.34, blue: 0.36), Color(red: 0.91, green: 0.66, blue: 0.4)], startPoint: .top, endPoint: .bottom)
            Circle().fill(Color(red: 1, green: 0.87, blue: 0.62)).frame(width: 20).offset(x: 20, y: -2)
            Ellipse().fill(Color(red: 0.45, green: 0.29, blue: 0.24)).frame(width: 140, height: 70).offset(x: -32, y: 36)
            Ellipse().fill(Color(red: 0.27, green: 0.18, blue: 0.17)).frame(width: 150, height: 60).offset(x: 36, y: 46)
        }
    }
}

#Preview { Essai() }
