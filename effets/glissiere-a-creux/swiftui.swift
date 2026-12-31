import SwiftUI

/// Glissière à creux (sHADEX)
/// Les valeurs conseillées sont des creux dans la piste : la bille y tombe d'elle-même et reste ailleurs où on la laisse.
struct GlissiereACreux: View {
    var titre = "Réglage"
    @Binding var valeur: Double
    var plage: ClosedRange<Double> = 0...100
    /// valeurs conseillées
    var creux: [Double]
    var profondeur: Double = 1 // sx:profondeur
    var attraction: Double = 1 // sx:attraction
    var amorti: Double = 1 // sx:amorti
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141) // sx:couleur

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var taille = CGSize.zero
    /// centre de la bille, vitesse, angle de roulement ; `cible` : ce que veut la main ; `cale` : valeur gardée même dans une pente
    @State private var x = 0.0
    @State private var v = 0.0
    @State private var tour = 0.35
    @State private var cible: Double?
    @State private var cale = false
    @State private var prise: Double?
    @State private var bouge = Date.now
    @State private var avant: Date?
    @State private var anime = false
    @State private var souris = true
    @FocusState private var focus: Bool

    var body: some View {
        TimelineView(.animation(paused: !anime)) { instant in
            let p = piste, x = x, tour = tour, anneau = focus && !souris, auFond = p.creux.contains { abs($0 - x) < 1 }
            ZStack {
                Color.clear
                if p.L > 0 {
                    // le bloc ne change pas : seuls la bille et le trait plein sont redessinés
                    BlocDeGlissiere(piste: p, sombre: theme == .dark).equatable().padding(-p.R * 2)
                    Canvas { g, _ in g.translateBy(x: p.R * 2, y: p.R * 2); bille(&g, p, x, tour, anneau) }.padding(-p.R * 2)
                    Text(lue, format: .number)
                        .font(.system(size: p.H * 0.17, weight: .semibold)).monospacedDigit()
                        .animation(.easeInOut(duration: 0.25)) { $0.foregroundStyle(auFond ? ton : .primary) }
                        .fixedSize()
                        .position(x: x, y: p.y0 + (p.H - p.y0) * 0.6)
                }
            }
            .onChange(of: instant.date) { _, date in avancer(date) }
        }
        .contentShape(Rectangle())
        .gesture(geste)
        .focusable().focusEffectDisabled().focused($focus)
        .onKeyPress(keys: [.leftArrow, .downArrow, .rightArrow, .upArrow, .home, .end, .pageUp, .pageDown]) { clavier($0) }
        .onGeometryChange(for: CGSize.self) { $0.size } action: { taille = $0; x = piste.abscisse(part(valeur)) }
        .onChange(of: valeur) { if !anime, prise == nil, valeur != lue { cale = true; viser(piste.abscisse(part(valeur))) } }
        .accessibilityRepresentation { Slider(value: $valeur, in: plage, step: 1) { Text(titre) } }
    }

    private var ton: Color { theme == .dark ? couleur : couleur.mix(with: Color(red: 0.776, green: 0.353, blue: 0), by: 0.28, in: .device) }
    private var piste: PisteACreux { PisteACreux(L: taille.width, H: taille.height, creux: creux.map(part), profondeur: profondeur) }
    private func part(_ v: Double) -> Double { (v - plage.lowerBound) / (plage.upperBound - plage.lowerBound) }
    /// valeur sous la bille, à l'unité près
    private var lue: Double { lire(x) }
    private func lire(_ x: Double) -> Double { (plage.lowerBound + piste.part(x) * (plage.upperBound - plage.lowerBound)).rounded() }

    private func bille(_ g: inout GraphicsContext, _ p: PisteACreux, _ x: Double, _ tour: Double, _ anneau: Bool) {
        let R = p.R, o = CGPoint(x: x, y: p.centre(x)), bord = p.coin, sombre = theme == .dark
        let teinte = sombre ? Color(red: 0.926, green: 0.873, blue: 0.78) : Color(red: 0.302, green: 0.259, blue: 0.188)
        g.stroke(p.tranche(bord, max(bord + 0.1, x)), with: .color(ton), style: StrokeStyle(lineWidth: p.trait, lineCap: .round))
        for c in p.creux {
            // un repère s'efface sous le chiffre
            let r = R * 0.12, voile = 0.55 * min(1, max(0, (abs(c - x) - R * 0.9) / (R * 0.5)))
            g.fill(Path(ellipseIn: CGRect(x: c - r, y: p.y0 + (p.H - p.y0) * 0.6 - r, width: 2 * r, height: 2 * r)), with: .color(.secondary.opacity(voile)))
        }
        g.drawLayer { c in
            c.addFilter(.blur(radius: R * 0.13))
            c.stroke(p.tranche(x - R * 0.42, min(p.L - bord, x + R * 0.95)), with: .color(sombre ? .black.opacity(0.42) : Color(red: 0.29, green: 0.173, blue: 0.024).opacity(0.32)), style: StrokeStyle(lineWidth: R * 0.34, lineCap: .round))
        }
        func disque(_ c: CGPoint, _ r: Double) -> Path { Path(ellipseIn: CGRect(x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r)) }
        let brun = Color(red: 0.165, green: 0.11, blue: 0.047), noir = Color(red: 0.086, green: 0.051, blue: 0.016)
        let volume = Gradient(stops: [.init(color: teinte.mix(with: .white, by: 0.38, in: .device), location: 0), .init(color: teinte, location: 0.4),
                                      .init(color: teinte.mix(with: brun, by: 0.32, in: .device), location: 0.78), .init(color: teinte.mix(with: noir, by: 0.58, in: .device), location: 1)])
        g.fill(disque(o, R), with: .radialGradient(volume, center: CGPoint(x: o.x - R * 0.28, y: o.y - R * 0.44), startRadius: 0, endRadius: R * 1.6))
        g.fill(disque(CGPoint(x: o.x + cos(tour - 0.9) * R * 0.6, y: o.y + sin(tour - 0.9) * R * 0.6), R * 0.15), with: .color(ton))
        if anneau { g.stroke(disque(o, R + 4), with: .color(.primary), lineWidth: 2) }
    }

    // MARK: gestes

    private var geste: some Gesture {
        DragGesture(minimumDistance: 0)
            .onChanged { g in
                if prise == nil { prise = abs(g.startLocation.x - x) < piste.R * 1.3 ? g.startLocation.x - x : 0; souris = true }
                cale = false
                bouge = .now
                viser(g.location.x - (prise ?? 0))
            }
            .onEnded { _ in
                let clic = abs((cible ?? x) - x) > piste.R
                // insister, c'est choisir : après un arrêt, la valeur est gardée telle quelle
                cale = !clic && Date.now.timeIntervalSince(bouge) > 0.45
                prise = nil
                // un clic au loin laisse la bille finir sa course ; sinon la main lâche et la piste décide
                if !cale, !clic { cible = nil }
                if !calme { animer() }
            }
    }

    private func clavier(_ k: KeyPress) -> KeyPress.Result {
        let p = piste, pas = k.modifiers.contains(.shift) ? 10.0 : 1, ici = plage.lowerBound + p.part(cible ?? x) * (plage.upperBound - plage.lowerBound)
        souris = false
        cale = true
        switch k.key {
        case .leftArrow, .downArrow: viser(p.abscisse(part(ici.rounded() - pas)))
        case .rightArrow, .upArrow: viser(p.abscisse(part(ici.rounded() + pas)))
        case .home: viser(p.x0)
        case .end: viser(p.x1)
        default:
            let vers = k.key == .pageUp ? p.creux.filter { $0 > x + 2 }.min() : p.creux.filter { $0 < x - 2 }.max()
            guard let vers else { return .ignored }
            cale = false
            viser(vers)
        }
        return .handled
    }

    private func viser(_ px: Double) {
        let p = piste, but = min(p.x1, max(p.x0, px))
        cible = but
        guard calme else { return animer() }
        // mouvement réduit : pas de roulement, mais les creux proches attirent toujours
        let pose = cale ? but : p.creux.first { abs($0 - but) < p.demi * 0.7 } ?? but
        (x, v, cible) = (pose, 0, nil)
        valeur = lire(pose)
    }

    // MARK: mouvement

    private func animer() { if !anime { avant = nil; anime = true } }

    private func avancer(_ date: Date) {
        guard anime else { return }
        let dt = avant.map { min(0.034, date.timeIntervalSince($0)) } ?? 1 / 60, p = piste, h = dt / 4
        avant = date
        var (x, v, tour) = (x, v, tour), vivant = prise != nil
        for _ in 0..<4 {
            let q = p.pente(x)
            var a = cale ? 0 : p.R * 200 * attraction * q / (1 + q * q)
            if let cible { a += (cible - x) * 340 - v * 34 } else { a -= v * 7.5 * amorti }
            v += a * h
            let n = min(p.x1, max(p.x0, x + v * h))
            // roulement sans glissement : l'angle suit la longueur du chemin parcouru
            tour += copysign(hypot(n - x, p.centre(n) - p.centre(x)), n - x) / p.R
            if n == p.x0 || n == p.x1 { v = 0 }
            x = n
        }
        if let c = cible {
            // dans une pente, le poids tient la bille un peu en deçà du point visé : elle y est quand même arrivée
            let pres = abs(v) < 4 && abs(c - x) < 0.3 + (cale ? 0 : p.R * 0.3 * attraction)
            if pres, cale, prise == nil { x = c; v = 0 } else if pres, prise == nil { cible = nil; vivant = true } else if prise == nil || abs(v) > 0.5 { vivant = true }
            if prise != nil, abs(v) < 0.5, abs(c - x) < 12 { vivant = false }
        } else if abs(v) < 5, abs(p.pente(x)) < 0.045 || attraction == 0 {
            // au fond, la bille se cale exactement sur la valeur du creux ; à plat, elle reste où elle est
            x = p.creux.first { abs($0 - x) < 1.2 } ?? x
            v = 0
        } else { vivant = true }
        (self.x, self.v, self.tour, anime) = (x, v, tour, vivant)
        if valeur != lire(x) { valeur = lire(x) }
    }
}

/// La piste vue en coupe, creusée en cosinus aux valeurs conseillées.
private struct PisteACreux: Equatable {
    var L = 0.0, H = 0.0, R = 0.0, y0 = 0.0, x0 = 0.0, x1 = 1.0, trait = 2.5, demi = 1.0, fond = 0.0
    var creux: [Double] = []

    init(L: Double, H: Double, creux: [Double], profondeur: Double) {
        (self.L, self.H) = (L, H)
        guard L > 0, H > 0 else { return }
        R = H * 0.135
        y0 = R * 2 + H * 0.03
        (x0, x1) = (R * 1.35, L - R * 1.35)
        trait = max(2.5, H * 0.02)
        demi = R * 1.95
        // creux aussi profond que possible sans coincer la bille : le rayon du fond reste supérieur au sien
        fond = profondeur * 2 * demi * demi / (.pi * .pi * R * 1.02)
        self.creux = creux.map(abscisse)
    }

    var coin: Double { min(H * 0.12, 22) }
    func abscisse(_ p: Double) -> Double { x0 + min(1, max(0, p)) * (x1 - x0) }
    func part(_ x: Double) -> Double { min(1, max(0, (x - x0) / (x1 - x0))) }
    func profil(_ x: Double) -> Double {
        y0 + creux.reduce(0) { y, c in abs(x - c) < demi ? max(y, fond * (1 + cos(.pi * (x - c) / demi)) / 2) : y }
    }
    /// hauteur du centre de la bille posée en x : jamais dans la matière, même dans un creux serré
    func centre(_ x: Double) -> Double {
        var y = Double.infinity
        for i in -12...12 { let d = Double(i) / 12 * R * 0.98; y = min(y, profil(x + d) - (R * R - d * d).squareRoot()) }
        return y - trait / 2
    }
    func pente(_ x: Double) -> Double { (centre(x + 0.75) - centre(x - 0.75)) / 1.5 }
    func tranche(_ a: Double, _ b: Double) -> Path {
        let k = max(1, Int(((b - a) / 2.5).rounded(.up)))
        return Path { p in p.addLines((0...k).map { let x = a + (b - a) * Double($0) / Double(k); return CGPoint(x: x, y: profil(x)) }) }
    }
}

private struct BlocDeGlissiere: View, Equatable {
    var piste: PisteACreux, sombre: Bool

    var body: some View {
        Canvas { g, _ in
            let p = piste, c = p.coin, L = p.L, H = p.H, dessus = p.tranche(c, L - c), rond = StrokeStyle(lineWidth: p.trait, lineCap: .round)
            g.translateBy(x: p.R * 2, y: p.R * 2)
            var bloc = dessus
            for (a, b) in [((L, p.y0), (L, H)), ((L, H), (0, H)), ((0, H), (0, p.y0)), ((0, p.y0), (c, p.y0))] {
                bloc.addArc(tangent1End: CGPoint(x: a.0, y: a.1), tangent2End: CGPoint(x: b.0, y: b.1), radius: c)
            }
            bloc.closeSubpath()
            g.drawLayer { s in
                s.addFilter(.blur(radius: p.R * 0.45))
                s.fill(bloc.offsetBy(dx: p.R * 0.15, dy: p.R * 0.55), with: .color(sombre ? .black.opacity(0.34) : Color(red: 0.353, green: 0.239, blue: 0.071).opacity(0.2)))
            }
            g.fill(bloc, with: .color(sombre ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89)))
            g.fill(bloc, with: .linearGradient(Gradient(colors: [.white.opacity(0.07), .clear]), startPoint: CGPoint(x: 0, y: p.y0), endPoint: CGPoint(x: 0, y: H)))
            g.stroke(bloc, with: .color(.primary.opacity(0.1)), lineWidth: 1)
            g.stroke(dessus, with: .color(sombre ? Color(red: 0.251, green: 0.251, blue: 0.275) : Color(red: 0.753, green: 0.69, blue: 0.549)), style: rond)
            // lumière en haut à gauche : le flanc droit d'un creux la reçoit, le flanc gauche est dans l'ombre
            let jour = (0...80).map { i in
                let x = Double(i) / 80 * L, lum = -(p.profil(x + 1) - p.profil(x - 1)) * 0.45
                return Gradient.Stop(color: (lum >= 0 ? Color.white : .black).opacity(min(1, abs(lum) * 1.5 + 0.08) * 0.3), location: Double(i) / 80)
            }
            g.stroke(dessus, with: .linearGradient(Gradient(stops: jour), startPoint: .zero, endPoint: CGPoint(x: L, y: 0)), style: rond)
        }
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var valeur = 50.0

    var body: some View {
        GlissiereACreux(titre: "Intensité", valeur: $valeur, creux: [20, 50, 80])
            .frame(width: 480, height: 208)
    }
}

#Preview { Essai() }
