import SwiftUI

/// Contraste local (sHADEX)
/// Un texte posé sur une photo reste lisible : sous chaque ligne, seul ce qui est trop clair s'assombrit, juste assez.
struct ContrasteLocal<Photo: View, Textes: View>: View {
    var suivi: AnyHashable = 0 // à changer dès que la photo change ou se déplace
    var voile = true
    var surMesure: (Double) -> Void = { _ in } // contraste atteint sous le texte
    @ViewBuilder var photo: Photo // une Image ou n'importe quelle vue, qui remplit le cadre
    @ViewBuilder var textes: Textes // textes clairs ; leurs lignes sont relevées toutes seules
    var contraste: Double = 5.5 // sx:contraste
    var douceur: Double = 50 // sx:douceur
    var duree: Double = 0.18 // sx:duree/1000

    @State private var grille = GrilleContraste()
    @State private var image: CGImage?
    @State private var actif = false
    @Environment(\.self) private var environnement
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        photo.frame(maxWidth: .infinity, maxHeight: .infinity)
            .overlay {
                TimelineView(.animation(paused: !actif)) { temps in
                    Group { if let image { Image(decorative: image, scale: 1).resizable().interpolation(.high) } else { Color.clear } }
                        .onChange(of: temps.date) { avancer(temps.date) }
                }
                .allowsHitTesting(false)
            }
            .overlay {
                textes.frame(maxWidth: .infinity, maxHeight: .infinity)
                    .backgroundPreferenceValue(Text.LayoutKey.self) { v in
                        GeometryReader { g in
                            let lignes = v.flatMap { t in t.layout.map { $0.typographicBounds.rect.offsetBy(dx: g[t.origin].x, dy: g[t.origin].y) } }
                            Color.clear
                                .onChange(of: lignes, initial: true) { grille.mesurer(g.size, lignes, douceur); changer(net: true) }
                                .onChange(of: g.size) { grille.mesurer(g.size, lignes, douceur); changer(net: true) }
                                .onChange(of: douceur) { grille.mesurer(g.size, lignes, douceur); changer(net: true) }
                        }
                    }
            }
            .onChange(of: suivi) { changer(net: calme) }
            .onChange(of: contraste) { changer(net: calme) }
            .onChange(of: voile) { changer(net: calme) }
            .clipped()
    }

    /// relit la photo en tout petit, puis le voile la rejoint
    private func changer(net: Bool) {
        guard grille.taille.width > 1 else { return }
        let vue = ImageRenderer(content: photo.frame(width: grille.taille.width, height: grille.taille.height).clipped().environment(\.self, environnement))
        vue.scale = CGFloat(grille.l) / grille.taille.width
        guard let copie = vue.cgImage else { return }
        grille.viser(copie, contraste: contraste, force: voile ? 1 : 0)
        if net { grille.approcher(1); peindre() } else { actif = true }
    }

    private func avancer(_ date: Date) {
        let dt = min(0.05, max(0, grille.avant.map { date.timeIntervalSince($0) } ?? 0))
        grille.avant = date
        let ecart = grille.approcher(1 - exp(-dt * 2.2 / duree))
        if ecart < 0.004 { grille.approcher(1); grille.avant = nil; actif = false }
        peindre()
    }

    private func peindre() { image = grille.image(); surMesure(grille.contrasteAtteint) }
}

/// une petite grille d'opacités, élargie puis adoucie, étirée sur la photo
@MainActor private final class GrilleContraste {
    var taille = CGSize(width: 1, height: 1), avant: Date?
    let l = 100
    private var h = 1, a: [Float] = [], but: [Float] = [], lum: [Float] = [], poids: [Float] = [], dedans: [Int] = []

    /// distance de chaque case à la ligne de texte la plus proche : décroissance en cloche, sans contour
    func mesurer(_ t: CGSize, _ lignes: [CGRect], _ douceur: Double) {
        guard t.width > 1, t.height > 1 else { return }
        taille = t
        let n = max(8, Int(CGFloat(l) * t.height / t.width))
        if n != h || a.isEmpty { h = n; a = Array(repeating: 0, count: l * h); but = a; lum = a }
        dedans = []
        poids = (0..<l * h).map { i in
            let p = CGPoint(x: (CGFloat(i % l) + 0.5) * t.width / CGFloat(l), y: (CGFloat(i / l) + 0.5) * t.height / CGFloat(h))
            let d = lignes.map { q in
                let r = q.insetBy(dx: 0, dy: q.height * 0.16)
                return hypot(max(r.minX - p.x, 0, p.x - r.maxX), max(r.minY - p.y, 0, p.y - r.maxY))
            }.min() ?? 1e6
            if d == 0 { dedans.append(i) }
            return Float(exp(-pow(max(0, d - 2) / (douceur * 0.62), 2)))
        }
    }

    /// opacité nécessaire par case (WCAG, texte blanc), élargie puis adoucie : jamais moins que le besoin sous les lettres
    func viser(_ copie: CGImage, contraste: Double, force: Float) {
        var px = [UInt8](repeating: 0, count: l * h * 4)
        px.withUnsafeMutableBytes { m in
            let c = CGContext(data: m.baseAddress, width: l, height: h, bitsPerComponent: 8, bytesPerRow: l * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
            c?.draw(copie, in: CGRect(x: 0, y: 0, width: l, height: h))
        }
        let max = Float(1.05 / (contraste * 1.03) - 0.05)
        var t = [Float](repeating: 0, count: l * h)
        for i in t.indices {
            let v = 0.2126 * lineaire(px[i * 4]) + 0.7152 * lineaire(px[i * 4 + 1]) + 0.0722 * lineaire(px[i * 4 + 2])
            lum[i] = v
            t[i] = v > max ? 1 - pow(max / v, 1 / 2.3) : 0
        }
        t = passe(t, 3) { $0.max()! }
        for _ in 0..<3 { t = passe(t, 4) { $0.reduce(0, +) / Float($0.count) } }
        but = zip(t, poids).map { $0 * $1 * force }
    }

    @discardableResult func approcher(_ f: Double) -> Float {
        var ecart: Float = 0
        for i in a.indices { let e = but[i] - a[i]; a[i] += e * Float(f); ecart = max(ecart, abs(e)) }
        return ecart
    }

    /// sur les cases les plus claires sous le texte (les 5 % du haut)
    var contrasteAtteint: Double {
        let v = dedans.map { lum[$0] * pow(1 - a[$0], 2.3) + 0.004 * a[$0] }.sorted(by: >)
        return v.isEmpty ? 21 : 1.05 / (Double(v[v.count / 20]) + 0.05)
    }

    /// teinte presque noire et chaude, comme une ombre de la pièce ; un rien de bruit évite les marches
    func image() -> CGImage? {
        let octets = a.flatMap { [12, 10, 8, UInt8(max(0, min(255, $0 * 255 + .random(in: 0..<1))))] as [UInt8] }
        return CGDataProvider(data: Data(octets) as CFData).flatMap {
            CGImage(width: l, height: h, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: l * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.last.rawValue), provider: $0, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
        }
    }

    private func lineaire(_ v: UInt8) -> Float { let x = Float(v) / 255; return x <= 0.04045 ? x / 12.92 : pow((x + 0.055) / 1.055, 2.4) }
    /// filtre séparable de rayon r : lignes, puis colonnes
    private func passe(_ t: [Float], _ r: Int, _ f: ([Float]) -> Float) -> [Float] {
        let u = t.indices.map { i in f((-r...r).map { t[i / l * l + min(l - 1, max(0, i % l + $0))] }) }
        return u.indices.map { i in f((-r...r).map { u[min(h - 1, max(0, i / l + $0)) * l + i % l] }) }
    }
}

// MARK: - Essai

struct Essai: View {
    private static let repos = CGPoint(x: 0.1, y: 0), loin = CGPoint(x: 0.62, y: 0.12)
    @State private var vue = repos // cadrage : 0 à 1 dans chaque sens
    @State private var prise: CGPoint?
    @State private var voile = true
    @State private var mesure = 5.5
    @State private var scenario: Task<Void, Never>?
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let cadre = CGSize(width: 450, height: 300), photo = CGSize(width: 855, height: 570)
        ContrasteLocal(suivi: [vue.x, vue.y], voile: voile, surMesure: { mesure = $0 }) {
            EssaiSalon().frame(width: photo.width, height: photo.height)
                .offset(x: (cadre.width - photo.width) * vue.x, y: (cadre.height - photo.height) * vue.y)
                .frame(width: cadre.width, height: cadre.height, alignment: .topLeading)
        } textes: {
            VStack(alignment: .leading, spacing: 5) {
                Text("Matin au salon").font(.system(size: 39, weight: .bold))
                Text("Grande fenêtre, côté jardin").font(.system(size: 17))
            }
            .foregroundStyle(.white)
            .padding(EdgeInsets(top: 0, leading: 29, bottom: 27, trailing: 29))
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading)
        }
        .frame(width: cadre.width, height: cadre.height)
        .overlay(alignment: .topTrailing) {
            Label { Text(mesure, format: .number.precision(.fractionLength(1))).monospacedDigit() } icon: { Image(systemName: "circle.lefthalf.filled") }
                .font(.system(size: 14, weight: .semibold)).foregroundStyle(.white)
                .padding(.horizontal, 11).padding(.vertical, 5)
                .background(Color(red: 0.08, green: 0.07, blue: 0.055).opacity(0.62), in: .capsule)
                .padding(16)
        }
        .clipShape(.rect(cornerRadius: 18))
        .contentShape(.rect(cornerRadius: 18))
        .gesture(DragGesture(minimumDistance: 0)
            .onChanged { g in
                scenario?.cancel(); voile = true
                let d = prise ?? vue
                prise = d
                vue = CGPoint(x: min(1, max(0, d.x + g.translation.width / (cadre.width - photo.width))), y: min(1, max(0, d.y + g.translation.height / (cadre.height - photo.height))))
            }
            .onEnded { _ in prise = nil })
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay(alignment: .bottomTrailing) {
            Button("Rejouer", systemImage: "arrow.counterclockwise") { scenario?.cancel(); scenario = Task { await jouer() } }
                .labelStyle(.iconOnly).buttonStyle(.plain).foregroundStyle(.secondary).padding(18)
        }
    }

    /// sans voile, puis il se pose, puis la photo va et vient et il la suit
    private func jouer() async {
        vue = Self.repos
        guard !calme else { return }
        voile = false
        let depart = Date.now
        while !Task.isCancelled {
            try? await Task.sleep(for: .seconds(1.0 / 60))
            let x = Date.now.timeIntervalSince(depart), a = 1 - abs(min(1, max(0, (x - 1.15) / 1.75)) * 2 - 1), k = a * a * (3 - 2 * a)
            guard !Task.isCancelled else { return }
            if x > 0.55 { voile = true }
            vue = CGPoint(x: Self.repos.x + (Self.loin.x - Self.repos.x) * k, y: Self.repos.y + (Self.loin.y - Self.repos.y) * k)
            if x > 2.9 { return }
        }
    }
}

/// un salon dessiné, à remplacer par votre `Image` : fenêtre claire, rideaux, plante et mur sombre
private struct EssaiSalon: View {
    var body: some View {
        Canvas { ctx, s in
            var graine: UInt64 = 7
            func alea(_ a: Double, _ b: Double) -> Double { graine = graine &* 6364136223846793005 &+ 1442695040888963407; return a + (b - a) * Double(graine >> 40) / Double(1 << 24) }
            let W = s.width, H = s.height, toile = CGRect(origin: .zero, size: s)
            ctx.fill(Path(toile), with: .linearGradient(Gradient(colors: [Color(red: 0.5, green: 0.44, blue: 0.36), Color(red: 0.36, green: 0.31, blue: 0.25)]), startPoint: CGPoint(x: W * 0.55, y: 0), endPoint: CGPoint(x: W, y: H)))
            let baie = CGRect(x: 0, y: 0, width: W * 0.52, height: H * 0.94)
            ctx.drawLayer { c in // jardin flou, en plein jour
                c.clip(to: Path(baie))
                c.fill(Path(baie), with: .linearGradient(Gradient(colors: [Color(red: 0.93, green: 0.95, blue: 0.9), Color(red: 0.6, green: 0.69, blue: 0.45)]), startPoint: .zero, endPoint: CGPoint(x: 0, y: H)))
                c.addFilter(.blur(radius: 5))
                for _ in 0..<260 {
                    let r = alea(8, 34), v = alea(0.42, 0.9)
                    c.fill(Path(ellipseIn: CGRect(x: alea(0, baie.maxX), y: alea(H * 0.1, H * 0.9), width: r, height: r * 0.8)), with: .color(Color(red: v * 0.86, green: v, blue: v * 0.68).opacity(0.6)))
                }
            }
            for x in [0.055, 0.15, 0.29, 0.4, 0.51] { ctx.fill(Path(CGRect(x: W * x, y: 0, width: x == 0.15 ? 26 : 9, height: baie.maxY)), with: .color(Color(red: 0.23, green: 0.25, blue: 0.23))) }
            for y in [0.2, 0.48, 0.76, 0.94] { ctx.fill(Path(CGRect(x: 0, y: H * y, width: baie.maxX, height: y > 0.9 ? 16 : 8)), with: .color(Color(red: 0.27, green: 0.29, blue: 0.27))) }
            func rideau(_ x0: Double, _ x1: Double, _ clair: Color, _ sombre: Color, _ opacite: Double) {
                for i in 0..<Int((x1 - x0) * W / 13) {
                    let r = CGRect(x: x0 * W + Double(i) * 13, y: 0, width: 13.5, height: H)
                    ctx.fill(Path(r), with: .linearGradient(Gradient(colors: [sombre.opacity(opacite), clair.opacity(opacite), sombre.opacity(opacite)]), startPoint: r.origin, endPoint: CGPoint(x: r.maxX, y: 0)))
                }
            }
            rideau(0, 0.11, Color(red: 0.98, green: 0.96, blue: 0.92), Color(red: 0.84, green: 0.81, blue: 0.75), 0.8)
            rideau(0.42, 0.51, Color(red: 0.97, green: 0.95, blue: 0.91), Color(red: 0.8, green: 0.77, blue: 0.71), 0.92)
            rideau(0.51, 0.6, Color(red: 0.72, green: 0.61, blue: 0.46), Color(red: 0.47, green: 0.38, blue: 0.27), 1)
            func plante(_ x: Double, _ y: Double, _ e: Double, _ n: Int) {
                let pied = CGPoint(x: x * W, y: y * H)
                for _ in 0..<n {
                    let a = alea(-1.25, 1.25), d = alea(0.25, 1) * e, bout = CGPoint(x: pied.x + sin(a) * d, y: pied.y - cos(a) * d * 1.3), v = alea(0.1, 0.28)
                    ctx.stroke(Path { $0.move(to: pied); $0.addQuadCurve(to: bout, control: CGPoint(x: pied.x + sin(a) * d * 0.2, y: pied.y - d * 0.8)) }, with: .color(Color(red: 0.2, green: 0.19, blue: 0.12)), lineWidth: 1.2)
                    var f = ctx
                    f.translateBy(x: bout.x, y: bout.y)
                    f.rotate(by: .radians(a + alea(-0.7, 0.7)))
                    f.fill(Path { $0.move(to: CGPoint(x: 0, y: e * 0.1)); $0.addQuadCurve(to: CGPoint(x: 0, y: -e * 0.14), control: CGPoint(x: e * 0.08, y: 0)); $0.addQuadCurve(to: CGPoint(x: 0, y: e * 0.1), control: CGPoint(x: -e * 0.08, y: 0)) }, with: .color(Color(red: v * 0.9, green: v * 1.25, blue: v * 0.6)))
                }
            }
            plante(0.77, 0.86, 235, 130)
            plante(0.36, 0.72, 62, 46)
            ctx.fill(Path(roundedRect: CGRect(x: W * 0.335, y: H * 0.7, width: 44, height: 50), cornerRadius: 6), with: .color(Color(red: 0.66, green: 0.6, blue: 0.5)))
            ctx.fill(Path(ellipseIn: CGRect(x: W * 0.88, y: H * 0.62, width: 190, height: 300)), with: .color(Color(red: 0.74, green: 0.71, blue: 0.65)))
        }
    }
}

#Preview { Essai() }
