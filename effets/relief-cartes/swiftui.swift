import SwiftUI

/// Cartes en relief (sHADEX)
/// La carte survolée penche vers le curseur, son image glisse dessous, puis elle revient en ressort.
struct CarteRelief: ViewModifier {
    var angle: Double = 7 // sx:angle
    var perspective: Double = 900 // sx:perspective
    var retour: Double = 0.7 // sx:retour
    var parallaxe: Double = 10 // sx:parallaxe
    var ombre: Double = 0.28 // sx:ombre

    @State private var vise = CGPoint.zero // de -0,5 à 0,5 depuis le centre
    @State private var survol = false
    @State private var taille = CGSize(width: 1, height: 1)
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        content
            .environment(\.glissementRelief, GlissementRelief(x: -vise.x * parallaxe, y: -vise.y * parallaxe * 0.8, zoom: calme ? 1 : 1 + parallaxe * 0.006))
            .compositingGroup()
            .animation(nil) { $0.shadow(color: .black.opacity(survol ? ombre : 0), radius: 15, y: 14) }
            .modifier(InclinaisonRelief(rx: -vise.y * angle, ry: vise.x * angle, perspective: perspective))
            .contentShape(Rectangle())
            .onGeometryChange(for: CGSize.self) { $0.size } action: { taille = $0 }
            .onContinuousHover { phase in
                guard !calme else { return }
                if case .active(let p) = phase {
                    survol = true
                    withAnimation(.linear(duration: 0.12)) { vise = CGPoint(x: p.x / taille.width - 0.5, y: p.y / taille.height - 0.5) }
                } else {
                    survol = false
                    withAnimation(.timingCurve(0.2, 1.35, 0.35, 1, duration: retour)) { vise = .zero }
                }
            }
    }
}

/// Rotation avec une perspective en points, comme perspective() rotateX() rotateY() en CSS.
private struct InclinaisonRelief: GeometryEffect {
    var rx: Double, ry: Double, perspective: Double

    var animatableData: AnimatablePair<Double, Double> {
        get { AnimatablePair(rx, ry) }
        set { (rx, ry) = (newValue.first, newValue.second) }
    }

    func effectValue(size: CGSize) -> ProjectionTransform {
        var m = CATransform3DIdentity
        m.m34 = -1 / perspective
        m = CATransform3DRotate(m, rx * .pi / 180, 1, 0, 0)
        m = CATransform3DRotate(m, ry * .pi / 180, 0, 1, 0)
        let centre = CGAffineTransform(translationX: size.width / 2, y: size.height / 2)
        return ProjectionTransform(centre.inverted()).concatenating(ProjectionTransform(m)).concatenating(ProjectionTransform(centre))
    }
}

private struct GlissementRelief {
    var x = 0.0, y = 0.0, zoom = 1.0
}

private struct ImageRelief: ViewModifier {
    @Environment(\.glissementRelief) private var glissement

    func body(content: Content) -> some View {
        content.scaleEffect(glissement.zoom).offset(x: glissement.x, y: glissement.y)
    }
}

extension EnvironmentValues {
    @Entry fileprivate var glissementRelief = GlissementRelief()
}

extension View {
    /// Sur la carte entière, fond compris.
    func carteRelief() -> some View { modifier(CarteRelief()) }

    /// Facultatif, sur l'image de la carte : elle glisse à l'opposé du curseur. Rogner ensuite avec .clipped().
    func imageRelief() -> some View { modifier(ImageRelief()) }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: 11) {
            EssaiPaysage()
                .imageRelief()
                .aspectRatio(8 / 3, contentMode: .fit)
                .clipped()
            ForEach([0.7, 0.45, 0.7], id: \.self) { l in
                Capsule().fill(.primary.opacity(0.16)).frame(width: 380 * l, height: 9)
            }
            .padding(.leading, 12)
        }
        .padding(.bottom, 14)
        .frame(width: 380)
        .background(theme == .dark ? Color(white: 0.14) : Color(red: 0.97, green: 0.945, blue: 0.89))
        .clipShape(.rect(cornerRadius: 12))
        .overlay { RoundedRectangle(cornerRadius: 12).stroke(.primary.opacity(0.08)) }
        .carteRelief()
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

/// Un paysage dessiné, à la place de vos images.
private struct EssaiPaysage: View {
    var body: some View {
        Canvas { c, t in
            let ciel = Gradient(colors: [Color(hue: 0.07, saturation: 0.3, brightness: 0.5), Color(hue: 0.07, saturation: 0.5, brightness: 0.88)])
            c.fill(Path(CGRect(origin: .zero, size: t)), with: .linearGradient(ciel, startPoint: .zero, endPoint: CGPoint(x: 0, y: t.height * 0.7)))
            for (k, crete) in [[0.62, 0.36, 0.55, 0.26, 0.5, 0.4, 0.6], [0.82, 0.66, 0.76, 0.6, 0.74, 0.62, 0.78]].enumerated() {
                var p = Path()
                p.move(to: CGPoint(x: 0, y: t.height))
                for (i, y) in crete.enumerated() { p.addLine(to: CGPoint(x: t.width * Double(i) / 6, y: t.height * y)) }
                p.addLine(to: CGPoint(x: t.width, y: t.height))
                c.fill(p, with: .color(Color(hue: 0.07, saturation: 0.3, brightness: k == 0 ? 0.36 : 0.2)))
            }
        }
    }
}

#Preview { Essai() }
