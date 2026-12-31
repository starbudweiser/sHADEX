import SwiftUI

/// Cube de pages (sHADEX)
/// La vue suivante arrive comme la face voisine d'un cube ; les faces s'assombrissent en tournant.
struct CubePages<Pages: View>: View {
    /// Augmenter pour avancer, diminuer pour revenir ; le cube reboucle après la dernière vue.
    var page: Int
    var duree: Double = 0.62 // sx:duree/1000
    var perspective: Double = 900 // sx:perspective
    var ombre: Double = 0.5 // sx:ombre
    var recul: Double = 50 // sx:recul
    var pose: Double = 14 // sx:pose
    /// Au moins deux vues, trois pour un tour sans saut ; chacune remplit le cadre donné au cube.
    @ViewBuilder var pages: Pages

    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        Group(subviews: pages) { vues in
            GeometryReader { cadre in
                FacesCube(position: Double(page), vues: Array(vues), taille: cadre.size, plat: calme, perspective: perspective, ombre: ombre, recul: recul, pose: pose)
            }
        }
        .animation(calme ? nil : .timingCurve(0.65, 0, 0.35, 1, duration: duree), value: page)
        .geometryGroup() // si la mise en page bouge en même temps, l'effet suit d'un bloc
    }
}

/// `position` va de page en page ; sa partie décimale est l'avancement du quart de tour.
private struct FacesCube: View, Animatable {
    var position: Double
    let vues: [Subview]
    let taille: CGSize
    let plat: Bool
    let perspective: Double
    let ombre: Double
    let recul: Double
    let pose: Double
    nonisolated var animatableData: Double { get { position } set { position = newValue } }

    var body: some View {
        let ici = Int(position.rounded(.down))
        let avance = position - Double(ici)
        ZStack {
            ForEach(Array(vues.enumerated()), id: \.element.id) { i, vue in
                let rang = ((i - ici) % vues.count + vues.count) % vues.count
                let face = FaceCube(angle: Double(rang) * 90 - 90 * avance - pose, pente: -pose * 0.35, demi: taille.width / 2, recul: recul * sin(.pi * avance), perspective: perspective)
                let devant = plat ? rang == 0 : face.visible
                vue
                    .frame(width: taille.width, height: taille.height)
                    .colorMultiply(Color(white: plat ? 1 : 1 - ombre * min(90, abs(face.angle)) / 90))
                    .projectionEffect(plat || !devant ? ProjectionTransform() : face.projection(taille))
                    .opacity(devant ? 1 : 0)
                    .allowsHitTesting(rang == 0)
                    .accessibilityHidden(rang != 0)
            }
        }
    }
}

/// Face d'un cube tourné de `angle` autour de la verticale, puis penché de `pente`, vu à la distance `perspective`.
private struct FaceCube {
    let angle: Double
    let pente: Double
    let demi: Double
    let recul: Double
    let perspective: Double

    private var cosinus: Double { cos(angle * .pi / 180) }
    private var sinus: Double { sin(angle * .pi / 180) }
    private var cosPente: Double { cos(pente * .pi / 180) }
    private var sinPente: Double { sin(pente * .pi / 180) }

    /// Une face est vue si sa normale regarde l'observateur.
    var visible: Bool { cosinus * cosPente * (perspective + demi + recul) > demi }

    func projection(_ taille: CGSize) -> ProjectionTransform {
        let (cx, cy) = (taille.width / 2, taille.height / 2)
        // coordonnées centrées : X = c·x + s·demi, Y = …, et la division perspective w = 1 - Z / distance
        let wx = sinus * cosPente / perspective
        let wy = -sinPente / perspective
        let w = 1 - (cosPente * cosinus * demi - demi - recul) / perspective - wx * cx - wy * cy
        let x = sinus * demi - cosinus * cx
        let y = -sinPente * cosinus * demi - sinus * sinPente * cx - cosPente * cy
        var m = ProjectionTransform()
        (m.m11, m.m12, m.m13) = (cosinus + cx * wx, sinus * sinPente + cy * wx, wx)
        (m.m21, m.m22, m.m23) = (cx * wy, cosPente + cy * wy, wy)
        (m.m31, m.m32, m.m33) = (x + cx * w, y + cy * w, w)
        return m
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var page = 0

    var body: some View {
        CubePages(page: page) {
            ForEach(0..<3) { i in
                EssaiPaysage(ton: [0.02, 0.1, 0.9][i])
                    .overlay(alignment: .bottomLeading) {
                        VStack(alignment: .leading, spacing: 9) {
                            Capsule().frame(width: 172, height: 11)
                            Capsule().frame(width: 109, height: 11).opacity(0.7)
                        }
                        .foregroundStyle(.white)
                        .shadow(color: .black.opacity(0.6), radius: 3, y: 1)
                        .padding(24)
                    }
                    .clipShape(.rect(cornerRadius: 14))
            }
        }
        .frame(width: 390, height: 260)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        .onTapGesture { page += 1 }
        .accessibilityElement()
        .accessibilityLabel("Page suivante")
        .accessibilityAddTraits(.isButton)
    }
}

/// Paysage dessiné, à la place d'une photo.
private struct EssaiPaysage: View {
    var ton: Double

    var body: some View {
        Canvas { dessin, t in
            let ciel = Gradient(colors: [Color(hue: ton, saturation: 0.4, brightness: 0.5), Color(hue: ton + 0.05, saturation: 0.3, brightness: 0.95)])
            dessin.fill(Path(CGRect(origin: .zero, size: t)), with: .linearGradient(ciel, startPoint: .zero, endPoint: CGPoint(x: 0, y: t.height)))
            for k in 0..<4 {
                let n = Double(k)
                var crete = Path()
                crete.move(to: CGPoint(x: 0, y: t.height))
                for x in stride(from: 0, through: t.width + 4, by: 4) {
                    let u: Double = x / t.width
                    let onde: Double = 0.06 * sin(u * (6 + n * 2) + n * 2 + ton * 40) + 0.025 * sin(u * 23 + n)
                    crete.addLine(to: CGPoint(x: x, y: t.height * (0.42 + 0.15 * n + onde)))
                }
                crete.addLine(to: CGPoint(x: t.width + 4, y: t.height))
                dessin.fill(crete, with: .color(Color(hue: ton + 0.03, saturation: 0.35 + 0.07 * n, brightness: 0.62 - 0.14 * n)))
            }
        }
    }
}

#Preview { Essai() }
