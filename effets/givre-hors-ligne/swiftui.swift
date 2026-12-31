import SwiftUI

/// Givre hors ligne (sHADEX)
/// Hors connexion, le givre gagne les bords du contenu, qui reste lisible au centre ; au retour, il fond depuis le centre.
///
/// `.givre(horsLigne:)` suit la forme du contenu ; poser l'ombre portée après. État du réseau : `NWPathMonitor`.
struct Givre: ViewModifier {
    var horsLigne: Bool
    var avancee: Double = 0.55 // sx:avancee
    var opacite: Double = 0.9 // sx:opacite
    var refraction: Double = 5 // sx:refraction
    var duree: Double = 1.5 // sx:duree/1000

    @Environment(\.colorScheme) private var theme
    @Environment(\.displayScale) private var echelle
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var carte: (image: Image, taille: CGSize)?
    @State private var taille = CGSize.zero
    @State private var prise = 0.0 // de 0 à avancee
    @State private var fonte = 0.0 // de 0 à 1
    @State private var course: (de: Double, duree: Double, t: Double)?

    func body(content: Content) -> some View {
        TimelineView(.animation(paused: course == nil || carte == nil)) { temps in
            content
                .layerEffect(
                    ShaderLibrary.shadexGivre(
                        .float2(taille), .float(1 / echelle), .float(prise * 0.6), .float(fonte), .float(refraction), .float(opacite),
                        .float(theme == .dark ? 0 : 1), .image(carte?.image ?? Image(systemName: "snowflake"))),
                    maxSampleOffset: CGSize(width: refraction * 2 + 2, height: refraction * 2 + 2),
                    isEnabled: carte != nil && prise > 0 && fonte < 1)
                .onChange(of: temps.date) { avant, apres in
                    let dt = apres.timeIntervalSince(avant)
                    avancer(dt > 0.1 ? 1 / 60 : dt)
                }
        }
        .onGeometryChange(for: CGSize.self) { $0.size } action: { taille = $0 }
        .onAppear { if horsLigne { prise = avancee } }
        .onChange(of: horsLigne) { basculer() }
        .task(id: horsLigne ? taille : .zero) {
            // les cristaux ne poussent qu'une fois par taille, hors du fil principal
            guard horsLigne, taille.width > 1, carte?.taille != taille else { return }
            let (t, k) = (taille, min(echelle, 700 / taille.width))
            let image = await Task.detached(priority: .userInitiated) { Cristaux.pousser(Int(t.width * k), Int(t.height * k), u: k * min(max(t.width / 430 * 0.74, 0.5), 1)) }.value
            if let image, !Task.isCancelled { carte = (Image(decorative: image, scale: 1), t) }
        }
    }

    private func basculer() {
        if calme { (prise, fonte, course) = (horsLigne ? avancee : 0, 0, nil) }
        else if !horsLigne { course = prise > 0 ? (fonte, 1.15, 0) : nil }
        else {
            // le froid reprend pendant la fonte : on repart d'une glace plus courte plutôt que de sauter
            if fonte > 0 { (prise, fonte) = (max(0, avancee * (1 - fonte * 1.6)), 0) }
            course = (prise, max(0.25, duree * (1 - prise / avancee)), 0)
        }
    }

    private func avancer(_ dt: Double) {
        guard var c = course else { return }
        c.t += dt
        let a = min(1, c.t / c.duree)
        if horsLigne { prise = c.de + (avancee - c.de) * (1 - pow(1 - a, 1.7)) } // la prise ralentit en avançant
        else { fonte = c.de + (1 - c.de) * (0.3 * a + 0.7 * a * a * (3 - 2 * a)) }
        course = a < 1 ? c : nil
        if a == 1, !horsLigne { (prise, fonte) = (0, 0) }
    }
}

extension View {
    func givre(horsLigne: Bool) -> some View { modifier(Givre(horsLigne: horsLigne)) }
}

/// Croissance dendritique : des tiges partent des bords, chacune émet des branches à 60°, qui en émettent d'autres.
/// Toutes avancent ensemble et s'arrêtent au contact d'une voisine, d'où les vides nets entre les fougères.
private enum Cristaux {
    private struct Pointe {
        var x: Double, y: Double, a: Double, n: Int, retard: Double, courbe: Double, vif: Double, vie: Double, long: Double
        var id: Int32, d = 0.0, prochain: Double, cote: Double, age = 0
    }

    /// `u` : taille d'un point d'interface dans la carte.
    static func pousser(_ l: Int, _ h: Int, u: Double) -> CGImage? {
        guard l > 8, h > 8 else { return nil }
        var graine: UInt32 = 20_261_231
        func hasard() -> Double { graine = graine &* 1_664_525 &+ 1_013_904_223; return Double(graine) / 4_294_967_296 }
        let L = Double(l), H = Double(h), cote = min(L, H), maille = 2.1 * u, gl = Int(L / maille) + 3
        var pris = [Int32](repeating: 0, count: gl * (Int(H / maille) + 3)), pointes: [Pointe] = []
        let niveaux: [(pas: Double, saut: Double, l: Double, haut: Double)] = [(2.5, 5, 1.3, 235), (2, 4, 0.85, 200), (1.5, 1e9, 0.55, 160)]
        func lancer(_ x: Double, _ y: Double, _ a: Double, _ n: Int, retard: Double, courbe: Double, vif: Double, vie: Double) {
            pointes.append(Pointe(x: x, y: y, a: a, n: n, retard: retard, courbe: courbe, vif: vif, vie: vie, long: vie, id: Int32(pointes.count + 1),
                                  prochain: niveaux[n].saut * u * (0.6 + hasard() * 0.5), cote: hasard() < 0.5 ? 1 : -1))
        }
        var s = 0.0
        while s < 2 * (L + H) {
            let (x, y, a) = s < L ? (s, 0, Double.pi / 2) : s < L + H ? (L, s - L, .pi) : s < 2 * L + H ? (2 * L + H - s, H, -.pi / 2) : (0, 2 * (L + H) - s, 0)
            let coin = min(hypot(min(x, L - x), min(y, H - y)) / (cote * 0.42), 1) // 0 dans un angle
            lancer(x, y, a + (hasard() - 0.5) * 1.5, 0, retard: hasard() * 26 + coin * 12, courbe: (hasard() - 0.5) * 0.02 / u,
                   vif: 0.55 + hasard() * 0.6 + (1 - coin) * 0.25, vie: cote * 0.62 * (0.5 + hasard() * 0.8))
            s += (12 + hasard() * 30) * u
        }
        // rouge : instant d'arrivée ; vert : relief
        var pixels = [UInt8](repeating: 0, count: l * h * 4)
        for i in 0..<l * h { pixels[i * 4] = 255; pixels[i * 4 + 3] = 255 }
        pixels.withUnsafeMutableBufferPointer { px in
            /// pose un segment : l'arrivée la plus tôt et le relief le plus haut l'emportent
            func tracer(_ x0: Double, _ y0: Double, _ x1: Double, _ y1: Double, _ t: UInt8, _ w: Double, _ haut: Double) {
                let r = w * 1.9 + 1, dx = x1 - x0, dy = y1 - y0, n = max(dx * dx + dy * dy, 1e-9)
                let xa = max(0, Int(min(x0, x1) - r)), xb = min(l - 1, Int(max(x0, x1) + r) + 1), ya = max(0, Int(min(y0, y1) - r)), yb = min(h - 1, Int(max(y0, y1) + r) + 1)
                guard xa <= xb, ya <= yb else { return }
                for y in ya...yb { for x in xa...xb {
                    let ax = Double(x) + 0.5 - x0, ay = Double(y) + 0.5 - y0, k = min(max((ax * dx + ay * dy) / n, 0), 1), ex = ax - dx * k, ey = ay - dy * k, d2 = ex * ex + ey * ey
                    if d2 > r * r { continue }
                    let i = (y * l + x) * 4, v = UInt8(min(255, haut * exp(-d2 / (w * w * 0.62 + 0.12)) + haut * 0.24 * (1 - d2 / (r * r))))
                    if t < px[i] { px[i] = t }
                    if v > px[i + 1] { px[i + 1] = v }
                } }
            }
            for t in 0..<210 {
                var vivantes = false
                for i in pointes.indices where pointes[i].vie > 0 {
                    var p = pointes[i]
                    vivantes = true
                    defer { pointes[i] = p }
                    if p.retard > 0 { p.retard -= 1; continue }
                    let nv = niveaux[p.n], ds = nv.pas * u * p.vif, x = p.x + cos(p.a) * ds, y = p.y + sin(p.a) * ds
                    if x < 0 || y < 0 || x >= L || y >= H, p.d > 0 || p.n > 0 { p.vie = 0; continue }
                    let c = (Int(min(max(y, 0), H - 1) / maille) + 1) * gl + Int(min(max(x, 0), L - 1) / maille) + 1
                    if pris[c] != 0, pris[c] != p.id, p.age >= 4 { p.vie = 0; continue }
                    if pris[c] == 0 { pris[c] = p.id }
                    let fin = 0.5 + 0.5 * min(1, p.vie / p.long * 1.6) // la branche s'effile vers sa pointe
                    tracer(p.x, p.y, x, y, UInt8((Double(t) / 210 * 235).rounded()), nv.l * u * fin, nv.haut * (0.55 + 0.45 * fin))
                    (p.x, p.y, p.d, p.age, p.vie) = (x, y, p.d + ds, p.age + 1, p.vie - ds)
                    p.a += p.courbe * ds + (hasard() - 0.5) * 0.05
                    if p.n < 2, p.d >= p.prochain {
                        p.prochain += nv.saut * u * (0.8 + hasard() * 0.4)
                        for c2 in p.n == 0 ? [1, -1] : [p.cote] {
                            lancer(p.x, p.y, p.a + c2 * .pi / 3 * (0.94 + hasard() * 0.12), p.n + 1, retard: p.n > 0 ? 1 : 2, courbe: p.courbe * 0.5,
                                   vif: 0.75 + hasard() * 0.35, vie: (p.n > 0 ? 15 : 62) * u * (0.5 + hasard()))
                        }
                        p.cote = -p.cote
                    }
                }
                if !vivantes { break }
            }
        }
        guard let source = CGDataProvider(data: Data(pixels) as CFData), let espace = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        return CGImage(width: l, height: h, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: l * 4, space: espace,
                       bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.noneSkipLast.rawValue), provider: source, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var horsLigne = true

    var body: some View {
        let trait = theme == .dark ? Color(red: 0.894, green: 0.863, blue: 0.796) : Color(red: 0.169, green: 0.149, blue: 0.098)
        let vert = theme == .dark ? Color(red: 0.19, green: 0.82, blue: 0.345) : Color(red: 0.153, green: 0.376, blue: 0.22)
        Button { horsLigne.toggle() } label: {
            VStack(spacing: 0) {
                EssaiPaysage()
                HStack {
                    VStack(alignment: .leading, spacing: 10) {
                        Capsule().frame(width: 170, height: 9).opacity(0.75)
                        Capsule().frame(width: 104, height: 7).opacity(0.45)
                    }
                    Spacer()
                    Circle().fill(horsLigne ? .clear : vert).stroke(horsLigne ? trait.opacity(0.6) : vert, lineWidth: 3).frame(width: 14, height: 14)
                        .animation(.easeInOut(duration: 0.4), value: horsLigne)
                }
                .foregroundStyle(trait).padding(.horizontal, 30).frame(height: 74)
            }
            .frame(width: 430, height: 318)
            .background(theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89))
            .clipShape(.rect(cornerRadius: 19))
            .givre(horsLigne: horsLigne)
            .shadow(color: .black.opacity(theme == .dark ? 0.5 : 0.28), radius: 16, y: 12)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Connexion")
        .accessibilityValue(horsLigne ? "Hors ligne" : "En ligne")
    }
}

/// Un paysage dessiné, pour ne dépendre d'aucune image : brume, crêtes, sapins et lac.
private struct EssaiPaysage: View {
    var variante = 0

    var body: some View {
        Canvas { dessin, t in
            var graine = 77 + variante * 131
            func hasard() -> Double { graine = graine * 16807 % 2_147_483_647; return Double(graine) / 2_147_483_647 }
            func teinte(_ r: Double, _ v: Double, _ b: Double) -> Color { Color(red: r, green: v, blue: b) }
            let l = t.width, h = t.height, rive = h * 0.78, soleil = CGPoint(x: l * (0.68 - 0.3 * Double(variante % 2)), y: h * 0.3)
            dessin.fill(Path(CGRect(origin: .zero, size: t)), with: .linearGradient(Gradient(colors: [teinte(0.45, 0.5, 0.52), teinte(0.83, 0.7, 0.56), teinte(0.95, 0.82, 0.62)]), startPoint: .zero, endPoint: .init(x: 0, y: h * 0.6)))
            dessin.fill(Path(CGRect(origin: .zero, size: t)), with: .radialGradient(Gradient(colors: [teinte(1, 0.95, 0.8), teinte(1, 0.92, 0.74).opacity(0.45), teinte(1, 0.9, 0.7).opacity(0.12), teinte(1, 0.9, 0.7).opacity(0)]), center: soleil, startRadius: h * 0.04, endRadius: h * 0.75))
            for k in 0..<4 { // des crêtes de plus en plus proches
                let q = Double(k) / 3, p = hasard() * 6, base = 0.5 + 0.09 * Double(k), ampleur = 0.26 - 0.055 * Double(k)
                var crete = Path()
                crete.move(to: .init(x: 0, y: h))
                for i in 0...160 {
                    let x = Double(i) / 160
                    let y = base - ampleur * (0.62 * abs(sin(x * 3.7 + p)) + 0.26 * abs(sin(x * 9.1 + p * 2)) + 0.09 * abs(sin(x * 27 + p * 3)) + 0.03 * hasard())
                    crete.addLine(to: .init(x: x * l, y: y * h))
                }
                crete.addLine(to: .init(x: l, y: h))
                let haut = teinte(0.6 - 0.42 * q, 0.55 - 0.35 * q, 0.5 - 0.36 * q), bas = teinte(0.8 - 0.55 * q, 0.69 - 0.44 * q, 0.56 - 0.38 * q)
                dessin.fill(crete, with: .linearGradient(Gradient(colors: [haut, bas]), startPoint: .init(x: 0, y: h * (base - ampleur)), endPoint: .init(x: 0, y: h * (base + 0.12))))
            }
            for i in 0..<70 { // les sapins de la rive
                let x = l * (Double(i) + hasard()) / 70, haut = h * (0.05 + 0.13 * hasard() * (0.5 + abs(x / l - 0.5) * 1.4)), v = 0.07 + 0.07 * hasard()
                for e in 0..<4 {
                    let y = rive - haut * (1 - Double(e) * 0.22), d = haut * (0.09 + 0.055 * Double(e))
                    dessin.fill(Path { $0.addLines([.init(x: x, y: y), .init(x: x + d, y: y + haut * 0.36), .init(x: x - d, y: y + haut * 0.36)]) }, with: .color(teinte(v * 0.9, v * 1.15, v * 0.8)))
                }
            }
            let lac = CGRect(x: 0, y: rive, width: l, height: h - rive)
            dessin.fill(Path(lac), with: .linearGradient(Gradient(colors: [teinte(0.13, 0.14, 0.11), teinte(0.5, 0.44, 0.36), teinte(0.3, 0.29, 0.26)]), startPoint: .init(x: 0, y: rive), endPoint: .init(x: 0, y: h)))
            for _ in 0..<90 { // rides et reflets
                let y = rive + (h - rive) * hasard(), large = l * (0.02 + 0.08 * hasard()), x = soleil.x + (hasard() - 0.5) * l * (hasard() < 0.6 ? 0.22 : 1.4)
                dessin.fill(Path(ellipseIn: CGRect(x: x - large / 2, y: y, width: large, height: h * 0.004)), with: .color(teinte(1, 0.88, 0.66).opacity(0.1 + 0.4 * hasard())))
            }
        }
    }
}

#Preview { Essai() }
