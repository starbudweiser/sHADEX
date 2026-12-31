import SwiftUI

/// Profondeur de champ (sHADEX)
/// La mise au point suit le curseur entre plusieurs plans ; le flou et l'assombrissement croissent avec la distance.
struct PlanDeChamp: ViewModifier {
    var plan: Double // profondeur, de 0 (premier net à gauche) à 1 (à droite)
    var flou: Double = 4 // sx:flou
    var voile: Double = 0.24 // sx:voile
    var parallaxe: Double = 8 // sx:parallaxe
    var duree: Double = 0.35 // sx:duree

    @Environment(\.planNet) private var vise
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        let distance = abs(plan - vise.plan)
        let glisse = (plan - 0.5) * parallaxe * 2
        content
            .compositingGroup()
            .animation(calme ? nil : .easeOut(duration: duree)) {
                $0.blur(radius: distance * flou).colorMultiply(Color(white: 1 - distance * voile))
            }
            .animation(calme ? nil : .timingCurve(0.2, 0.8, 0.2, 1, duration: duree)) {
                $0.offset(x: -vise.position.x * glisse, y: -vise.position.y * glisse)
            }
    }
}

/// Lit le curseur sur l'ensemble des plans ; hors de la zone, la mise au point revient au milieu.
struct ZoneDeChamp: ViewModifier {
    @State private var vise = PlanNet()
    @State private var taille = CGSize(width: 1, height: 1)
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        content
            .environment(\.planNet, vise)
            .contentShape(Rectangle())
            .onGeometryChange(for: CGSize.self) { $0.size } action: { taille = $0 }
            .onContinuousHover { phase in
                guard !calme, case .active(let p) = phase else { return vise = PlanNet() }
                let x = min(max(p.x / taille.width, 0), 1), y = min(max(p.y / taille.height, 0), 1)
                vise = PlanNet(plan: min(max((x - 0.2) / 0.6, 0), 1), position: CGPoint(x: x - 0.5, y: y - 0.5))
            }
    }
}

private struct PlanNet: Equatable {
    var plan = 0.5
    var position = CGPoint.zero // depuis le centre de la zone
}

extension EnvironmentValues {
    @Entry fileprivate var planNet = PlanNet()
}

extension View {
    /// Sur le conteneur des plans.
    func zoneDeChamp() -> some View { modifier(ZoneDeChamp()) }

    /// Sur chaque plan, ombre comprise : 0 est net quand le curseur est à gauche, 1 quand il est à droite.
    func planDeChamp(_ plan: Double) -> some View { modifier(PlanDeChamp(plan: plan)) }
}

// MARK: - Essai

struct Essai: View {
    var body: some View {
        ZStack(alignment: .topLeading) {
            vignette(teinte: 0.05, largeur: 104, hauteur: 76).planDeChamp(0)
            vignette(teinte: 0.24, largeur: 128, hauteur: 92).planDeChamp(0.5).offset(x: 48, y: 30)
            vignette(teinte: 0.11, largeur: 116, hauteur: 90).planDeChamp(1).offset(x: 108, y: 60)
        }
        .frame(width: 224, height: 150, alignment: .topLeading)
        .zoneDeChamp()
        .scaleEffect(2.1)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private func vignette(teinte: Double, largeur: Double, hauteur: Double) -> some View {
        EssaiPaysage(teinte: teinte)
            .frame(width: largeur, height: hauteur)
            .clipShape(.rect(cornerRadius: 12))
            .overlay { RoundedRectangle(cornerRadius: 12).stroke(.primary.opacity(0.12)) }
            .shadow(color: .black.opacity(0.34), radius: 15, y: 14)
    }
}

/// Un paysage dessiné, à la place de vos images.
private struct EssaiPaysage: View {
    var teinte: Double

    var body: some View {
        Canvas { c, t in
            let ciel = Gradient(colors: [Color(hue: teinte, saturation: 0.25, brightness: 0.5), Color(hue: teinte, saturation: 0.36, brightness: 0.82)])
            c.fill(Path(CGRect(origin: .zero, size: t)), with: .linearGradient(ciel, startPoint: .zero, endPoint: CGPoint(x: 0, y: t.height * 0.7)))
            for (k, crete) in [[0.62, 0.36, 0.55, 0.26, 0.5, 0.4, 0.6], [0.82, 0.66, 0.76, 0.6, 0.74, 0.62, 0.78]].enumerated() {
                var p = Path()
                p.move(to: CGPoint(x: 0, y: t.height))
                for (i, y) in crete.enumerated() { p.addLine(to: CGPoint(x: t.width * Double(i) / 6, y: t.height * y)) }
                p.addLine(to: CGPoint(x: t.width, y: t.height))
                c.fill(p, with: .color(Color(hue: teinte, saturation: 0.3, brightness: k == 0 ? 0.36 : 0.2)))
            }
        }
    }
}

#Preview { Essai() }
