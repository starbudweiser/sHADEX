import SwiftUI

/// Mise au point (sHADEX)
/// Le contenu arrive flou et très légèrement agrandi, puis devient net, à l'ouverture et à chaque changement de `page`.
struct MiseAuPoint<Contenu: View>: View {
    var page: AnyHashable = 0
    var flou: Double = 10 // sx:flou
    var duree: Double = 0.52 // sx:duree
    var echelle: Double = 1.03 // sx:echelle
    var ecart: Double = 0.06 // sx:ecart/1000
    @ViewBuilder var contenu: Contenu

    @Environment(\.accessibilityReduceMotion) private var calme

    /// Chaque vue du contenu fait sa propre mise au point ; la mise en page reste celle du conteneur.
    var body: some View {
        Group(subviews: contenu) { vues in
            ForEach(Array(vues.enumerated()), id: \.element.id) { rang, vue in
                if calme {
                    vue
                } else {
                    VueMiseAuPoint(page: page, retard: Double(min(rang, 5)) * ecart, flou: flou, duree: duree, echelle: echelle, vue: vue)
                }
            }
        }
    }
}

private struct VueMiseAuPoint<Vue: View>: View {
    let page: AnyHashable
    let retard: Double
    let flou: Double
    let duree: Double
    let echelle: Double
    let vue: Vue
    @State private var tour = 0

    var body: some View {
        KeyframeAnimator(initialValue: 0.0, trigger: tour) { net in
            vue
                .blur(radius: (1 - net) * flou)
                .scaleEffect(echelle + (1 - echelle) * net)
                .opacity(net)
        } keyframes: { _ in
            MoveKeyframe(0)
            LinearKeyframe(0, duration: retard)
            LinearKeyframe(1, duration: duree, timingCurve: .bezier(startControlPoint: UnitPoint(x: 0.22, y: 0.7), endControlPoint: UnitPoint(x: 0.2, y: 1)))
        }
        .onAppear { tour += 1 }
        .onChange(of: page) { tour += 1 }
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var page = 0

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            MiseAuPoint(page: page) {
                EssaiPaysage(ton: 0.02 + Double(page % 4) * 0.03).frame(height: 172).clipShape(.rect(cornerRadius: 12))
                Capsule().fill(.primary.opacity(0.22)).frame(width: 256, height: 12).padding(.top, 18).padding(.leading, 6)
                Capsule().fill(.primary.opacity(0.22)).frame(width: 160, height: 12).padding(.vertical, 12).padding(.leading, 6)
            }
        }
        .padding(16)
        .frame(width: 376)
        .background(theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 18))
        .overlay { RoundedRectangle(cornerRadius: 18).strokeBorder(.primary.opacity(0.1)) }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        .onTapGesture { page += 1 }
        .accessibilityElement()
        .accessibilityLabel("Image suivante")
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
