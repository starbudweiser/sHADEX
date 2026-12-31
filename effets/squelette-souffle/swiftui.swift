import SwiftUI

/// Squelette qui respire (sHADEX)
/// La forme du contenu respire pendant le chargement, puis le vrai contenu prend sa place et tout s'arrête.
struct SqueletteSouffle<Contenu: View, Squelette: View>: View {
    var pret: Bool
    var alignement: Alignment = .topLeading
    var periode: Double = 1.9 // sx:periode
    var creux: Double = 0.45 // sx:creux
    var decalage: Double = 0.11 // sx:decalage/1000
    /// Construit seulement quand `pret` devient vrai : les données peuvent donc manquer avant.
    @ViewBuilder var contenu: () -> Contenu
    /// Chaque forme qui respire porte `.osDuSquelette(rang)`.
    @ViewBuilder var squelette: () -> Squelette

    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        ZStack(alignment: alignement) {
            if pret {
                contenu()
                    .transition(calme ? .identity : AnyTransition(ArriveeContenu()))
            } else {
                squelette()
                    .environment(\.souffle, calme ? nil : Souffle(periode: periode, creux: creux, decalage: decalage))
                    .accessibilityElement()
                    .accessibilityLabel("Chargement")
                    .transition(calme ? .identity : .asymmetric(insertion: .identity, removal: .opacity.animation(.timingCurve(0.25, 0.1, 0.25, 1, duration: 0.4))))
            }
        }
        .animation(calme ? nil : .default, value: pret)
    }
}

private struct ArriveeContenu: Transition {
    func body(content: Content, phase: TransitionPhase) -> some View {
        content
            .offset(y: phase == .willAppear ? 4 : 0)
            .animation(.timingCurve(0.2, 0.9, 0.25, 1, duration: 0.5), value: phase)
            .opacity(phase.isIdentity ? 1 : 0)
            .animation(phase == .didDisappear ? nil : .timingCurve(0.25, 0.1, 0.25, 1, duration: 0.45), value: phase)
    }
}

private struct Souffle {
    var periode: Double
    var creux: Double
    var decalage: Double
}

private extension EnvironmentValues {
    @Entry var souffle: Souffle?
}

/// L'animation sans fin disparaît avec le squelette : rien ne tourne une fois le contenu là.
private struct OsDuSquelette: ViewModifier {
    var rang: Int
    @Environment(\.souffle) private var souffle
    @State private var expire = false

    func body(content: Content) -> some View {
        content
            .opacity(expire ? souffle?.creux ?? 1 : 1)
            .onAppear {
                guard let s = souffle else { return }
                withAnimation(.easeInOut(duration: s.periode / 2).repeatForever(autoreverses: true).delay(Double(rang) * s.decalage)) { expire = true }
            }
    }
}

extension View {
    /// `rang` : place dans la respiration ; chaque rang part un peu après le précédent.
    func osDuSquelette(_ rang: Int) -> some View { modifier(OsDuSquelette(rang: rang)) }
}

// MARK: - Essai

struct Essai: View {
    var demo: Double = 3.2 // sx:demo

    @Environment(\.colorScheme) private var theme
    @State private var pret = false
    @State private var tour = 0

    var body: some View {
        SqueletteSouffle(pret: pret) {
            EssaiFiche(vraie: true)
        } squelette: {
            EssaiFiche(vraie: false)
        }
        .padding(30)
        .frame(width: 380, height: 213, alignment: .topLeading)
        .background(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 27))
        .overlay { RoundedRectangle(cornerRadius: 27).strokeBorder(.primary.opacity(0.1), lineWidth: 2) }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        .onTapGesture { tour += 1 }
        .accessibilityAction(named: "Recharger") { tour += 1 }
        .task(id: tour) {
            pret = false
            try? await Task.sleep(for: .seconds(demo))
            if !Task.isCancelled { pret = true }
        }
    }
}

private struct EssaiFiche: View {
    var vraie: Bool

    var body: some View {
        VStack(alignment: .leading, spacing: 19) {
            HStack(spacing: 23) {
                Circle().fill(vraie ? AnyShapeStyle(Color(red: 0.984, green: 0.749, blue: 0.141)) : AnyShapeStyle(.primary.opacity(0.18)))
                    .frame(width: 65, height: 65)
                    .osDuSquelette(0)
                VStack(alignment: .leading, spacing: 15) {
                    barre(1, 182, vraie ? 0.9 : 0.18)
                    barre(2, 114, vraie ? 0.55 : 0.18)
                }
            }
            .padding(.bottom, 15)
            barre(3, 319, vraie ? 0.55 : 0.18)
            barre(4, 228, vraie ? 0.55 : 0.18)
        }
    }

    private func barre(_ rang: Int, _ largeur: CGFloat, _ force: Double) -> some View {
        Capsule().fill(.primary.opacity(force)).frame(width: largeur, height: 15).osDuSquelette(rang)
    }
}

#Preview { Essai() }
