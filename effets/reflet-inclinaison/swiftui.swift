import SwiftUI

/// Reflet satiné (sHADEX)
/// La carte penche à peine vers le curseur et un reflet mat glisse à l'opposé, comme sur une surface satinée.
struct RefletSatine<Forme: Shape>: ViewModifier {
    var forme: Forme
    var angle: Double = 4 // sx:angle
    var force: Double = 0.14 // sx:force
    var taille: Double = 0.7 // sx:taille/100
    var duree: Double = 0.5 // sx:duree

    @State private var vise = CGPoint.zero // de -0,5 à 0,5 depuis le centre
    @State private var survol = false
    @State private var cadre = CGSize(width: 1, height: 1)
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        content
            .overlay { reflet }
            .modifier(InclinaisonSatinee(rx: -vise.y * angle, ry: vise.x * angle))
            .contentShape(Rectangle())
            .onGeometryChange(for: CGSize.self) { $0.size } action: { cadre = $0 }
            .onContinuousHover { phase in
                guard !calme else { return }
                withAnimation(.timingCurve(0.2, 0.8, 0.2, 1, duration: duree)) {
                    if case .active(let p) = phase {
                        vise = CGPoint(x: min(max(p.x / cadre.width - 0.5, -0.5), 0.5), y: min(max(p.y / cadre.height - 0.5, -0.5), 0.5))
                        survol = true
                    } else {
                        vise = .zero
                        survol = false
                    }
                }
            }
    }

    /// Une nappe deux fois plus grande que la carte, rognée à sa forme ; au repos, elle attend un peu plus haut.
    private var reflet: some View {
        EllipticalGradient(stops: [
            .init(color: .white.opacity(force), location: 0),
            .init(color: .white.opacity(force * 0.4), location: taille * 0.55),
            .init(color: .white.opacity(0), location: taille),
        ], center: .center, startRadiusFraction: 0, endRadiusFraction: 0.5)
        .frame(width: cadre.width * 2, height: cadre.height * 2)
        .offset(x: -vise.x * 0.72 * cadre.width, y: (survol ? -vise.y * 0.72 : -0.28) * cadre.height)
        .animation(.timingCurve(0.25, 0.1, 0.25, 1, duration: duree)) { $0.opacity(survol ? 1 : 0) }
        .frame(width: cadre.width, height: cadre.height)
        .clipShape(forme)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// Rotation avec une perspective de 900 points.
private struct InclinaisonSatinee: GeometryEffect {
    var rx: Double, ry: Double

    var animatableData: AnimatablePair<Double, Double> {
        get { AnimatablePair(rx, ry) }
        set { (rx, ry) = (newValue.first, newValue.second) }
    }

    func effectValue(size: CGSize) -> ProjectionTransform {
        var m = CATransform3DIdentity
        m.m34 = -1 / 900
        m = CATransform3DRotate(m, rx * .pi / 180, 1, 0, 0)
        m = CATransform3DRotate(m, ry * .pi / 180, 0, 1, 0)
        let centre = CGAffineTransform(translationX: size.width / 2, y: size.height / 2)
        return ProjectionTransform(centre.inverted()).concatenating(ProjectionTransform(m)).concatenating(ProjectionTransform(centre))
    }
}

extension View {
    /// Sur la carte terminée, avec sa forme pour rogner le reflet.
    func refletSatine(in forme: some Shape = RoundedRectangle(cornerRadius: 16)) -> some View {
        modifier(RefletSatine(forme: forme))
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Image(systemName: "seal.fill").font(.system(size: 34)).foregroundStyle(.white.opacity(0.85))
            Spacer()
            Text("Licence Studio").font(.title2.weight(.semibold))
            Text("Valable sur 3 postes").font(.callout).opacity(0.75)
        }
        .foregroundStyle(.white)
        .padding(28)
        .frame(width: 370, height: 231, alignment: .leading)
        .background(LinearGradient(colors: [Color(hue: 0.07, saturation: 0.45, brightness: 0.52), Color(hue: 0.04, saturation: 0.5, brightness: 0.24)], startPoint: .topLeading, endPoint: .bottomTrailing), in: .rect(cornerRadius: 20))
        .refletSatine(in: .rect(cornerRadius: 20))
        .compositingGroup()
        .shadow(color: .black.opacity(theme == .dark ? 0.4 : 0.22), radius: 14, y: 12)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

#Preview { Essai() }
