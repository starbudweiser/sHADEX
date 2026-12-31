import SwiftUI

/// Titre révélé par un masque (sHADEX)
/// Les lignes d'un titre se découvrent de gauche à droite, l'une après l'autre, à l'ouverture et à chaque changement de `page`.
struct RevelationTitre<Lignes: View>: View {
    var page: AnyHashable = 0
    var duree: Double = 0.6 // sx:duree
    var ecart: Double = 0.09 // sx:ecart/1000
    var glisse: Double = 12 // sx:glisse
    @ViewBuilder var lignes: Lignes

    @Environment(\.accessibilityReduceMotion) private var calme

    /// Chaque vue du contenu est une ligne ; la mise en page reste celle du conteneur.
    var body: some View {
        Group(subviews: lignes) { vues in
            ForEach(Array(vues.enumerated()), id: \.element.id) { rang, vue in
                if calme {
                    vue
                } else {
                    LigneRevelee(page: page, retard: Double(rang) * ecart, duree: duree, glisse: glisse, vue: vue)
                }
            }
        }
    }
}

private struct LigneRevelee<Vue: View>: View {
    let page: AnyHashable
    let retard: Double
    let duree: Double
    let glisse: Double
    let vue: Vue
    @State private var tour = 0

    var body: some View {
        KeyframeAnimator(initialValue: 0.0, trigger: tour) { avance in
            vue
                .mask {
                    // une fois la ligne découverte, le masque déborde : il ne rogne ni jambage ni ombre
                    Rectangle()
                        .padding(avance < 1 ? 0 : -40)
                        .scaleEffect(x: avance, anchor: .leading)
                }
                .offset(x: (avance - 1) * glisse)
        } keyframes: { _ in
            MoveKeyframe(0)
            LinearKeyframe(0, duration: retard)
            LinearKeyframe(1, duration: duree, timingCurve: .bezier(startControlPoint: UnitPoint(x: 0.65, y: 0), endControlPoint: UnitPoint(x: 0.2, y: 1)))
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
        VStack(alignment: .leading, spacing: 16) {
            RevelationTitre(page: page) {
                RoundedRectangle(cornerRadius: 8).frame(width: 392, height: 52)
                RoundedRectangle(cornerRadius: 8).frame(width: 259, height: 52)
                Capsule().frame(width: 321, height: 14).padding(.top, 16).opacity(0.42)
            }
        }
        .foregroundStyle(theme == .dark ? Color(red: 0.953, green: 0.918, blue: 0.847) : Color(red: 0.11, green: 0.094, blue: 0.055))
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        .onTapGesture { page += 1 }
        .accessibilityElement()
        .accessibilityLabel("Rejouer le titre")
        .accessibilityAddTraits(.isButton)
    }
}

#Preview { Essai() }
