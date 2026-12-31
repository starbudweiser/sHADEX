import SwiftUI

/// Bouton aimanté (sHADEX)
/// Le bouton dérive de quelques pixels vers le curseur, avant même le survol, puis reprend sa place.
struct Aimante: ViewModifier {
    var derive: Double = 6 // sx:derive
    var portee: Double = 60 // sx:portee
    var relief: Double = 0.35 // sx:relief
    var retour: Double = 0.5 // sx:retour

    @State private var cadre = CGRect.zero // au repos : la dérive ne le change pas
    @State private var ecart = CGSize.zero
    @Environment(\.curseurAimant) private var curseur
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        content
            .environment(\.avanceLibelle, CGSize(width: ecart.width * relief, height: ecart.height * relief))
            .offset(ecart)
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { cadre = $0 }
            .onChange(of: curseur) { _, point in
                let cible = calme ? .zero : point.map(attraction) ?? .zero
                guard cible != ecart else { return }
                withAnimation(point == nil ? .timingCurve(0.22, 1.3, 0.36, 1, duration: retour) : .easeOut(duration: 0.18)) { ecart = cible }
            }
    }

    /// Pleine force sur le bouton, puis de moins en moins jusqu'à la portée.
    private func attraction(_ point: CGPoint) -> CGSize {
        let dx = point.x - cadre.midX, dy = point.y - cadre.midY
        let demi = CGSize(width: max(cadre.width / 2, 1), height: max(cadre.height / 2, 1))
        let loin = hypot(max(abs(dx) - demi.width, 0), max(abs(dy) - demi.height, 0))
        let force = loin == 0 ? 1 : max(0, 1 - loin / max(portee, 1))
        return CGSize(width: min(max(dx / demi.width, -1), 1) * derive * force, height: min(max(dy / demi.height, -1), 1) * derive * force)
    }
}

/// Suit le curseur sur tout l'écran : la portée du bouton ne gêne aucun clic autour de lui.
struct ZoneAimant: ViewModifier {
    @State private var curseur: CGPoint?

    func body(content: Content) -> some View {
        content
            .environment(\.curseurAimant, curseur)
            .contentShape(Rectangle())
            .onContinuousHover(coordinateSpace: .global) { phase in
                if case .active(let p) = phase { curseur = p } else { curseur = nil }
            }
    }
}

/// Le bouton cède à peine sous l'appui.
struct AppuiAimante: ButtonStyle {
    @Environment(\.accessibilityReduceMotion) private var calme

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .scaleEffect(configuration.isPressed && !calme ? 0.97 : 1)
            .animation(.timingCurve(0.25, 0.1, 0.25, 1, duration: 0.15), value: configuration.isPressed)
    }
}

private struct LibelleAimante: ViewModifier {
    @Environment(\.avanceLibelle) private var avance

    func body(content: Content) -> some View { content.offset(avance) }
}

extension EnvironmentValues {
    @Entry fileprivate var curseurAimant: CGPoint?
    @Entry fileprivate var avanceLibelle = CGSize.zero
}

extension View {
    /// Sur l'écran ou le conteneur du bouton.
    func zoneAimant() -> some View { modifier(ZoneAimant()) }

    /// Sur le bouton, quel que soit son style. Un seul par écran.
    func aimante() -> some View { modifier(Aimante()) }

    /// Facultatif, sur le texte du bouton : il prend un peu d'avance sur son fond.
    func libelleAimante() -> some View { modifier(LibelleAimante()) }
}

// MARK: - Essai

struct Essai: View {
    var body: some View {
        Button {} label: {
            Text("Commencer")
                .font(.system(size: 22, weight: .semibold))
                .foregroundStyle(.black.opacity(0.85))
                .libelleAimante()
                .frame(width: 240, height: 76)
                .background(Color(red: 0.984, green: 0.749, blue: 0.141), in: .capsule)
        }
        .buttonStyle(AppuiAimante())
        .aimante()
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .zoneAimant()
    }
}

#Preview { Essai() }
