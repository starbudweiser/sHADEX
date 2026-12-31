import SwiftUI

/// Soulignement dessiné (sHADEX)
/// Au survol ou au focus clavier, un trait se dessine sous le libellé depuis la gauche, puis s'en va par la droite.
struct TraitSouligne: ViewModifier {
    /// Garde le trait affiché, par exemple sous l'onglet choisi.
    var actif = false
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141)
    var duree: Double = 0.4 // sx:duree
    var epaisseur: Double = 2 // sx:epaisseur
    var ecart: Double = 6 // sx:ecart

    @Environment(\.accessibilityReduceMotion) private var calme
    @FocusState private var clavier: Bool
    @State private var survol = false
    @State private var debut = 0.0
    @State private var fin = 0.0
    @State private var enSortie = false

    func body(content: Content) -> some View {
        content
            .overlay(alignment: .bottom) {
                TraitEntre(debut: debut, fin: fin)
                    .fill(couleur)
                    .frame(height: epaisseur)
                    .offset(y: ecart)
                    .allowsHitTesting(false)
            }
            .focused($clavier)
            .onHover { survol = $0 }
            .onChange(of: visible, initial: true) { avant, _ in tracer(anime: avant != visible) }
    }

    private var visible: Bool { survol || clavier || actif }

    private func tracer(anime: Bool) {
        // au repos, les deux bouts sont ramenés à gauche ; en route, ils repartent de là où ils sont
        if visible && debut == 1 && fin == 1 && !enSortie { (debut, fin) = (0, 0) }
        enSortie = !visible
        withAnimation(calme || !anime ? nil : .timingCurve(0.65, 0, 0.25, 1, duration: duree)) {
            (debut, fin) = visible ? (0, 1) : (1, 1)
        } completion: {
            if !visible { enSortie = false }
        }
    }
}

private struct TraitEntre: Shape {
    var debut: Double
    var fin: Double
    var animatableData: AnimatablePair<Double, Double> {
        get { AnimatablePair(debut, fin) }
        set { (debut, fin) = (newValue.first, newValue.second) }
    }

    func path(in r: CGRect) -> Path {
        guard fin > debut else { return Path() }
        return Path(roundedRect: CGRect(x: r.width * debut, y: 0, width: r.width * (fin - debut), height: r.height), cornerRadius: min(2, r.height / 2))
    }
}

extension View {
    func traitSouligne(actif: Bool = false) -> some View { modifier(TraitSouligne(actif: actif)) }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme

    var body: some View {
        Button {} label: {
            Capsule()
                .fill(theme == .dark ? Color(red: 0.894, green: 0.863, blue: 0.796) : Color(red: 0.169, green: 0.149, blue: 0.098))
                .frame(width: 269, height: 26)
                .padding(.vertical, 8)
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .traitSouligne()
        .accessibilityLabel("Lien")
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

#Preview { Essai() }
