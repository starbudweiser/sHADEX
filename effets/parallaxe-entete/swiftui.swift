import SwiftUI

/// En-tête en profondeur (sHADEX)
/// Au défilement, les plans d'une bannière glissent à des vitesses différentes : le fond s'attarde, l'avant part avec le texte.
struct EnteteParallaxe: ViewModifier {
    var voile: Double = 0.35 // sx:voile

    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        let perte = calme ? 0 : voile
        content
            .clipped()
            .visualEffect { vue, geo in vue.opacity(1 - defile(geo) / max(geo.size.height, 1) * perte) }
    }
}

struct CoucheParallaxe: ViewModifier {
    var lenteur: Double // de 0 (suit la page) à 1 (reste en arrière)
    var profondeur: Double = 0.6 // sx:profondeur
    var zoom: Double = 0.06 // sx:zoom

    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        let retard = calme ? 0 : lenteur * profondeur
        let grossit = calme ? 0 : zoom
        content
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .visualEffect { vue, geo in
                let y = defile(geo)
                return vue
                    .scaleEffect(1 + y / max(geo.size.height, 1) * grossit)
                    .offset(y: y * retard)
            }
    }
}

/// Points déjà défilés, de 0 à la hauteur de la bannière ; lu à l'affichage, sans repasser par l'état.
private nonisolated func defile(_ geo: GeometryProxy) -> Double {
    min(max(-geo.frame(in: .scrollView).minY, 0), geo.size.height)
}

extension View {
    /// Sur la bannière, placée en haut d'un ScrollView et de hauteur fixée.
    func enteteParallaxe() -> some View { modifier(EnteteParallaxe()) }

    /// Sur chaque plan de la bannière : il en prend toute la surface. Lenteur de 0 à 1.
    func coucheParallaxe(_ lenteur: Double) -> some View { modifier(CoucheParallaxe(lenteur: lenteur)) }
}

// MARK: - Essai

struct Essai: View {
    var demo: Double = 1.6 // sx:demo

    @State private var position = ScrollPosition(edge: .top)
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 0) {
                ZStack {
                    EssaiCrete(crete: [0.55, 0.3, 0.45, 0.2, 0.42, 0.34, 0.5], teinte: 0.045, lumiere: 0.42)
                        .background(LinearGradient(colors: [Color(hue: 0.07, saturation: 0.35, brightness: 0.45), Color(hue: 0.07, saturation: 0.5, brightness: 0.95)], startPoint: .top, endPoint: .center))
                        .coucheParallaxe(0.9)
                    EssaiCrete(crete: [0.78, 0.66, 0.8, 0.7, 0.84, 0.68, 0.74], teinte: 0.06, lumiere: 0.2)
                        .coucheParallaxe(0.4)
                }
                .frame(height: 200)
                .enteteParallaxe()

                VStack(alignment: .leading, spacing: 20) {
                    Text("Vallée du soir").font(.title2.weight(.semibold))
                    ForEach([1, 1, 0.62, 1, 1, 0.62], id: \.self) { l in
                        Capsule().fill(.primary.opacity(0.16)).frame(width: 380 * l, height: 10)
                    }
                }
                .padding(28)
            }
        }
        .scrollIndicators(.hidden)
        .scrollPosition($position)
        .frame(width: 440, height: 312)
        .background(theme == .dark ? Color(white: 0.112) : Color(red: 0.969, green: 0.945, blue: 0.89))
        .clipShape(.rect(cornerRadius: 12))
        .overlay { RoundedRectangle(cornerRadius: 12).stroke(.primary.opacity(0.1)) }
        .onTapGesture(perform: allerRetour)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }

    /// Un aller et retour, une fois ; le défilement à la main marche aussi.
    private func allerRetour() {
        guard !calme else { return }
        withAnimation(.easeInOut(duration: demo / 2)) { position.scrollTo(y: 160) }
        Task {
            try? await Task.sleep(for: .seconds(demo / 2))
            withAnimation(.easeInOut(duration: demo / 2)) { position.scrollTo(y: 0) }
        }
    }
}

/// Une ligne de crête, à la place de vos images détourées.
private struct EssaiCrete: View {
    var crete: [Double], teinte: Double, lumiere: Double

    var body: some View {
        GeometryReader { geo in
            Path { p in
                p.move(to: CGPoint(x: 0, y: geo.size.height))
                for (i, y) in crete.enumerated() { p.addLine(to: CGPoint(x: geo.size.width * Double(i) / Double(crete.count - 1), y: geo.size.height * y)) }
                p.addLine(to: CGPoint(x: geo.size.width, y: geo.size.height))
            }
            .fill(LinearGradient(colors: [Color(hue: teinte, saturation: 0.35, brightness: lumiere), Color(hue: teinte, saturation: 0.35, brightness: lumiere * 0.6)], startPoint: .top, endPoint: .bottom))
        }
    }
}

#Preview { Essai() }
