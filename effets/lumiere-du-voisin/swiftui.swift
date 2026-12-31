import SwiftUI

/// Lumière du voisin (sHADEX)
/// La tuile choisie est une lampe : elle éclaire le sol et les arêtes de ses voisines. La sélection se lit sans cadre.
///
/// Poser `.tuileEclairee(rang)` sur chaque tuile, avant son fond, et `.lumiereDuVoisin(active:)` sur le conteneur.
struct LumiereDuVoisin: ViewModifier {
    @Binding var active: Int
    var arrondi: CGFloat = 14
    /// Place laissée à la lumière autour du conteneur.
    var debord = CGSize(width: 60, height: 40)
    var portee: Double = 200 // sx:portee
    var force: Double = 0.85 // sx:force
    var ombre: Double = 0.65 // sx:ombre
    var duree: Double = 0.46 // sx:duree/1000
    var accent = Color(red: 0.984, green: 0.749, blue: 0.141)

    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var plan = PlanVoisins()
    @FocusState private var vise: Bool

    func body(content: Content) -> some View {
        let lampe = plan.cadres[active].map { CGPoint(x: $0.midX, y: $0.midY) } ?? .zero
        content
            .coordinateSpace(.named(PlanVoisins.repere))
            .modifier(Eclairage(x: lampe.x, y: lampe.y, reglages: self, cadres: plan.cadres))
            .animation(calme ? nil : Animation(TrajetLampe(duree: duree)), value: active)
            .environment(plan)
            .focusable(interactions: .activate).focused($vise).focusEffectDisabled()
            .onKeyPress(keys: [.leftArrow, .rightArrow, .upArrow, .downArrow]) { touche in
                let sens: [KeyEquivalent: (Double, Double)] = [.leftArrow: (-1, 0), .rightArrow: (1, 0), .upArrow: (0, -1), .downArrow: (0, 1)]
                aller(sens[touche.key] ?? (0, 0))
                return .handled
            }
    }

    /// La voisine la plus proche dans la direction demandée.
    private func aller(_ sens: (Double, Double)) {
        guard let ici = plan.cadres[active] else { return }
        let notes = plan.cadres.compactMap { rang, c -> (Int, Double)? in
            let dx = c.midX - ici.midX, dy = c.midY - ici.midY, long = dx * sens.0 + dy * sens.1
            return long > 1 ? (rang, long + 3 * abs(dx * sens.1 + dy * sens.0)) : nil
        }
        if let mieux = notes.min(by: { $0.1 < $1.1 }) { active = mieux.0 }
    }

    /// Cœur presque blanc, bord ambré : la couleur de la lampe.
    fileprivate var teinte: Color { accent.mix(with: Color(red: 1, green: 0.541, blue: 0.169), by: 0.22, in: .device) }
}

extension View {
    func lumiereDuVoisin(active: Binding<Int>, arrondi: CGFloat = 14) -> some View {
        modifier(LumiereDuVoisin(active: active, arrondi: arrondi))
    }
    /// Seize tuiles au plus par conteneur. Leur contenu peut lire `\.partDeLumiere` (0 éteinte, 1 allumée).
    func tuileEclairee(_ rang: Int, arrondi: CGFloat = 14) -> some View {
        modifier(TuileEclairee(rang: rang, arrondi: arrondi))
    }
}

extension EnvironmentValues {
    /// La part de lampe que porte la tuile, de 0 à 1.
    @Entry var partDeLumiere = 0.0
    @Entry fileprivate var parts: [Int: Double] = [:]
    @Entry fileprivate var teinteVoisin = Color.orange
}

@Observable @MainActor private final class PlanVoisins {
    nonisolated static let repere = "shadex.voisins"
    var cadres: [Int: CGRect] = [:]
}

private struct TuileEclairee: ViewModifier {
    var rang: Int, arrondi: CGFloat
    @Environment(PlanVoisins.self) private var plan: PlanVoisins?
    @Environment(\.parts) private var parts
    @Environment(\.teinteVoisin) private var teinte

    func body(content: Content) -> some View {
        let part = parts[rang] ?? 0
        content
            .environment(\.partDeLumiere, part)
            .background {
                let coeur = teinte.mix(with: Color(red: 1, green: 0.965, blue: 0.886), by: 0.58, in: .device)
                RoundedRectangle(cornerRadius: arrondi)
                    .fill(EllipticalGradient(colors: [coeur, teinte], center: UnitPoint(x: 0.5, y: 0.46), endRadiusFraction: 1))
                    .opacity(part)
            }
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .named(PlanVoisins.repere)) } action: { plan?.cadres[rang] = $0 }
            .onDisappear { plan?.cadres[rang] = nil }
    }
}

/// Le calque de lumière. La lampe passe d'une tuile à l'autre : à mi-chemin, deux tuiles bien allumées plutôt que ternes.
private struct Eclairage: ViewModifier, @preconcurrency Animatable {
    var x: CGFloat, y: CGFloat
    var reglages: LumiereDuVoisin, cadres: [Int: CGRect]
    @Environment(\.colorScheme) private var theme
    @Environment(\.displayScale) private var echelle
    var animatableData: AnimatablePair<CGFloat, CGFloat> { get { .init(x, y) } set { (x, y) = (newValue.first, newValue.second) } }

    func body(content: Content) -> some View {
        let parts = cadres.mapValues { sin(max(0, 1 - eloignement($0, $0.width * 1.15, $0.height * 1.15)) * .pi / 2) }
        let proches = cadres.sorted { eloignement($0.value) < eloignement($1.value) }.prefix(16)
        let boites = proches.flatMap { boite($0.value) }
        let m = reglages.debord
        content
            .environment(\.parts, parts)
            .environment(\.teinteVoisin, reglages.teinte)
            .overlay {
                if let c = proches.first?.value {
                    GeometryReader { g in
                        Rectangle().colorEffect(ShaderLibrary.shadexVoisin(
                            .float2(g.size), .float2(m), .float(1 / echelle),
                            .floatArray(boites),
                            .floatArray(proches.map { Float(parts[$0.key] ?? 0) }),
                            .float4(x + m.width, y + m.height, c.width / 2, c.height / 2),
                            .float(reglages.arrondi), .float(min(max(c.height * 0.035, 1.1), 4)),
                            .float(reglages.portee), .float(reglages.force), .float(reglages.ombre),
                            .float(theme == .dark ? 0 : 1), .color(reglages.teinte)))
                    }
                    .padding(.horizontal, -m.width).padding(.vertical, -m.height)
                    .allowsHitTesting(false).accessibilityHidden(true)
                }
            }
    }

    private func eloignement(_ c: CGRect, _ l: CGFloat = 1, _ h: CGFloat = 1) -> Double { hypot((x - c.midX) / l, (y - c.midY) / h) }
    private func boite(_ c: CGRect) -> [Float] {
        [Float(c.midX + reglages.debord.width), Float(c.midY + reglages.debord.height), Float(c.width / 2), Float(c.height / 2)]
    }
}

/// Départ franc, arrivée posée.
private struct TrajetLampe: CustomAnimation {
    var duree: Double

    func animate<V: VectorArithmetic>(value: V, time: TimeInterval, context: inout AnimationContext<V>) -> V? {
        let a = time / duree
        return a >= 1 ? nil : value.scaled(by: a < 0.32 ? pow(a / 0.32, 2) * 0.3 : 1 - 0.7 * pow((1 - a) / 0.68, 2.6))
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var active = 4

    var body: some View {
        LazyVGrid(columns: Array(repeating: GridItem(.fixed(108), spacing: 19), count: 3), spacing: 19) {
            ForEach(0..<9) { i in
                Button { active = i } label: {
                    EssaiLignes(longueurs: [[46, 28], [34, 24], [52, 30], [38, 26], [48, 30], [40, 22], [54, 32], [44, 26], [36, 24]][i])
                        .frame(width: 108, height: 82, alignment: .bottomLeading)
                        .tuileEclairee(i, arrondi: 12.4)
                        .background(theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 12.4))
                        .background {
                            // la tranche, sous la face
                            RoundedRectangle(cornerRadius: 12.4)
                                .fill(theme == .dark ? Color(red: 0.085, green: 0.085, blue: 0.095) : Color(red: 0.833, green: 0.798, blue: 0.725)).offset(y: 3.2)
                        }
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Tuile \(i + 1)")
                .accessibilityAddTraits(i == active ? .isSelected : [])
            }
        }
        .fixedSize()
        .lumiereDuVoisin(active: $active, arrondi: 12.4)
    }
}

private struct EssaiLignes: View {
    var longueurs: [CGFloat]
    @Environment(\.partDeLumiere) private var part

    var body: some View {
        VStack(alignment: .leading, spacing: 7) {
            Capsule().frame(width: longueurs[0], height: 6.4).opacity(0.5 + 0.35 * part)
            Capsule().frame(width: longueurs[1], height: 6.4).opacity(0.28 + 0.3 * part)
        }
        .foregroundStyle(Color.gray.mix(with: Color(red: 0.11, green: 0.09, blue: 0.05), by: part))
        .padding([.leading, .bottom], 14.4)
    }
}

#Preview { Essai() }
