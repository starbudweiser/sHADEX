import SwiftUI

/// Essaim de pixels (sHADEX)
/// Les points d'une image s'écartent du curseur puis reprennent leur place ; sans curseur, un passage les trouble doucement.
///
///     EssaimDePixels(actif: enCours) { Image("logo").resizable().scaledToFit() }
///
/// Le fond du composant est transparent : les points se lisent mieux sur un panneau sombre.
struct EssaimDePixels<Source: View>: View {
    /// à faux, les points finissent de reprendre leur place, puis tout s'arrête : plus aucun calcul
    var actif = true
    var points: Double = 8000 // sx:points
    var grain: Double = 2 // sx:grain
    var force: Double = 1 // sx:force
    var teinte = Color(red: 1, green: 0.769, blue: 0.42) // sx:teinte
    var origine = false // sx:origine
    /// image, SF Symbol ou vue à réduire en points ; changer `.id(…)` pour en relire une autre
    @ViewBuilder var source: () -> Source

    @Environment(\.self) private var milieu
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var nuage: [Grain] = []
    @State private var image: CGImage?
    @State private var taille = CGSize.zero
    @State private var t = 0.0
    @State private var avant: Date?
    @State private var anime = false
    @State private var curseur: CGPoint?

    var body: some View {
        TimelineView(.animation(minimumInterval: 1 / 30, paused: !anime)) { instant in
            ZStack {
                Color.clear
                if let image { Image(decorative: image, scale: 1).resizable().interpolation(.none) }
            }
            .onChange(of: instant.date) { _, date in avancer(date) }
        }
        .contentShape(Rectangle())
        .onContinuousHover { e in
            if case let .active(p) = e { let k = min(taille.width, taille.height) * 0.42; curseur = CGPoint(x: (p.x - taille.width / 2) / k, y: (p.y - taille.height / 2) / k) } else { curseur = nil }
        }
        .onGeometryChange(for: CGSize.self) { $0.size } action: { taille = $0; peindre(nuage, t, $0) }
        .onChange(of: points, initial: true) { nuage = Grain.lire(source(), nombre: Int(points)); peindre(nuage, t, taille) }
        .onChange(of: [grain, force, origine ? 1 : 0]) { peindre(nuage, t, taille) }
        .onChange(of: teinte) { peindre(nuage, t, taille) }
        .onChange(of: actif && !calme, initial: true) { _, joue in if joue, !anime { avant = nil; anime = true } }
        .accessibilityRepresentation { source() }
    }

    private func avancer(_ date: Date) {
        guard anime else { return }
        let dt = avant.map { min(0.1, date.timeIntervalSince($0)) } ?? 1 / 30, u = t + dt
        (avant, t) = (date, u)
        let suite = ecarter(u, dt)
        nuage = suite
        peindre(suite, u, taille)
        anime = !calme && (actif || suite.contains { abs($0.ex) + abs($0.ey) > 0.002 })
    }

    // MARK: mouvement

    /// chaque point fuit le curseur, plus ou moins vivement, et revient de lui-même
    private func ecarter(_ t: Double, _ dt: Double) -> [Grain] {
        let q = curseur ?? CGPoint(x: cos(t * 0.9) * 0.45, y: sin(t * 1.3) * 0.35), suivi = 1 - pow(0.88, dt * 30), elan = actif ? 0.42 * force : 0
        return nuage.map { p in
            var p = p
            let dx = p.x - q.x, dy = p.y - q.y, d = max(0.001, hypot(dx, dy)), k = doux(1 - d / 0.5) * elan * (0.5 + p.h)
            p.ex += (dx / d * k - p.ex) * suivi
            p.ey += (dy / d * k - p.ey) * suivi
            return p
        }
    }

    private func placer(_ p: Grain, _ t: Double) -> (x: Double, y: Double, z: Double, a: Double) {
        (p.x + p.ex + sin(t * 2 + p.f) * 0.004, p.y + p.ey + cos(t * 1.7 + p.f) * 0.004, p.z, 0.9)
    }

    // MARK: dessin

    /// Points posés dans une petite image, 640 px de large au plus, une fois par pas.
    private func peindre(_ nuage: [Grain], _ t: Double, _ taille: CGSize) {
        let L = min(640, Int(taille.width)), H = Int(Double(L) * taille.height / max(1, taille.width)), g = max(1, Int(grain))
        guard L > 1, H > 1, !nuage.isEmpty else { return }
        let c = teinte.resolve(in: milieu), ton = SIMD3(Double(c.red), Double(c.green), Double(c.blue)) * 255, echelle = Double(min(L, H)) * 0.42
        var pixels = Data(count: L * H * 4)
        pixels.withUnsafeMutableBytes { (px: UnsafeMutableRawBufferPointer) in
            for p in nuage {
                let o = placer(p, t), persp = 2.8 / max(1.2, 2.8 - o.z)
                let x = Int(Double(L) / 2 + o.x * persp * echelle), y = Int(Double(H) / 2 + o.y * persp * echelle)
                if x < 0 || y < 0 || x > L - g || y > H - g { continue }
                let rvb = origine ? p.rvb : ton * (0.45 + p.lum * 0.75), a = Int(min(255, max(0, o.a * (0.75 + o.z) * 255)))
                let (r, v, b) = (UInt8(min(255, rvb.x)), UInt8(min(255, rvb.y)), UInt8(min(255, rvb.z)))
                for j in y..<(y + g) { for i in x..<(x + g) {
                    let k = (j * L + i) * 4
                    px[k] = r; px[k + 1] = v; px[k + 2] = b
                    px[k + 3] = UInt8(min(255, Int(px[k + 3]) + a))
                } }
            }
        }
        guard let flux = CGDataProvider(data: pixels as CFData), let rvb = CGColorSpace(name: CGColorSpace.sRGB) else { return }
        image = CGImage(width: L, height: H, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: L * 4, space: rvb, bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.last.rawValue),
                        provider: flux, decode: nil, shouldInterpolate: false, intent: .defaultIntent)
    }
}

/// Un point : place de -1 à 1, léger relief, couleur d'origine, luminance et deux hasards stables.
private struct Grain {
    var x, y, z: Double, rvb: SIMD3<Double>, lum: Double, f: Double, h: Double, ex = 0.0, ey = 0.0

    /// Points d'une vue : fond écarté (transparence, sinon couleur du bord), relief bombé.
    @MainActor static func lire(_ source: some View, nombre: Int) -> [Grain] {
        let T = 180, cote = CGRect(x: 0, y: 0, width: T, height: T)
        var d = [UInt8](repeating: 0, count: T * T * 4)
        guard let cliche = ImageRenderer(content: source.frame(width: 180, height: 180)).cgImage, let rvb = CGColorSpace(name: CGColorSpace.sRGB) else { return [] }
        d.withUnsafeMutableBytes {
            CGContext(data: $0.baseAddress, width: T, height: T, bitsPerComponent: 8, bytesPerRow: T * 4, space: rvb, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)?.draw(cliche, in: cote)
        }
        func couleur(_ x: Int, _ y: Int) -> SIMD3<Double> { let i = (y * T + x) * 4, a = max(1, Double(d[i + 3])) / 255; return SIMD3(Double(d[i]), Double(d[i + 1]), Double(d[i + 2])) / a }
        let plein = (0..<T * T).filter { d[$0 * 4 + 3] >= 50 }.map { (x: $0 % T, y: $0 / T) }
        guard let x0 = plein.map(\.x).min(), let x1 = plein.map(\.x).max(), let y0 = plein.first?.y, let y1 = plein.last?.y else { return [] }
        // image pleine : la couleur moyenne du bord est celle du fond
        let transparent = Double(plein.count) < 0.9 * Double((x1 - x0 + 1) * (y1 - y0 + 1))
        let bord = plein.filter { $0.x < x0 + 3 || $0.x > x1 - 3 || $0.y < y0 + 3 || $0.y > y1 - 3 }.map { couleur($0.x, $0.y) }
        let fond = bord.reduce(.zero, +) / Double(max(1, bord.count)), opaques = plein.filter { d[($0.y * T + $0.x) * 4 + 3] >= 90 }
        var liste = transparent ? opaques : opaques.filter { let e = couleur($0.x, $0.y) - fond; return (e * e).sum() >= 34 * 34 }
        // sujet trop proche du fond : on garde toute l'image
        if liste.count < 500 { liste = opaques }
        guard !liste.isEmpty else { return [] }
        var graine = 7
        func alea() -> Double { graine = graine * 16807 % 2147483647; return Double(graine) / 2147483647 }
        for i in stride(from: liste.count - 1, to: 0, by: -1) { liste.swapAt(i, Int(alea() * Double(i + 1))) }
        return (0..<min(nombre, liste.count * 2)).map { i in
            let (x, y) = liste[i % liste.count], c = couleur(x, y), lum = (c * SIMD3(0.299, 0.587, 0.114)).sum() / 255
            let u = (Double(x) + alea()) / 90 - 1, v = (Double(y) + alea()) / 90 - 1
            return Grain(x: u, y: v, z: max(0, 1 - (u * u + v * v) * 0.8).squareRoot() * 0.22 + (lum - 0.5) * 0.12 - 0.1, rvb: c, lum: lum, f: alea() * 6.283, h: alea())
        }
    }
}

private func doux(_ t: Double) -> Double { t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t) }

// MARK: - Essai

struct Essai: View {
    @State private var survole = false
    @State private var lance = false

    var body: some View {
        // survoler anime le nuage ; toucher le lance ou l'arrête
        EssaimDePixels(actif: survole || lance) { EssaiFeuille() }
            .frame(width: 520, height: 350)
            .background(Color(red: 0.078, green: 0.071, blue: 0.063), in: RoundedRectangle(cornerRadius: 10))
            .onHover { survole = $0 }
            .onTapGesture { lance.toggle() }
    }
}

/// icône d'exemple : une feuille et ses nervures
private struct EssaiFeuille: View {
    var body: some View {
        Canvas { g, taille in
            g.scaleBy(x: taille.width / 200, y: taille.height / 200)
            let feuille = Path { p in
                p.move(to: CGPoint(x: 38, y: 162))
                p.addCurve(to: CGPoint(x: 176, y: 24), control1: CGPoint(x: 22, y: 88), control2: CGPoint(x: 72, y: 28))
                p.addCurve(to: CGPoint(x: 38, y: 162), control1: CGPoint(x: 178, y: 128), control2: CGPoint(x: 120, y: 184))
            }
            let nervures = Path { p in
                p.move(to: CGPoint(x: 34, y: 168)); p.addCurve(to: CGPoint(x: 150, y: 52), control1: CGPoint(x: 76, y: 128), control2: CGPoint(x: 108, y: 98))
                p.move(to: CGPoint(x: 78, y: 126)); p.addLine(to: CGPoint(x: 74, y: 92))
                p.move(to: CGPoint(x: 106, y: 98)); p.addLine(to: CGPoint(x: 142, y: 100))
            }
            let cuivre = Gradient(colors: [Color(red: 0.761, green: 0.392, blue: 0.11), Color(red: 1, green: 0.831, blue: 0.537)])
            g.fill(feuille, with: .linearGradient(cuivre, startPoint: CGPoint(x: 40, y: 160), endPoint: CGPoint(x: 170, y: 30)))
            g.blendMode = .destinationOut
            g.stroke(nervures, with: .color(.black), style: StrokeStyle(lineWidth: 9, lineCap: .round))
        }
    }
}

#Preview { Essai() }
