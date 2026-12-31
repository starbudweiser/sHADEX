import SwiftUI

/// Entrée des pages en cascade (sHADEX)
/// Le titre puis les cartes montent en place, l'un après l'autre, à l'ouverture et à chaque changement de `page`.
struct EntreeCascade<Contenu: View>: View {
    var page: AnyHashable = 0
    var pas: Double = 0.04 // sx:pas/1000
    var distance: Double = 10 // sx:distance
    var duree: Double = 0.46 // sx:duree
    var plafond = 4 // sx:plafond
    @ViewBuilder var contenu: Contenu

    @Environment(\.accessibilityReduceMotion) private var calme

    /// Chaque vue du contenu est une marche ; la mise en page reste celle du conteneur (VStack, grille, liste…).
    var body: some View {
        Group(subviews: contenu) { vues in
            ForEach(Array(vues.enumerated()), id: \.element.id) { rang, vue in
                if calme {
                    vue
                } else {
                    MarcheCascade(page: page, retard: Double(min(rang, plafond)) * pas, distance: distance, duree: duree, vue: vue)
                }
            }
        }
    }
}

private struct MarcheCascade<Vue: View>: View {
    let page: AnyHashable
    let retard: Double
    let distance: Double
    let duree: Double
    let vue: Vue
    @State private var tour = 0

    var body: some View {
        KeyframeAnimator(initialValue: 0.0, trigger: tour) { avance in
            vue
                .opacity(avance)
                .offset(y: (1 - avance) * distance)
        } keyframes: { _ in
            MoveKeyframe(0)
            LinearKeyframe(0, duration: retard)
            LinearKeyframe(1, duration: duree, timingCurve: .bezier(startControlPoint: UnitPoint(x: 0.2, y: 0.9), endControlPoint: UnitPoint(x: 0.25, y: 1)))
        }
        .onAppear { tour += 1 }
        .onChange(of: page) { tour += 1 }
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var page = 0

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            EntreeCascade(page: page) {
                RoundedRectangle(cornerRadius: 8).fill(.secondary).frame(width: 188, height: 18)
                ForEach(0..<3) { carte in
                    RoundedRectangle(cornerRadius: 8)
                        .fill(Color(hue: 0.05 + Double((carte + page) % 4) * 0.018, saturation: 0.42, brightness: 0.66))
                        .frame(height: 40)
                }
            }
        }
        .frame(width: 392)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        .onTapGesture { page += 1 }
        .accessibilityElement()
        .accessibilityLabel("Page suivante")
        .accessibilityAddTraits(.isButton)
    }
}

#Preview { Essai() }
