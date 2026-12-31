import SwiftUI

/// Brouillon au crayon (sHADEX)
/// Ce qui n'est pas encore validé est dessiné au crayon ; un front passe de gauche à droite et le met au propre.
// Marquer les éléments à dessiner avec `.traitCrayon(_:rayon:)` ; l'élément réel n'est jamais modifié, seulement masqué.
// À joindre au projet : swiftui.metal pour la photo.
struct Brouillon<Contenu: View>: View {
    var avancement: Double // 0 au crayon, 1 au propre
    @ViewBuilder var contenu: Contenu
    var duree: Double = 1.3 // sx:duree
    var tremble: Double = 1 // sx:tremble
    var hachures: Double = 0.6 // sx:hachures

    @State private var p: Double?
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        contenu
            .modifier(MasquePropre(p: p ?? avancement))
            .overlayPreferenceValue(ElementsCrayon.self) { elements in
                GeometryReader { g in
                    let formes = elements.enumerated().map { i, e in FormeCrayon(role: e.role, cadre: g[e.ancre], rayon: e.rayon, graine: Double(i) * 57.3 + 4) }
                    FeuilleCrayon(p: p ?? avancement, tremble: tremble, hachures: hachures, formes: formes, photos: elements.map(\.photo))
                }
                .allowsHitTesting(false).accessibilityHidden(true)
            }
            .onChange(of: avancement) { avant, apres in
                let d = apres > avant ? duree * max(0.5, apres - avant) : duree * 0.6
                if p == nil { p = avant }
                withAnimation(calme ? nil : .timingCurve(0.455, 0.03, 0.515, 0.955, duration: d)) { p = apres }
            }
    }
}

enum RoleCrayon { case cadre, aplat, action, photo } // contour, hachures, bouton, image

extension View {
    func traitCrayon(_ role: RoleCrayon, rayon: CGFloat = 0) -> some View {
        transformAnchorPreference(key: ElementsCrayon.self, value: .bounds) { $0.append(ElementCrayon(role: role, rayon: rayon, ancre: $1, photo: role == .photo ? AnyView(self) : nil)) }
    }
}

private struct ElementCrayon { var role: RoleCrayon, rayon: CGFloat, ancre: Anchor<CGRect>, photo: AnyView? }
private struct ElementsCrayon: PreferenceKey {
    static var defaultValue: [ElementCrayon] { [] }
    static func reduce(value: inout [ElementCrayon], nextValue: () -> [ElementCrayon]) { value += nextValue() }
}

/// le front est légèrement penché, comme le passage d'une main
private struct FrontCrayon {
    static let D = CGPoint(x: 0.9816, y: 0.1908), fondu: CGFloat = 26, bord: CGFloat = 16
    let s: CGFloat, taille: CGSize
    init(_ p: Double, _ t: CGSize) {
        let S = t.width / 2 * Self.D.x + t.height / 2 * Self.D.y + Self.bord + Self.fondu
        s = -S + 2 * S * p; taille = t
    }
    func distance(_ x: CGFloat, _ y: CGFloat) -> CGFloat { (x - taille.width / 2) * Self.D.x + (y - taille.height / 2) * Self.D.y - s }
    /// noir derrière le front, transparent devant ; `marge` : ce qui dépasse de la carte
    func degrade(marge: CGFloat = 0) -> LinearGradient {
        let (w, h) = (taille.width + marge * 2, taille.height + marge * 2)
        let point = { (d: CGFloat) in UnitPoint(x: 0.5 + Self.D.x * d / w, y: 0.5 + Self.D.y * d / h) }
        return LinearGradient(colors: [.black, .clear], startPoint: point(s - Self.fondu / 2), endPoint: point(s + Self.fondu / 2))
    }
}

private struct MasquePropre: ViewModifier, Animatable {
    var p: Double
    nonisolated var animatableData: Double { get { p } set { p = newValue } }
    func body(content: Content) -> some View {
        content.mask { if p >= 1 { Rectangle().padding(-40) } else { GeometryReader { g in FrontCrayon(p, g.size).degrade() } } }
    }
}

private struct FormeCrayon {
    var role: RoleCrayon, cadre: CGRect, rayon: CGFloat, graine: Double

    /// points réguliers du contour et leur normale ; `dans` : une photo à fleur de la carte n'a de trait que là où elle quitte le bord
    func contour(dans carte: CGRect?) -> (points: [(CGPoint, CGVector)], ouvert: Bool) {
        var pts: [(CGPoint, CGVector)] = []
        let c = cadre, R = min(rayon, c.width / 2, c.height / 2), pas: CGFloat = 4
        func droite(_ a: CGPoint, _ b: CGPoint, _ n: CGVector) {
            let k = max(1, Int((hypot(b.x - a.x, b.y - a.y) / pas).rounded()))
            for i in 0..<k { let t = CGFloat(i) / CGFloat(k); pts.append((CGPoint(x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t), n)) }
        }
        func arc(_ x: CGFloat, _ y: CGFloat, _ a0: CGFloat) {
            let k = max(1, Int((R * .pi / 2 / pas).rounded()))
            for i in 0..<k { let a = a0 + .pi / 2 * CGFloat(i) / CGFloat(k); pts.append((CGPoint(x: x + R * cos(a), y: y + R * sin(a)), CGVector(dx: cos(a), dy: sin(a)))) }
        }
        droite(CGPoint(x: c.minX + R, y: c.minY), CGPoint(x: c.maxX - R, y: c.minY), CGVector(dx: 0, dy: -1)); arc(c.maxX - R, c.minY + R, -.pi / 2)
        droite(CGPoint(x: c.maxX, y: c.minY + R), CGPoint(x: c.maxX, y: c.maxY - R), CGVector(dx: 1, dy: 0)); arc(c.maxX - R, c.maxY - R, 0)
        droite(CGPoint(x: c.maxX - R, y: c.maxY), CGPoint(x: c.minX + R, y: c.maxY), CGVector(dx: 0, dy: 1)); arc(c.minX + R, c.maxY - R, .pi / 2)
        droite(CGPoint(x: c.minX, y: c.maxY - R), CGPoint(x: c.minX, y: c.minY + R), CGVector(dx: -1, dy: 0)); arc(c.minX + R, c.minY + R, .pi)
        guard role == .photo, let carte else { return (pts, false) }
        let libres = pts.filter { carte.insetBy(dx: 3, dy: 3).contains($0.0) }
        return (libres, libres.count < pts.count)
    }
}

private struct FeuilleCrayon: View, Animatable {
    var p: Double, tremble: Double, hachures: Double, formes: [FormeCrayon], photos: [AnyView?]
    @Environment(\.colorScheme) private var theme
    @Environment(\.displayScale) private var echelle
    nonisolated var animatableData: Double { get { p } set { p = newValue } }

    var body: some View {
        let nuit = theme == .dark, marge = FrontCrayon.bord
        let mine = nuit ? Color(red: 0.812, green: 0.78, blue: 0.714) : Color(red: 0.267, green: 0.235, blue: 0.173)
        let ambre = nuit ? Color(red: 0.914, green: 0.671, blue: 0.173) : Color(red: 0.659, green: 0.373, blue: 0.024)
        let carte = formes.first { $0.role == .cadre }, coin: CGFloat = carte.map(\.rayon) ?? 0
        GeometryReader { g in
            if p < 1 {
                let front = FrontCrayon(p, g.size)
                ZStack(alignment: .topLeading) {
                    ZStack(alignment: .topLeading) {
                        ForEach(formes.indices, id: \.self) { i in
                            if let photo = photos[i] {
                                photo.frame(width: formes[i].cadre.width, height: formes[i].cadre.height).drawingGroup()
                                    .layerEffect(ShaderLibrary.shadexCroquis(.boundingRect, .color(mine), .float(nuit ? 1 : 0)), maxSampleOffset: CGSize(width: 16, height: 16)).clipped()
                                    .offset(x: formes[i].cadre.minX, y: formes[i].cadre.minY).opacity(0.95)
                            }
                        }
                    }
                    .frame(width: g.size.width, height: g.size.height, alignment: .topLeading)
                    .clipShape(.rect(cornerRadius: coin))
                    Canvas { ctx, _ in
                        ctx.translateBy(x: marge, y: marge)
                        for f in formes { tracer(f, dans: carte?.cadre, front, f.role == .action ? ambre : mine, &ctx) }
                    }
                    .padding(-marge)
                    // le grain du papier mange le trait par petits manques, puis le front efface
                    Rectangle().fill(ImagePaint(image: Image(decorative: Self.grain, scale: echelle))).padding(-marge).blendMode(.destinationOut)
                    front.degrade(marge: marge).padding(-marge).blendMode(.destinationOut)
                }
                .compositingGroup()
            }
        }
    }

    private func tracer(_ f: FormeCrayon, dans carte: CGRect?, _ front: FrontCrayon, _ ton: Color, _ ctx: inout GraphicsContext) {
        let c = f.cadre, petit = c.height < 20
        if f.role == .aplat || f.role == .action, hachures > 0 {
            ctx.drawLayer { g in
                g.clip(to: Path(roundedRect: c.insetBy(dx: 0.5, dy: 0.5), cornerRadius: f.rayon))
                g.opacity = f.role == .action ? 0.8 : 0.6
                let pas = (f.role == .action ? 5 : 4.2) / (0.35 + hachures)
                for k in 0..<Int((c.width + c.height) / pas) + 1 {
                    let x = c.minX + Double(k) * pas + bruit(Double(k) * 3.1 + f.graine) * 2.2, d = bruit(Double(k) * 1.7 + f.graine) * 3
                    g.stroke(Path { $0.move(to: CGPoint(x: x, y: c.minY - 1)); $0.addQuadCurve(to: CGPoint(x: x - c.height * 0.95 + d, y: c.maxY + 1), control: CGPoint(x: x - c.height * 0.5 + d, y: c.midY)) }, with: .color(ton), lineWidth: 1.05)
                }
            }
        }
        // le tremblement s'amortit à l'approche du front : le trait rejoint le bord exact
        let ampl = tremble * (petit ? 0.75 : 1.7), (pts, ouvert) = f.contour(dans: carte), n = pts.count
        guard n > 1 else { return }
        for passe in 0..<2 { // le deuxième passage ne referme pas tout à fait
            let gr = f.graine + Double(passe) * 91.7
            let ligne = Path { t in
                for i in 0..<(ouvert ? n : n + (passe == 1 ? -2 : 3)) {
                    let (q, normale) = pts[i % n], w = lisser(front.distance(q.x, q.y) / 110)
                    let v = (bruit(Double(i) * 0.075 + gr) * 2.6 + bruit(Double(i) * 0.31 + gr) * 0.8) * ampl * w + (passe == 1 ? 1.1 * w * tremble * (petit ? 0.4 : 1) : 0)
                    let ici = CGPoint(x: q.x + normale.dx * v, y: q.y + normale.dy * v)
                    if i == 0 { t.move(to: ici) } else { t.addLine(to: ici) }
                }
            }
            ctx.stroke(ligne, with: .color(ton.opacity(passe == 1 ? 0.5 : 0.85)), style: StrokeStyle(lineWidth: (f.role == .cadre ? 1.5 : petit ? 1 : 1.25) * (passe == 1 ? 0.8 : 1), lineCap: .round, lineJoin: .round))
        }
        guard f.role == .cadre else { return }
        for (x, y, a, b) in [(c.minX, c.minY, -1.0, -1.0), (c.maxX, c.minY, 1, -1), (c.maxX, c.maxY, 1, 1), (c.minX, c.maxY, -1, 1)] { // traits de construction qui dépassent aux angles
            let w = lisser(front.distance(x, y) / 90) * min(1, tremble), j = bruit(x + y * 1.3) * 2
            guard w > 0.05 else { continue }
            ctx.stroke(Path {
                $0.move(to: CGPoint(x: x - a * 30 * w, y: y + j * 0.4)); $0.addLine(to: CGPoint(x: x + a * 11 * w, y: y + j * 0.4 + a * 0.6))
                $0.move(to: CGPoint(x: x + j * 0.4, y: y - b * 30 * w)); $0.addLine(to: CGPoint(x: x + j * 0.4 - 0.5, y: y + b * 11 * w))
            }, with: .color(ton.opacity(0.45)), lineWidth: 0.9)
        }
    }

    /// bruit doux à une dimension, reproductible
    private static func alea(_ i: Double) -> Double { let s = sin(i * 127.1 + 311.7) * 43758.5453; return s - s.rounded(.down) }
    private func bruit(_ x: Double) -> Double { let i = x.rounded(.down); return Self.alea(i) + (Self.alea(i + 1) - Self.alea(i)) * lisser(x - i) - 0.5 }
    private func lisser(_ x: Double) -> Double { let a = min(1, max(0, x)); return a * a * (3 - 2 * a) }

    private static let grain: CGImage = {
        let octets = (0..<160 * 160).flatMap { [0, 0, 0, UInt8(pow(alea(Double($0) * 1.37), 2.2) * 205)] as [UInt8] }
        return CGImage(width: 160, height: 160, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: 640, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue), provider: CGDataProvider(data: Data(octets) as CFData)!, decode: nil, shouldInterpolate: false, intent: .defaultIntent)!
    }()
}

// MARK: - Essai

struct Essai: View {
    @State private var avancement = 0.5
    @State private var essai = 0
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let sombre = theme == .dark, forme = RoundedRectangle(cornerRadius: 20)
        Brouillon(avancement: avancement) {
            VStack(spacing: 0) {
                EssaiNatureMorte().frame(height: 190).traitCrayon(.photo)
                HStack(spacing: 12) {
                    VStack(alignment: .leading, spacing: 13) {
                        Capsule().fill(sombre ? Color(red: 0.953, green: 0.918, blue: 0.847) : Color(red: 0.11, green: 0.094, blue: 0.055)).frame(width: 180, height: 14).traitCrayon(.aplat, rayon: 7)
                        Capsule().fill(sombre ? Color(red: 0.635, green: 0.612, blue: 0.565) : Color(red: 0.36, green: 0.325, blue: 0.24)).frame(width: 124, height: 11).traitCrayon(.aplat, rayon: 5.5)
                    }
                    Spacer()
                    Button { avancement = avancement >= 1 ? 0 : 1 } label: {
                        Image(systemName: "checkmark").font(.system(size: 19, weight: .semibold)).foregroundStyle(.black.opacity(0.85))
                            .frame(width: 94, height: 48).background(Color(red: 0.984, green: 0.749, blue: 0.141), in: .rect(cornerRadius: 13))
                    }
                    .buttonStyle(.plain).accessibilityLabel(avancement >= 1 ? "Revenir au brouillon" : "Valider")
                    .traitCrayon(.action, rayon: 13)
                }
                .padding(.horizontal, 25).padding(.vertical, 23)
            }
            .background(sombre ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89))
            .clipShape(forme)
            .overlay { forme.strokeBorder(.primary.opacity(0.14)).allowsHitTesting(false) }
            .traitCrayon(.cadre, rayon: 20)
        }
        .id(essai)
        .frame(width: 392)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay(alignment: .bottomTrailing) {
            Button("Rejouer", systemImage: "arrow.counterclockwise") {
                avancement = 0; essai += 1 // laisse voir le brouillon entier avant de le mettre au propre
                Task { try? await Task.sleep(for: .seconds(0.38)); avancement = 1 }
            }
            .labelStyle(.iconOnly).buttonStyle(.plain).foregroundStyle(.secondary).padding(18)
        }
    }
}

/// une nature morte dessinée, à remplacer par votre `Image`
private struct EssaiNatureMorte: View {
    var body: some View {
        Canvas { ctx, s in
            let table = s.height * 0.76
            ctx.fill(Path(CGRect(x: 0, y: 0, width: s.width, height: table)), with: .linearGradient(Gradient(colors: [Color(red: 0.4, green: 0.375, blue: 0.33), Color(red: 0.66, green: 0.63, blue: 0.57)]), startPoint: CGPoint(x: 0, y: 0), endPoint: CGPoint(x: s.width * 0.8, y: table)))
            ctx.fill(Path(CGRect(x: 0, y: table, width: s.width, height: s.height - table)), with: .linearGradient(Gradient(colors: [Color(red: 0.58, green: 0.42, blue: 0.29), Color(red: 0.3, green: 0.21, blue: 0.14)]), startPoint: CGPoint(x: 0, y: table), endPoint: CGPoint(x: s.width, y: s.height)))
            func ombre(_ x: Double, _ y: Double, _ l: Double, _ h: Double) { ctx.drawLayer { $0.addFilter(.blur(radius: 5)); $0.fill(Path(ellipseIn: CGRect(x: x, y: y, width: l, height: h)), with: .color(.black.opacity(0.45))) } }
            func boule(_ x: Double, _ y: Double, _ r: Double, _ c: Color) {
                ctx.fill(Path(ellipseIn: CGRect(x: x - r, y: y - r * 0.92, width: r * 2, height: r * 1.84)), with: .radialGradient(Gradient(colors: [c.mix(with: .white, by: 0.5), c, c.mix(with: .black, by: 0.75)]), center: CGPoint(x: x - r * 0.4, y: y - r * 0.45), startRadius: 0, endRadius: r * 1.7))
            }
            ombre(80, table + 2, 130, 18)
            let v = s.width * 0.3, bas = table + 12
            let vase = Path { p in
                p.move(to: CGPoint(x: v - 36, y: 52))
                p.addCurve(to: CGPoint(x: v - 21, y: 72), control1: CGPoint(x: v - 28, y: 57), control2: CGPoint(x: v - 21, y: 62))
                p.addCurve(to: CGPoint(x: v - 25, y: bas), control1: CGPoint(x: v - 66, y: 88), control2: CGPoint(x: v - 58, y: 142))
                p.addQuadCurve(to: CGPoint(x: v + 25, y: bas), control: CGPoint(x: v, y: bas + 5))
                p.addCurve(to: CGPoint(x: v + 21, y: 72), control1: CGPoint(x: v + 58, y: 142), control2: CGPoint(x: v + 66, y: 88))
                p.addCurve(to: CGPoint(x: v + 36, y: 52), control1: CGPoint(x: v + 21, y: 62), control2: CGPoint(x: v + 28, y: 57))
                p.closeSubpath()
            }
            ctx.fill(vase, with: .linearGradient(Gradient(colors: [Color(red: 0.86, green: 0.83, blue: 0.74), Color(red: 0.62, green: 0.59, blue: 0.5), Color(red: 0.2, green: 0.18, blue: 0.14)]), startPoint: CGPoint(x: v - 48, y: 70), endPoint: CGPoint(x: v + 52, y: 110)))
            ctx.fill(Path(ellipseIn: CGRect(x: v - 36, y: 47, width: 72, height: 11)), with: .color(Color(red: 0.22, green: 0.2, blue: 0.16)))
            ombre(196, table + 14, 160, 16)
            ctx.fill(Path(ellipseIn: CGRect(x: 192, y: table - 3, width: 158, height: 24)), with: .linearGradient(Gradient(colors: [Color(red: 0.62, green: 0.6, blue: 0.55), Color(red: 0.2, green: 0.18, blue: 0.16)]), startPoint: CGPoint(x: 200, y: table), endPoint: CGPoint(x: 340, y: table + 20)))
            for (x, r, c) in [(222.0, 19.0, Color(red: 0.5, green: 0.54, blue: 0.16)), (316, 17, Color(red: 0.36, green: 0.46, blue: 0.15)), (249, 18, Color(red: 0.55, green: 0.6, blue: 0.22)), (285, 25, Color(red: 0.76, green: 0.2, blue: 0.13))] { boule(x, table - r * 0.55 + 5, r, c) }
            ctx.stroke(Path { $0.move(to: CGPoint(x: 246, y: table - 20)); $0.addQuadCurve(to: CGPoint(x: 292, y: table - 32), control: CGPoint(x: 264, y: table - 50)); $0.move(to: CGPoint(x: 262, y: table - 37)); $0.addLine(to: CGPoint(x: 256, y: table - 50)) }, with: .color(Color(red: 0.3, green: 0.27, blue: 0.14)), style: StrokeStyle(lineWidth: 2.4, lineCap: .round))
        }
    }
}

#Preview { Essai() }
