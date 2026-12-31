import SwiftUI

/// En-tête condensé (sHADEX)
/// L'en-tête se réduit en douceur quand on fait défiler ; le contenu reste à son ras.
struct EnteteCondense<Entete: View>: ViewModifier {
    var reduction: Double = 0.38 // sx:reduction
    var ombre: Double = 0.24 // sx:ombre
    var lissage: Double = 0.16 // sx:lissage/1000
    @ViewBuilder var entete: Entete

    @State private var progres = 0.0
    @Environment(\.accessibilityReduceMotion) private var calme

    init(@ViewBuilder entete: () -> Entete) { self.entete = entete() }

    func body(content: Content) -> some View {
        let echelle = 1 - progres * reduction
        content
            // la course vaut exactement la hauteur perdue
            .onScrollGeometryChange(for: Double.self) { g in
                let course = g.contentInsets.top * reduction
                let p = course > 0 ? min(1, max(0, (g.contentOffset.y + g.contentInsets.top) / course)) : 0
                return calme ? (p > 0.5 ? 1 : 0) : p
            } action: { _, p in
                progres = p
            }
            .safeAreaInset(edge: .top, spacing: 0) {
                entete
                    .environment(\.condensation, progres)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .scaleEffect(echelle, anchor: .topLeading)
                    .background {
                        Rectangle().fill(.background)
                            .overlay(alignment: .bottom) { Rectangle().fill(.primary.opacity(0.1)).frame(height: 1) }
                            .overlay(alignment: .bottom) {
                                LinearGradient(colors: [.black.opacity(ombre), .clear], startPoint: .top, endPoint: .bottom)
                                    .frame(height: 14)
                                    .offset(y: 14)
                                    .opacity(progres)
                            }
                            .scaleEffect(y: echelle, anchor: .top)
                            .allowsHitTesting(false)
                    }
                    .animation(calme || lissage == 0 ? nil : .easeOut(duration: lissage), value: progres)
            }
    }
}

extension EnvironmentValues {
    /// Avancement de la réduction : 0 en grand, 1 en petit.
    @Entry var condensation = 0.0
}

extension View {
    /// À poser sur une ScrollView ou une List. Le fond suit .backgroundStyle().
    func enteteCondense(@ViewBuilder _ entete: () -> some View) -> some View {
        modifier(EnteteCondense(entete: entete))
    }

    /// Dans l'en-tête : ce qui s'efface quand il se réduit (sous-titre, boutons secondaires).
    func detailEntete() -> some View {
        modifier(DetailEntete())
    }
}

private struct DetailEntete: ViewModifier {
    @Environment(\.condensation) private var progres

    func body(content: Content) -> some View {
        content.opacity(1 - progres).accessibilityHidden(progres == 1)
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var position = ScrollPosition(edge: .top)
    @State private var reduit = false
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    private let lignes = ["Départ à l'aube, sac léger", "Sentier balisé jusqu'au col", "Pause près de la cascade", "Vue sur les trois sommets", "Descente par la forêt", "Baignade au lac", "Retour par la crête", "Repas au refuge", "Carte et boussole", "Prévoir une veste"]

    var body: some View {
        let sombre = theme == .dark
        ScrollView {
            VStack(spacing: 0) {
                ForEach(lignes, id: \.self) { ligne in
                    Text(ligne)
                        .foregroundStyle(.secondary)
                        .frame(maxWidth: .infinity, minHeight: 50, alignment: .leading)
                        .padding(.horizontal, 20)
                        .overlay(alignment: .bottom) { Rectangle().fill(.primary.opacity(0.1)).frame(height: 1) }
                }
            }
        }
        .scrollIndicators(.hidden)
        .scrollPosition($position)
        .enteteCondense {
            HStack(spacing: 20) {
                EssaiPhoto().frame(width: 132, height: 88).clipShape(.rect(cornerRadius: 7))
                VStack(alignment: .leading, spacing: 8) {
                    Text("Lac de montagne").font(.title.bold())
                    Text("Randonnée de deux jours").foregroundStyle(.secondary).detailEntete()
                }
            }
            .padding(20)
        }
        .backgroundStyle(sombre ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89))
        .frame(width: 460, height: 330)
        .background(sombre ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89))
        .clipShape(.rect(cornerRadius: 12))
        .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(.primary.opacity(0.1)))
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        .onTapGesture {
            reduit.toggle()
            withAnimation(calme ? nil : .easeInOut(duration: 0.4)) { position.scrollTo(y: reduit ? 78 : 0) }
        }
    }
}

/// Petit paysage dessiné, à la place d'une photo.
private struct EssaiPhoto: View {
    var body: some View {
        Canvas { dessin, t in
            func ton(_ s: Double, _ l: Double) -> Color { Color(hue: 0.06, saturation: s, brightness: l) }
            dessin.fill(Path(CGRect(origin: .zero, size: t)), with: .linearGradient(Gradient(colors: [ton(0.35, 0.5), ton(0.3, 0.9)]), startPoint: .zero, endPoint: CGPoint(x: 0, y: t.height)))
            for (k, haut) in [0.35, 0.55, 0.78].enumerated() {
                var p = Path()
                p.move(to: CGPoint(x: 0, y: t.height))
                for x in stride(from: 0.0, through: 1, by: 0.05) {
                    p.addLine(to: CGPoint(x: x * t.width, y: t.height * (haut + 0.13 * sin(x * 7 + Double(k * 2)))))
                }
                p.addLine(to: CGPoint(x: t.width, y: t.height))
                dessin.fill(p, with: .color(ton(0.5, 0.5 - 0.15 * Double(k))))
            }
        }
    }
}

#Preview { Essai() }
