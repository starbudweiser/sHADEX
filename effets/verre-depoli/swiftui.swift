import SwiftUI

/// Verre dépoli flottant (sHADEX)
/// Une petite palette posée sur une image, une vidéo ou une carte laisse deviner, adouci, ce qu'elle recouvre.
/// Le contenu recouvert est dessiné une seconde fois, flouté, sous la palette : à réserver aux petites surfaces.
struct VerreDepoli<Palette: View>: ViewModifier {
    var alignement: Alignment = .center
    var marge: CGFloat = 16
    var arrondi: CGFloat = 24
    var fond = AnyShapeStyle(.background)
    var flou: Double = 20 // sx:flou
    var teinte: Double = 55 // sx:teinte
    var saturation: Double = 1.4 // sx:saturation
    var derive: Double = 8 // sx:derive
    @ViewBuilder var palette: Palette

    @Environment(\.accessibilityReduceMotion) private var calme
    @Environment(\.accessibilityReduceTransparency) private var plein
    @State private var zone = CGSize(width: 1, height: 1)
    @State private var taille = CGSize.zero
    @State private var glisse = CGSize.zero
    @State private var arrivee = false

    func body(content: Content) -> some View {
        content
            .overlay {
                if !plein {
                    content
                        .blur(radius: flou, opaque: true)
                        .saturation(saturation)
                        .mask(alignment: alignement) { flottant(forme.frame(width: taille.width, height: taille.height)) }
                        .shadow(color: .black.opacity(0.2), radius: 17, y: 14)
                        .opacity(arrivee ? 1 : 0)
                        .allowsHitTesting(false)
                        .accessibilityHidden(true)
                }
            }
            .overlay(alignment: alignement) {
                flottant(
                    palette
                        .onGeometryChange(for: CGSize.self) { $0.size } action: { taille = $0 }
                        .background { verre }
                )
                .opacity(arrivee ? 1 : 0)
            }
            .onGeometryChange(for: CGSize.self) { $0.size } action: { zone = $0 }
            .onContinuousHover { suivre($0) }
            .onAppear { withAnimation(calme ? nil : .timingCurve(0.2, 0.85, 0.25, 1, duration: 0.6)) { arrivee = true } }
    }

    private var forme: RoundedRectangle { RoundedRectangle(cornerRadius: arrondi, style: .continuous) }

    /// La teinte, l'arête claire du haut et le liseré ; un fond plein remplace le verre si l'utilisateur refuse la transparence.
    private var verre: some View {
        forme.fill(fond.opacity(plein ? 1 : teinte / 100))
            .shadow(color: .black.opacity(plein ? 0.2 : 0), radius: 17, y: 14)
            .overlay { forme.strokeBorder(LinearGradient(colors: [.white.opacity(0.2), .clear], startPoint: .top, endPoint: UnitPoint(x: 0.5, y: 0.3))) }
            .overlay { forme.inset(by: -0.5).stroke(.primary.opacity(0.1)) }
    }

    /// Même arrivée et même glissement pour la palette et pour la fenêtre découpée dans le flou.
    private func flottant(_ vue: some View) -> some View {
        vue
            .scaleEffect(arrivee || calme ? 1 : 0.98)
            .offset(x: glisse.width, y: glisse.height + (arrivee || calme ? 0 : 10))
            .padding(marge)
    }

    private func suivre(_ phase: HoverPhase) {
        guard !calme else { return }
        withAnimation(.timingCurve(0.2, 0.8, 0.2, 1, duration: 0.6)) {
            switch phase {
            case .active(let p): glisse = CGSize(width: (p.x / zone.width - 0.5) * 2 * derive, height: (p.y / zone.height - 0.5) * 2 * derive)
            case .ended: glisse = .zero
            }
        }
    }
}

extension View {
    /// Pose une palette de verre sur cette vue.
    func verreDepoli<P: View>(alignement: Alignment = .center, arrondi: CGFloat = 24, fond: some ShapeStyle = .background, @ViewBuilder palette: () -> P) -> some View {
        modifier(VerreDepoli(alignement: alignement, arrondi: arrondi, fond: AnyShapeStyle(fond), palette: palette))
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme

    var body: some View {
        EssaiPaysage()
            .verreDepoli(fond: theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89)) {
                HStack(spacing: 30) {
                    ForEach(["backward.fill", "play.fill", "forward.fill"], id: \.self) { nom in
                        Button {} label: { Image(systemName: nom).font(.system(size: 24)).frame(width: 40, height: 40).contentShape(Rectangle()) }
                            .buttonStyle(.plain)
                            .accessibilityLabel(["backward.fill": "Précédent", "play.fill": "Lecture"][nom] ?? "Suivant")
                    }
                }
                .foregroundStyle(.primary.opacity(0.8))
                .frame(width: 300, height: 96)
            }
            .clipShape(.rect(cornerRadius: 18))
            .padding(28)
    }
}

/// Paysage dessiné, à la place d'une photo.
private struct EssaiPaysage: View {
    var body: some View {
        Canvas { dessin, t in
            dessin.fill(Path(CGRect(origin: .zero, size: t)), with: .linearGradient(Gradient(colors: [Color(hue: 0.95, saturation: 0.45, brightness: 0.45), Color(hue: 0.1, saturation: 0.5, brightness: 1)]), startPoint: .zero, endPoint: CGPoint(x: 0, y: t.height * 0.7)))
            dessin.fill(Path(ellipseIn: CGRect(x: t.width * 0.6, y: t.height * 0.2, width: 90, height: 90)), with: .color(Color(red: 1, green: 0.93, blue: 0.75)))
            for k in 0..<5 {
                let n = Double(k)
                var crete = Path()
                crete.move(to: CGPoint(x: 0, y: t.height))
                for x in stride(from: 0, through: t.width + 4, by: 4) {
                    let u: Double = x / t.width
                    let onde: Double = 0.07 * sin(u * (6 + n * 2) + n * 2) + 0.025 * sin(u * 23 + n)
                    crete.addLine(to: CGPoint(x: x, y: t.height * (0.38 + 0.13 * n + onde)))
                }
                crete.addLine(to: CGPoint(x: t.width + 4, y: t.height))
                dessin.fill(crete, with: .color(Color(hue: [0.98, 0.04, 0.09, 0.2, 0.32][k], saturation: 0.45, brightness: 0.75 - 0.13 * n)))
            }
        }
    }
}

#Preview { Essai() }
