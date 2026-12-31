import SwiftUI

/// Tombée du jour (sHADEX)
/// Le clair passe au sombre comme une fin de journée : la lumière dore, les ombres s'allongent, la nuit s'installe.
///
/// `.tombeeDuJour(nuit:)` sur la page, `.carteDuSoir()` sur chaque carte (8 au plus, sans fond : le calque le dessine),
/// `.suitLeSoir()` sur le reste. Leur contenu lit `\.soir` pour accorder ses couleurs à la lumière qu'il reçoit.
struct TombeeDuJour: ViewModifier {
    var nuit: Bool
    var arrondi: CGFloat = 14
    var solJour = Color(red: 0.914, green: 0.875, blue: 0.792), carteJour = Color(red: 0.984, green: 0.961, blue: 0.91)
    var solNuit = Color(red: 0.106, green: 0.106, blue: 0.122), carteNuit = Color(red: 0.169, green: 0.169, blue: 0.192)
    var duree: Double = 1.6 // sx:duree/1000
    var hauteur: Double = 14 // sx:hauteur
    var ombre: Double = 0.85 // sx:ombre
    var or = Color(red: 1, green: 0.749, blue: 0.431) // sx:or

    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var plan = PlanDuSoir()

    func body(content: Content) -> some View {
        content
            .coordinateSpace(.named(PlanDuSoir.repere))
            .modifier(LumiereDuSoir(s: nuit ? 1 : 0, reglages: self, cartes: Array(plan.cartes.values)))
            .animation(calme ? nil : Animation(CourseDuSoleil(duree: max(0.3, duree))), value: nuit)
            .environment(plan)
    }
}

/// La lumière reçue à un endroit de la page : part de nuit, part d'or, et course du soleil, de 0 à 1.
struct Soir: Equatable { var nuit = 0.0, or = 0.0, course = 0.0 }

extension EnvironmentValues {
    @Entry var soir = Soir()
    @Entry fileprivate var pageDuSoir = (s: 0.0, largeur: 1.0)
}

extension View {
    func tombeeDuJour(nuit: Bool, arrondi: CGFloat = 14) -> some View { modifier(TombeeDuJour(nuit: nuit, arrondi: arrondi)) }
    func carteDuSoir() -> some View { modifier(SuiteDuSoir(carte: true)) }
    func suitLeSoir() -> some View { modifier(SuiteDuSoir(carte: false)) }
}

@Observable @MainActor private final class PlanDuSoir {
    nonisolated static let repere = "shadex.soir"
    var cartes: [UUID: CGRect] = [:]
}

private func palier(_ a: Double, _ b: Double, _ x: Double) -> Double { let t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

private struct SuiteDuSoir: ViewModifier {
    var carte: Bool
    @Environment(PlanDuSoir.self) private var plan: PlanDuSoir?
    @Environment(\.pageDuSoir) private var page
    @State private var id = UUID()
    @State private var milieu = 0.0

    func body(content: Content) -> some View {
        // la nuit arrive par la droite : chacun s'accorde à la lumière de l'endroit où il se trouve
        let q = page.s + (milieu / max(1, page.largeur) - 0.5) * 0.26 * sin(.pi * page.s)
        content
            .environment(\.soir, Soir(nuit: palier(0.56, 0.97, q), or: palier(0.1, 0.46, q) * (1 - palier(0.6, 0.86, q)), course: palier(0.12, 0.9, page.s)))
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .named(PlanDuSoir.repere)) } action: { milieu = $0.midX; if carte { plan?.cartes[id] = $0 } }
            .onDisappear { plan?.cartes[id] = nil }
    }
}

private struct LumiereDuSoir: ViewModifier, @preconcurrency Animatable {
    var s: Double
    var reglages: TombeeDuJour, cartes: [CGRect]
    var animatableData: Double { get { s } set { s = newValue } }
    @Environment(\.displayScale) private var echelle
    @State private var largeur = 1.0

    func body(content: Content) -> some View {
        let r = reglages, boites = cartes.prefix(8).flatMap { [Float($0.midX), Float($0.midY), Float($0.width / 2), Float($0.height / 2)] }
        content
            .environment(\.pageDuSoir, (min(max(s, 0), 1), largeur))
            .background {
                GeometryReader { g in
                    Rectangle().colorEffect(ShaderLibrary.shadexSoir(
                        .float2(g.size), .float(1 / echelle), .floatArray(boites.isEmpty ? [0, 0, -99, -99] : boites), .float(r.arrondi), .float(r.hauteur),
                        .float(s), .float(r.ombre), .float(r.nuit ? 0 : 1),
                        .color(r.solJour), .color(r.carteJour), .color(r.solNuit), .color(r.carteNuit), .color(r.or)))
                }
                .accessibilityHidden(true)
            }
            .onGeometryChange(for: Double.self) { $0.size.width } action: { largeur = $0 }
    }
}

/// L'heure dorée dure un peu plus longtemps que le reste.
private struct CourseDuSoleil: CustomAnimation {
    var duree: Double

    func animate<V: VectorArithmetic>(value: V, time: TimeInterval, context: inout AnimationContext<V>) -> V? {
        let a = time / duree, e = 0.35 * a + 0.65 * a * a * (3 - 2 * a)
        return a >= 1 ? nil : value.scaled(by: e + 0.06 * sin(2 * .pi * e))
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var nuit = false

    var body: some View {
        VStack(spacing: 26) {
            HStack(spacing: 14) {
                EssaiTrait(jour: 0x3B3325, nuit: 0xE4DCCB, largeur: 112, hauteur: 12.4)
                EssaiTrait(largeur: 60, hauteur: 8.4).opacity(0.55)
                Spacer()
                Toggle("Nuit", isOn: $nuit).toggleStyle(EssaiBascule()).suitLeSoir()
            }
            .frame(height: 34)
            .suitLeSoir()
            HStack(spacing: 30) {
                ForEach(0..<3) { i in
                    VStack(alignment: .leading, spacing: 10) {
                        EssaiTableau(teinte: [0.09, 0.05, 0.24][i])
                        EssaiTrait(largeur: [63, 51, 70][i], hauteur: 7.2).opacity(0.7)
                        EssaiTrait(largeur: [42, 58, 35][i], hauteur: 6).opacity(0.4).padding(.bottom, 4)
                    }
                    .padding(12).frame(width: 112, height: 148).carteDuSoir()
                }
            }
        }
        .padding(EdgeInsets(top: 26, leading: 34, bottom: 38, trailing: 34))
        .fixedSize()
        .tombeeDuJour(nuit: nuit)
        .clipShape(.rect(cornerRadius: 20))
        .shadow(color: .black.opacity(0.35), radius: 18, y: 14)
    }
}

private func essaiTeinte(_ hex: Int) -> Color { Color(red: Double(hex >> 16 & 255) / 255, green: Double(hex >> 8 & 255) / 255, blue: Double(hex & 255) / 255) }

private struct EssaiTrait: View {
    var jour = 0x6D6350, nuit = 0x8F897D, largeur: CGFloat, hauteur: CGFloat
    @Environment(\.soir) private var soir
    var body: some View { Capsule().fill(essaiTeinte(jour).mix(with: essaiTeinte(nuit), by: soir.nuit, in: .device)).frame(width: largeur, height: hauteur) }
}

/// Une vignette dessinée, teintée par la lumière du moment.
private struct EssaiTableau: View {
    var teinte: Double
    @Environment(\.soir) private var soir

    var body: some View {
        let lumiere = Color.white.mix(with: essaiTeinte(0xFFB876), by: soir.or * 0.9, in: .device).mix(with: essaiTeinte(0x68616A), by: soir.nuit, in: .device)
        LinearGradient(colors: [Color(hue: teinte, saturation: 0.2, brightness: 0.78), Color(hue: teinte, saturation: 0.35, brightness: 0.5)], startPoint: .top, endPoint: .bottom)
            .overlay(alignment: .bottom) { Rectangle().fill(Color(hue: teinte, saturation: 0.45, brightness: 0.26)).frame(height: 24) }
            .overlay { Circle().fill(Color(hue: teinte, saturation: 0.5, brightness: 0.36)).frame(width: 34).offset(x: 14, y: 10) }
            .colorMultiply(lumiere)
            .clipShape(.rect(cornerRadius: 7))
    }
}

/// Le soleil glisse, rougit, puis devient lune.
private struct EssaiBascule: ToggleStyle {
    func makeBody(configuration: Configuration) -> some View {
        Button { configuration.isOn.toggle() } label: { EssaiAstre() }
            .buttonStyle(.plain)
            .accessibilityRepresentation { Toggle(isOn: configuration.$isOn) { configuration.label } }
    }
}

private struct EssaiAstre: View {
    @Environment(\.soir) private var soir
    var body: some View {
        let creux = essaiTeinte(0xCBBD9E).mix(with: essaiTeinte(0xB9783C), by: soir.or * 0.62, in: .device).mix(with: essaiTeinte(0x111114), by: soir.nuit, in: .device)
        let astre = essaiTeinte(0xFFC53D).mix(with: essaiTeinte(0xFF9A3C), by: soir.or, in: .device).mix(with: essaiTeinte(0xEFE6D2), by: soir.nuit, in: .device)
        Capsule().fill(creux.shadow(.inner(color: .black.opacity(0.28), radius: 1.8, y: 1.6))).frame(width: 62, height: 32)
            .overlay(alignment: .leading) {
                Circle().fill(astre)
                    .overlay { Circle().fill(essaiTeinte(0x111114)).frame(width: 21).offset(x: 7 + (1 - soir.nuit) * 24, y: -5 - (1 - soir.nuit) * 24) }
                    .clipShape(.circle)
                    .shadow(color: .orange.opacity(0.8 * soir.or), radius: 8 * soir.or)
                    .frame(width: 24).offset(x: 4 + soir.course * 30)
            }
    }
}

#Preview { Essai() }
