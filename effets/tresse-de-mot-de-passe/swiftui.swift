import SwiftUI

/// Tresse du mot de passe (sHADEX)
/// La solidité se voit dans une corde : un brin effiloché, deux brins torsadés, trois brins tressés, puis une tresse serrée et ligaturée.
///
///     SecureField("Mot de passe", text: $mot)
///     TresseDeMotDePasse(mot: mot).frame(height: 120)
struct TresseDeMotDePasse: View {
    /// lu sur place, jamais envoyé ni gardé
    var mot: String
    var duree: Double = 0.5 // sx:duree
    var grosseur: Double = 1 // sx:grosseur
    var fibres: Double = 0.6 // sx:fibres
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141) // sx:couleur

    @Environment(\.self) private var milieu
    @Environment(\.accessibilityReduceMotion) private var calme
    /// état continu : 1 brin seul, 2 torsade, 3 tresse, 4 tresse serrée ; entre deux, le front remonte la corde
    @State private var etat = 0.0
    @State private var vibre = 0.0
    @State private var temps = 0.0
    @State private var avant: Date?
    @State private var anime = false

    var body: some View {
        let niveau = SoliditeDuMot(mot).niveau
        TimelineView(.animation(paused: !anime)) { instant in
            let c = couleur.resolve(in: milieu), ambre = RVB(Double(c.red), Double(c.green), Double(c.blue))
            let corde = Corde(etat: etat, vibre: vibre, temps: temps, grosseur: grosseur, fibres: fibres, ambre: ambre, clair: milieu.colorScheme == .light)
            Canvas { g, taille in
                var corde = corde
                (corde.L, corde.H) = (taille.width, taille.height)
                corde.dessiner(&g)
            }
            .onChange(of: instant.date) { _, date in avancer(date, vers: Double(niveau)) }
        }
        .onChange(of: niveau, initial: true) { ancien, nouveau in
            if calme || ancien == nouveau { etat = Double(nouveau) } else if !anime { avant = nil; anime = true }
        }
        .accessibilityElement()
        .accessibilityLabel("Solidité du mot de passe")
        .accessibilityValue(["vide", "faible", "moyenne", "bonne", "forte"][niveau])
    }

    private func avancer(_ date: Date, vers but: Double) {
        guard anime else { return }
        let dt = avant.map { min(0.034, date.timeIntervalSince($0)) } ?? 1 / 60, vite = 1 + max(0, abs(but - etat) - 1) * 0.8
        let e = but > etat ? min(but, etat + dt / duree * vite) : max(but, etat - dt / duree * 1.5 * vite)
        // un niveau atteint : la corde se tend d'un coup sec et vibre à peine
        let sec = but > etat && floor(e) > floor(etat) && e >= 2, v = (sec ? 0.2 : vibre) * exp(-dt / 0.11)
        (avant, temps, etat) = (date, sec ? 0 : temps + dt, e)
        vibre = v > 0.004 ? v : 0
        anime = e != but || v > 0.004
    }
}

/// Critères gagnés par un mot de passe ; un mot trop courant ne vaut jamais mieux qu'un brin.
struct SoliditeDuMot: Equatable {
    var longueur = false, variete = false, unicite = false
    /// 0 : vide, 1 à 4 ensuite
    var niveau = 0

    init(_ mot: String) {
        guard !mot.isEmpty else { return }
        let bas = mot.lowercased(), codes = bas.unicodeScalars.map { Int($0.value) }
        let classes = [mot.contains { $0.isLowercase }, mot.contains { $0.isUppercase }, mot.contains { $0.isNumber }, mot.contains { !$0.isLetter && !$0.isNumber }].filter { $0 }.count
        let suites = codes.indices.dropFirst(2).contains { let a = codes[$0] - codes[$0 - 1]; return a == codes[$0 - 1] - codes[$0 - 2] && abs(a) <= 1 }
        let courants = ["password", "motdepasse", "azerty", "qwerty", "123456", "abcdef", "admin", "soleil", "iloveyou", "bonjour", "letmein", "welcome"]
        let courant = courants.contains { bas.contains($0) && bas.count < $0.count + 5 }
        longueur = mot.count >= 9
        variete = classes >= 3
        unicite = !courant && mot.count >= 13 && !suites && Double(Set(bas).count) / Double(bas.count) > 0.6
        niveau = courant ? 1 : 1 + [longueur, variete, unicite].filter { $0 }.count
    }
}

private typealias RVB = SIMD3<Double>
private func melanger(_ a: RVB, _ b: RVB, _ k: Double) -> RVB { a + (b - a) * k }
private func borner(_ x: Double) -> Double { min(1, max(0, x)) }
private func doux(_ u: Double) -> Double { u * u * (3 - 2 * u) }

/// Un point d'un brin : place, profondeur, épaisseur, avancée du front, normale vers le haut.
private struct Point { var x, y, z, e, u, s: Double; var nx = 0.0, ny = -1.0 }

/// La corde est peinte par courtes tranches opaques, de la plus basse à la plus haute : les croisements sont exacts.
private struct Corde {
    var L = 0.0, H = 0.0, etat: Double, vibre: Double, temps: Double, grosseur: Double, fibres: Double, ambre: RVB, clair: Bool

    private var w: Double { H * 0.185 * grosseur }
    private var teintes: [RVB] {
        clair ? [RVB(176, 152, 110) / 255, melanger(ambre, RVB(176, 78, 0) / 255, 0.4), RVB(128, 106, 70) / 255]
            : [RVB(214, 201, 173) / 255, melanger(ambre, RVB(196, 120, 30) / 255, 0.18), RVB(158, 142, 112) / 255]
    }
    private var nuit: RVB { (clair ? RVB(58, 38, 12) : RVB(10, 8, 6)) / 255 }
    private var jour: RVB { (clair ? RVB(255, 246, 224) : RVB(255, 250, 236)) / 255 }
    private var trait: RVB { (clair ? RVB(112, 84, 46) : RVB(26, 22, 18)) / 255 }
    private func encre(_ c: RVB, _ o: Double = 1) -> GraphicsContext.Shading { .color(Color(red: c.x, green: c.y, blue: c.z, opacity: o)) }

    func dessiner(_ g: inout GraphicsContext) {
        guard etat > 0.001, L > 0 else { return }
        let bas = min(3, max(1, Int(etat))), f = etat < 1 ? 0 : etat >= 4 ? 1 : etat - Double(bas)
        var brins = tresser(bas, f)
        // brin seul : il s'amincit vers la droite et s'ouvre en fibres ; le front les rassemble
        if bas == 1 {
            for i in brins[0].indices { brins[0][i].e *= 1 - 0.8 * effil(brins[0][i].u) * (1 - brins[0][i].s) }
            if etat >= 0.6 { fibresLibres(&g, brins[0], borner((etat - 0.6) / 0.4)) }
        }
        for k in 0..<3 {
            let b = brins[k]
            for i in b.indices {
                let a = b[max(0, i - 1)], d = b[min(b.count - 1, i + 1)], l = max(1e-6, hypot(d.x - a.x, d.y - a.y))
                brins[k][i].nx = (d.y - a.y) / l
                brins[k][i].ny = -(d.x - a.x) / l
            }
        }
        let tranches = brins.enumerated().flatMap { k, b in stride(from: 0, to: b.count - 1, by: 2).map { (z: b[$0].z, k: k, i: $0) } }.sorted { $0.z < $1.z }
        for t in tranches { tranche(&g, brins[t.k], t.i, min(brins[t.k].count - 1, t.i + 3), teintes[t.k]) }
        guard etat > 2 else { return }
        let bande = L * 0.3, fin = bas >= 3 ? 1 : doux(borner((f * (L + bande) - L) / bande))
        ligature(&g, brins, 0.02 * L + w * 0.35, doux(borner((etat - 2) * 3)))
        ligature(&g, brins, 0.98 * L - w * 0.35, borner((fin - 0.6) / 0.4))
    }

    /// Les trois brins à l'instant courant, de la forme « bas » vers la suivante.
    private func tresser(_ bas: Int, _ f: Double) -> [[Point]] {
        let w = w, n = Int(L / max(1, L / 260)), marge = w * 0.75, long = L - 2 * marge
        // la torsade fait un nombre juste de demi-tours : ses deux bouts tombent brins écartés, sans croisement
        let tours = max(1, (2 * long / (7.2 * w)).rounded()) - 0.12
        // forme de chaque niveau, en grosseurs de brin : amplitude, longueur d'onde, épaisseur
        let formes: [(a: Double, o: Double, e: Double)] = [(0, 9, 1), (0.52, 2 * long / (w * tours), 1), (1.06, 8.6, 0.94), (1.02, 5.4, 1.02)]
        let tiers = 2 * Double.pi / 3, phases = [[0, 0, 0], [0, .pi, .pi], [0, tiers, 2 * tiers], [0, tiers, 2 * tiers]]
        let A = formes[bas - 1], B = formes[bas], pa = phases[bas - 1], pb = phases[bas], bande = L * 0.3, front = f * (L + bande)
        let lache = borner(1 - (etat - 1) / 1.6) // un brin seul pend un peu, une corde est tendue
        var brins: [[Point]] = [[], [], []], finis = [false, false, false], phi = 1.75
        for i in 0...Int(etat < 1 ? doux(etat) * Double(n) : Double(n)) {
            let u = Double(i) / Double(n), s = f <= 0 ? 0 : f >= 1 ? 1 : doux(borner((front - u * L) / bande))
            let amp = (A.a + (B.a - A.a) * s) * w, onde = (A.o + (B.o - A.o) * s) * w, e = (A.e + (B.e - A.e) * s) * w
            phi += 2 * .pi * long / Double(n) / onde
            let serre = 0.74 + 0.26 * doux(borner(min(u, 1 - u) * long / (w * 2.4)))
            let y0 = H / 2 + lache * w * (0.55 * sin(u * .pi) + 0.22 * sin(u * 9 + 0.6)) + vibre * w * sin(u * .pi) * cos(temps * 42)
            for k in 0..<3 where !finis[k] {
                // présence du brin : le deuxième arrive avec la torsade, le troisième avec la tresse
                let la = bas > k, p = la ? 1 : bas + 1 > k ? s : 0
                if k > 0, p <= 0.02 { continue }
                let ph = phi + pa[k] + (pb[k] - pa[k]) * s, melange = bas >= 3 ? 1 : bas == 2 ? s : 0
                var z = cos(ph) + (sin(2 * ph) - cos(ph)) * melange
                if bas == 1 { z = 0.5 + (z - 0.5) * s }
                // un brin qui rejoint la corde arrive d'en dessous, par la droite ; son bout reste visible, coupé net
                let libre = pow(1 - p, 1.5), y = y0 + amp * serre * sin(ph) + libre * H * 0.62
                if k > 0, libre > 0, y > H - w * 0.62 { finis[k] = true; continue }
                brins[k].append(Point(x: marge + u * long, y: y, z: z - libre * 2, e: e * (la ? 1 : 0.55 + 0.45 * p), u: u, s: la && k == 0 ? s : 1))
            }
        }
        return brins
    }

    private func effil(_ u: Double) -> Double { doux(borner((u - 0.56) / 0.3)) }

    /// contour fermé d'un tronçon, bords décalés de k fois l'épaisseur, arrondi aux vraies extrémités du brin
    private func ruban(_ b: [Point], _ de: Int, _ a: Int, _ k0: Double, _ k1: Double, _ plus: Double = 0) -> Path {
        func bord(_ p: Point, _ q: Double) -> CGPoint { CGPoint(x: p.x + p.nx * q, y: p.y + p.ny * q) }
        func rond(_ p: Point, _ sens: Double) -> [CGPoint] {
            let q0 = k0 * p.e - plus, q1 = k1 * p.e + plus, m = (q0 + q1) / 2, r = (q1 - q0) / 2
            return (1..<9).map { t in
                let g = Double(t) / 9 * .pi, o = bord(p, m + r * cos(g) * sens), si = r * sin(g) * 0.8 * sens
                return CGPoint(x: o.x - p.ny * si, y: o.y + p.nx * si)
            }
        }
        return Path { p in
            p.addLines((de...a).map { bord(b[$0], k1 * b[$0].e + plus) } + (a == b.count - 1 ? rond(b[a], 1) : [])
                + (de...a).reversed().map { bord(b[$0], k0 * b[$0].e - plus) } + (de == 0 ? rond(b[0], -1) : []))
            p.closeSubpath()
        }
    }

    private func tranche(_ g: inout GraphicsContext, _ b: [Point], _ de: Int, _ a: Int, _ teinte: RVB) {
        g.fill(ruban(b, de, a, -0.5, 0.5, max(0.5, w * 0.05)), with: encre(trait))
        // plus un brin passe bas, plus il est dans l'ombre des autres
        let ombre = 0.46 * pow(borner(-b[de].z), 1.2)
        // volume : bandes de plus en plus claires, décalées vers la lumière (bas, haut, teinte)
        for (k0, k1, m) in [(-0.5, 0.5, 0.3), (-0.38, 0.49, 0.18), (-0.26, 0.46, 0.08), (-0.1, 0.43, -0.03), (0.04, 0.39, -0.13), (0.16, 0.32, -0.24)] {
            g.fill(ruban(b, de, a, k0, k1), with: encre(melanger(melanger(teinte, m >= 0 ? nuit : jour, abs(m)), nuit, ombre)))
        }
        // fibres en biais : chaque tranche dessine la portion qui la traverse
        guard fibres > 0, w >= 5, b.count > 2 else { return }
        let saut = max(2, w * 0.42 / (b[1].x - b[0].x)), etendue = saut * 1.9
        var fils = Path()
        for q in Int(((Double(de) - etendue / 2) / saut).rounded(.down))...Int((Double(a) + etendue / 2) / saut) {
            fils.addLines((de...a).compactMap { i in
                let v = (Double(i) - Double(q) * saut) / etendue, p = b[i], h = sin(v * .pi) * 0.48 * p.e
                return abs(v) > 0.5 ? nil : CGPoint(x: p.x + p.nx * h, y: p.y + p.ny * h)
            })
        }
        g.stroke(fils, with: encre(melanger(melanger(teinte, nuit, 0.42), nuit, ombre), 0.5 * fibres), lineWidth: max(0.6, w * 0.05))
    }

    /// bout effiloché du brin seul
    private func fibresLibres(_ g: inout GraphicsContext, _ b: [Point], _ force: Double) {
        for k in 0..<9 {
            let v = Double(k) / 4 - 1, fin = 0.86 + 0.14 * abs(sin(Double(k) * 2.7 + 1)), graine = sin(Double(k) * 5.3)
            let fil = Path { p in
                p.addLines(b.filter { $0.u >= 0.5 && $0.u <= fin }.map { p in
                    let o = effil(p.u) * (1 - p.s) * force, q = (p.u - 0.5) / 0.5
                    let ecart = v * w * 0.34 * (1 - 0.4 * q) + o * w * (v * 1.35 * pow(q, 1.4) + graine * 0.3 * sin(q * 5 + Double(k))) + o * w * 0.35 * q * q
                    return CGPoint(x: p.x, y: p.y + ecart)
                })
            }
            g.stroke(fil, with: encre(melanger(teintes[0], k % 2 == 1 ? nuit : jour, k % 2 == 1 ? 0.28 : 0.12)), style: StrokeStyle(lineWidth: w * (0.13 + 0.05 * abs(graine)), lineCap: .round))
        }
    }

    /// quelques tours de fil qui serrent la corde, posés l'un après l'autre
    private func ligature(_ g: inout GraphicsContext, _ brins: [[Point]], _ x: Double, _ force: Double) {
        let ici = brins.joined().filter { abs($0.x - x) < w * 0.7 && $0.y < H }
        guard force > 0.01, let haut = ici.map({ $0.y - $0.e / 2 }).min(), let bas = ici.map({ $0.y + $0.e / 2 }).max() else { return }
        let m = (haut + bas) / 2, h = min(w * 1.6, (bas - haut) / 2 + w * 0.1), l = w * 0.3, teinte = melanger(teintes[1], nuit, 0.32)
        for i in 0..<4 {
            let pose = borner(force * 4 - Double(i)), hh = h * (1.12 - 0.12 * pose)
            guard pose > 0 else { continue }
            let tour = Path(ellipseIn: CGRect(x: -l * 0.56, y: -hh, width: l * 1.12, height: 2 * hh))
                .applying(CGAffineTransform(translationX: x + (Double(i) - 1.5) * l * 0.96, y: m).rotated(by: 0.05))
            func stop(_ c: RVB, _ p: Double) -> Gradient.Stop { .init(color: Color(red: c.x, green: c.y, blue: c.z), location: p) }
            let volume = Gradient(stops: [stop(melanger(teinte, nuit, 0.2), 0), stop(melanger(teinte, jour, 0.32), 0.26), stop(teinte, 0.55), stop(melanger(teinte, nuit, 0.5), 1)])
            g.drawLayer { c in
                c.opacity = pose
                c.fill(tour, with: .linearGradient(volume, startPoint: CGPoint(x: 0, y: m - hh), endPoint: CGPoint(x: 0, y: m + hh)))
                c.stroke(tour, with: encre(nuit, 0.45), lineWidth: max(0.5, w * 0.04))
            }
        }
    }
}

// MARK: - Essai

struct Essai: View {
    private static let demo = "loutrebru7K!vents"
    @Environment(\.colorScheme) private var theme
    @State private var mot = String(demo.prefix(6))
    @State private var frappe: Task<Void, Never>?

    var body: some View {
        VStack(spacing: 26) {
            SecureField("Mot de passe", text: $mot)
                .textFieldStyle(.plain).font(.system(size: 26)).tint(Color(red: 0.984, green: 0.749, blue: 0.141))
                .padding(.horizontal, 26).frame(height: 74)
                .background(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: RoundedRectangle(cornerRadius: 22))
                .overlay { RoundedRectangle(cornerRadius: 22).strokeBorder(.primary.opacity(0.18)) }
            // cliquer la corde rejoue la frappe : un critère gagné à la fois
            TresseDeMotDePasse(mot: mot).frame(height: 120).contentShape(Rectangle()).onTapGesture(perform: rejouer)
        }
        .frame(width: 460)
    }

    private func rejouer() {
        frappe?.cancel()
        mot = String(Self.demo.prefix(6))
        frappe = Task {
            for (i, pause) in [250, 90, 90, 530, 90, 550, 80, 80, 80, 80, 80].enumerated() {
                try? await Task.sleep(for: .milliseconds(pause))
                if Task.isCancelled { return }
                mot = String(Self.demo.prefix(7 + i))
            }
        }
    }
}

#Preview { Essai() }
