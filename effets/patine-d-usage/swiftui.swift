import SwiftUI

/// Patine d'usage (sHADEX)
/// Style de bouton dont la surface mate se polit à chaque usage : on retrouve ses commandes habituelles d'un coup d'œil.
// À joindre au projet : swiftui.metal.
struct PatineUsage: ButtonStyle {
    var usage: Int // nombre d'usages, à conserver par commande (AppStorage, SwiftData…)
    var graine = 0.0 // une valeur par bouton : deux usures ne se ressemblent pas
    var face = Color.gray // couleur de la touche
    var rayon: CGFloat = 22
    var enfonce = false // force l'état enfoncé
    var vitesse: Double = 40 // sx:vitesse
    var eclat: Double = 1 // sx:eclat
    var grain: Double = 0.6 // sx:grain

    @Environment(\.lumierePatine) private var lumiere
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    func makeBody(configuration: Configuration) -> some View {
        let clair = theme == .light, bas = enfonce || configuration.isPressed
        let forme = RoundedRectangle(cornerRadius: rayon, style: .continuous)
        let ombre = clair ? Color(red: 0.33, green: 0.26, blue: 0.1) : .black
        // au-delà d'un certain usage, chaque clic compte de moins en moins
        let usure = 1 - exp(-2.4 * Double(usage) / vitesse)
        configuration.label
            .opacity(0.6 + 0.4 * min(1, usure * 1.4))
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background {
                forme.fill(face).modifier(SurfacePatine(
                    usure: usure, lumiere: calme ? .zero : lumiere, graine: 3.7 + graine * 11.3,
                    grain: grain * (clair ? 0.34 : 0.85), eclat: eclat * (clair ? 0.2 : 0.34), fond: clair ? 0.955 : 0.96, voile: clair ? 0.62 : 0.34))
            }
            .overlay {
                forme.strokeBorder(LinearGradient(stops: [
                    .init(color: .white.opacity(clair ? 0.5 : 0.1), location: 0.1), .init(color: .clear, location: 0.5),
                    .init(color: ombre.opacity(0.14), location: 0.9)], startPoint: .topLeading, endPoint: .bottomTrailing))
            }
            .background {
                forme.inset(by: -1).fill(ombre.opacity(0.3))
                    .offset(y: bas ? 0 : 2)
                    .shadow(color: ombre.opacity(clair ? 0.2 : 0.24), radius: bas ? 2.5 : 6, y: bas ? 2 : 7)
            }
            .offset(y: bas ? 2 : 0)
            .contentShape(forme)
            .animation(.easeOut(duration: 0.11), value: bas)
            .animation(calme ? nil : .smooth(duration: 0.3), value: usage)
            .animation(calme ? nil : .smooth(duration: 0.3), value: lumiere)
    }
}

/// à poser sur le conteneur des boutons : le reflet du poli suit le curseur
struct LumierePatine: ViewModifier {
    @State private var lumiere = CGPoint.zero
    @State private var taille = CGSize(width: 1, height: 1)

    func body(content: Content) -> some View {
        content
            .environment(\.lumierePatine, lumiere)
            .onGeometryChange(for: CGSize.self, of: \.size) { taille = $0 }
            .onContinuousHover { phase in
                if case .active(let p) = phase { lumiere = CGPoint(x: p.x / taille.width * 2 - 1, y: 1 - p.y / taille.height * 2) } else { lumiere = .zero }
            }
    }
}

extension View {
    func lumierePatine() -> some View { modifier(LumierePatine()) }
}

extension EnvironmentValues {
    @Entry fileprivate var lumierePatine = CGPoint.zero
}

/// l'usure et la lumière glissent d'une valeur à l'autre ; au repos, la surface n'est pas redessinée
private struct SurfacePatine: ViewModifier, Animatable {
    var usure: Double, lumiere: CGPoint
    var graine: Double, grain: Double, eclat: Double, fond: Double, voile: Double
    nonisolated var animatableData: AnimatablePair<Double, CGPoint.AnimatableData> {
        get { AnimatablePair(usure, lumiere.animatableData) }
        set { usure = newValue.first; lumiere.animatableData = newValue.second }
    }

    func body(content: Content) -> some View {
        content.colorEffect(ShaderLibrary.shadexPatine(
            .boundingRect, .float(usure), .float(graine), .float(grain), .float(eclat), .float(fond), .float(voile), .float2(lumiere)))
    }
}

// MARK: - Essai

struct Essai: View {
    private static let commandes = [
        ("Annuler", "arrow.uturn.backward", 0), ("Télécharger", "arrow.down.to.line", 72), ("Dupliquer", "square.on.square", 0),
        ("Rechercher", "magnifyingglass", 26), ("Modifier", "pencil", 0), ("Envoyer", "arrow.up.to.line", 12),
    ]
    @State private var usages = commandes.map(\.2)
    @State private var enfonce: Int?
    @State private var scenario: Task<Void, Never>?
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let sombre = theme == .dark
        LazyVGrid(columns: Array(repeating: GridItem(.fixed(122), spacing: 16), count: 3), spacing: 16) {
            ForEach(usages.indices, id: \.self) { i in
                Button { scenario?.cancel(); usages[i] += 1 } label: {
                    Image(systemName: Self.commandes[i].1).font(.system(size: 30, weight: .light))
                        .foregroundStyle(sombre ? Color(red: 0.95, green: 0.92, blue: 0.85) : Color(red: 0.11, green: 0.09, blue: 0.05))
                }
                .buttonStyle(PatineUsage(usage: usages[i], graine: Double(i), face: sombre ? Color(red: 0.173, green: 0.173, blue: 0.192) : Color(red: 0.827, green: 0.773, blue: 0.643), enfonce: enfonce == i))
                .accessibilityLabel(Self.commandes[i].0)
                .frame(height: 110)
            }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .lumierePatine()
        .overlay(alignment: .bottomTrailing) {
            Button("Rejouer", systemImage: "arrow.counterclockwise") { if !calme { scenario?.cancel(); scenario = Task { await jouer() } } }
                .labelStyle(.iconOnly).buttonStyle(.plain).foregroundStyle(.secondary).padding(18)
        }
    }

    /// les boutons repartent mats, puis des clics répétés les polissent jusqu'à leur usage
    private func jouer() async {
        let but = usages
        let clics = but.indices.filter { but[$0] > 0 }.sorted { but[$0] > but[$1] }.enumerated().flatMap { k, i in
            let n = max(2, Int((9 * (Double(but[i]) / Double(but.max()!)).squareRoot()).rounded()))
            return (1...n).map { (touche: i, usage: but[i] * $0 / n, a: 0.26 + (Double($0) - 0.5 + Double(k) * 0.23) / Double(n) * 1.9) }
        }.sorted { $0.a < $1.a }
        usages = but.map { _ in 0 }
        var t = 0.0
        for c in clics {
            try? await Task.sleep(for: .seconds(c.a - t))
            t = c.a
            if Task.isCancelled { usages = but; break }
            enfonce = c.touche
            usages[c.touche] = c.usage
            Task { try? await Task.sleep(for: .seconds(0.095)); if enfonce == c.touche { enfonce = nil } }
        }
    }
}

#Preview { Essai() }
