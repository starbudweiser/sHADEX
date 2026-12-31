import SwiftUI

/// Progression liquide (sHADEX)
/// La surface de la barre ondule tant que `enAttente` est vrai, puis s'aplatit et tout s'arrête.
struct ProgressionLiquide: View {
    /// De 0 à 1.
    var valeur: Double
    var enAttente: Bool
    var arrondi: CGFloat = 10
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141)
    var fond = AnyShapeStyle(.primary.opacity(0.1))
    var amplitude: Double = 3 // sx:amplitude
    var longueur: Double = 70 // sx:longueur
    var periode: Double = 1.9 // sx:periode

    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var houle = 0.0
    @State private var tourne = false

    var body: some View {
        let part = min(1, max(0, valeur))
        TimelineView(.animation(paused: !tourne)) { temps in
            NappeLiquide(
                part: part,
                houle: calme ? 0 : houle,
                phase: temps.date.timeIntervalSinceReferenceDate.truncatingRemainder(dividingBy: periode) / periode,
                amplitude: amplitude,
                longueur: longueur
            )
            .fill(couleur)
        }
        .animation(calme ? nil : .timingCurve(0.25, 0.8, 0.3, 1, duration: 0.5), value: part)
        .geometryGroup() // si la mise en page bouge en même temps, l'effet suit d'un bloc
        .background(fond)
        .clipShape(.rect(cornerRadius: arrondi))
        .onChange(of: enAttente, initial: true) { onduler() }
        .accessibilityElement()
        .accessibilityLabel("Progression")
        .accessibilityValue(part.formatted(.percent.precision(.fractionLength(0))))
    }

    /// L'horloge ne tourne que pendant l'attente, plus le temps que la surface s'aplatisse.
    private func onduler() {
        guard !calme else { return }
        if enAttente { tourne = true }
        withAnimation(.timingCurve(0.3, 0.7, 0.2, 1, duration: 0.6)) { houle = enAttente ? 1 : 0 } completion: { if houle == 0 { tourne = false } }
    }
}

/// Le liquide : une surface qui ondule de 2 × amplitude, à plat quand la houle vaut 0.
private struct NappeLiquide: Shape {
    var part: Double
    var houle: Double
    var phase: Double
    var amplitude: Double
    var longueur: Double
    var animatableData: AnimatablePair<Double, Double> {
        get { AnimatablePair(part, houle) }
        set { (part, houle) = (newValue.first, newValue.second) }
    }

    func path(in r: CGRect) -> Path {
        let bout = r.width * part
        guard bout > 0 else { return Path() }
        let creux = amplitude * 2 * houle
        // la vague avance avec le temps et accompagne le remplissage
        let origine = r.width * (part - 1) + phase * longueur
        let coin = min(6, bout)
        return Path { p in
            p.move(to: CGPoint(x: 0, y: r.maxY))
            if houle > 0.001 {
                for x in stride(from: 0, to: bout, by: 2) { p.addLine(to: CGPoint(x: x, y: creux * profil((x - origine) / longueur))) }
                p.addLine(to: CGPoint(x: bout, y: creux * profil((bout - origine) / longueur)))
            } else {
                p.addLine(to: .zero)
                p.addArc(tangent1End: CGPoint(x: bout, y: 0), tangent2End: CGPoint(x: bout, y: r.maxY), radius: coin)
            }
            p.addArc(tangent1End: CGPoint(x: bout, y: r.maxY), tangent2End: CGPoint(x: 0, y: r.maxY), radius: coin)
        }
    }

    /// Une période de vague, crête puis creux ; 0 en haut, 1 en bas.
    private func profil(_ x: Double) -> Double {
        let u = (x - x.rounded(.down)) * 2
        return u < 1 ? 0.5 - 1.5 * u * (1 - u) : 0.5 + 1.5 * (u - 1) * (2 - u)
    }
}

// MARK: - Essai

struct Essai: View {
    var demo: Double = 3.5 // sx:demo

    @Environment(\.colorScheme) private var theme
    @State private var valeur = 0.55
    @State private var enAttente = false
    @State private var tour = 0

    var body: some View {
        ProgressionLiquide(
            valeur: valeur,
            enAttente: enAttente,
            arrondi: 16,
            fond: AnyShapeStyle(theme == .dark ? Color(red: 0.173, green: 0.173, blue: 0.192) : Color(red: 0.882, green: 0.839, blue: 0.741))
        )
        .frame(width: 426, height: 56)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        .onTapGesture { tour += 1 }
        .accessibilityAction(named: "Lancer") { tour += 1 }
        .task(id: tour) { if tour > 0 { await jouer() } }
    }

    /// Un travail simulé, par paliers.
    private func jouer() async {
        enAttente = true
        var avant = 0.0
        for (instant, palier) in [(0, 0.08), (0.18, 0.34), (0.42, 0.55), (0.68, 0.81), (0.88, 1)] {
            try? await Task.sleep(for: .seconds((instant - avant) * demo))
            if Task.isCancelled { return }
            (valeur, avant) = (palier, instant)
        }
        try? await Task.sleep(for: .seconds((1 - avant) * demo + 0.45))
        if !Task.isCancelled { enAttente = false }
    }
}

#Preview { Essai() }
