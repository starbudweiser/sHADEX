import SwiftUI

/// Couches en profondeur (sHADEX)
/// Les couches d'une carte se séparent en profondeur sous le curseur ; au repos, elle garde un léger biais.
struct CouchesParallaxe<Couches: View>: View {
    var ecart: Double = 30 // sx:ecart
    var angle: Double = 14 // sx:angle
    var perspective: Double = 850 // sx:perspective
    var duree: Double = 0.5 // sx:duree/1000
    /// Une vue par couche, de la plus lointaine à la plus proche ; chacune reçoit toute la surface de la carte.
    @ViewBuilder var couches: Couches

    @State private var vise: CGPoint? // de -1 à 1 depuis le centre ; nil : au repos
    @State private var taille = CGSize(width: 1, height: 1)
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        Group(subviews: couches) { vues in
            ZStack {
                ForEach(Array(vues.enumerated()), id: \.element.id) { rang, vue in
                    vue
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .modifier(CoucheEnRelief(rx: inclinaison.x, ry: inclinaison.y, z: profondeur(rang), perspective: perspective))
                }
            }
        }
        // la zone sensible, elle, reste à plat
        .contentShape(Rectangle())
        .onGeometryChange(for: CGSize.self) { $0.size } action: { taille = $0 }
        .onContinuousHover { phase in
            guard !calme else { return }
            withAnimation(.timingCurve(0.22, 0.9, 0.28, 1, duration: duree)) {
                if case .active(let p) = phase {
                    vise = CGPoint(x: min(max(p.x / taille.width * 2 - 1, -1), 1), y: min(max(p.y / taille.height * 2 - 1, -1), 1))
                } else {
                    vise = nil
                }
            }
        }
    }

    private var inclinaison: CGPoint {
        if calme { return .zero }
        return vise.map { CGPoint(x: -$0.y * angle, y: $0.x * angle) } ?? CGPoint(x: angle * 0.5, y: -angle * 0.9)
    }

    private func profondeur(_ rang: Int) -> Double {
        if calme { return 0 }
        let pas = rang < 4 ? [0, 1, 1.9, 2.7][rang] : 2.7 + Double(rang - 3) * 0.75
        return ecart * (vise == nil ? 0.35 : 1) * pas
    }
}

/// Place une couche dans l'espace commun : inclinaison de la carte, puis avancée vers l'œil.
private struct CoucheEnRelief: GeometryEffect {
    var rx: Double, ry: Double, z: Double, perspective: Double

    var animatableData: AnimatablePair<Double, AnimatablePair<Double, Double>> {
        get { AnimatablePair(rx, AnimatablePair(ry, z)) }
        set { (rx, ry, z) = (newValue.first, newValue.second.first, newValue.second.second) }
    }

    func effectValue(size: CGSize) -> ProjectionTransform {
        var m = CATransform3DIdentity
        m.m34 = -1 / perspective
        m = CATransform3DRotate(m, rx * .pi / 180, 1, 0, 0)
        m = CATransform3DRotate(m, ry * .pi / 180, 0, 1, 0)
        m = CATransform3DTranslate(m, 0, 0, z)
        let centre = CGAffineTransform(translationX: size.width / 2, y: size.height / 2)
        return ProjectionTransform(centre.inverted()).concatenating(ProjectionTransform(m)).concatenating(ProjectionTransform(centre))
    }
}

// MARK: - Essai

struct Essai: View {
    var body: some View {
        CouchesParallaxe {
            EssaiPaysage(teinte: 0.05).clipShape(.rect(cornerRadius: 20)).shadow(color: .black.opacity(0.32), radius: 15, y: 18)
            vignette(teinte: 0.24, x: 29, y: 32, largeur: 223, hauteur: 159)
            vignette(teinte: 0.11, x: 227, y: 99, largeur: 164, hauteur: 151)
            VStack(alignment: .leading, spacing: 10) {
                Capsule().frame(width: 156, height: 11)
                Capsule().frame(width: 104, height: 11).opacity(0.7)
            }
            .foregroundStyle(.white)
            .shadow(color: .black.opacity(0.6), radius: 3, y: 2)
            .padding(24)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading)
        }
        .frame(width: 420, height: 290)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    private func vignette(teinte: Double, x: Double, y: Double, largeur: Double, hauteur: Double) -> some View {
        EssaiPaysage(teinte: teinte)
            .clipShape(.rect(cornerRadius: 20))
            .overlay { RoundedRectangle(cornerRadius: 20).stroke(.white.opacity(0.25)) }
            .frame(width: largeur, height: hauteur)
            .shadow(color: .black.opacity(0.42), radius: 12, y: 12)
            .padding(EdgeInsets(top: y, leading: x, bottom: 0, trailing: 0))
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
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
