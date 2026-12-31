import SwiftUI

/// Bords de défilement (sHADEX)
/// Une ombre discrète en haut ou en bas tant que le contenu continue de ce côté.
struct BordsDeDefilement: ViewModifier {
    var hauteur: Double = 22 // sx:hauteur
    var force: Double = 0.28 // sx:force
    var distance: Double = 24 // sx:distance

    @State private var bords = Bords()
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        content
            .onScrollGeometryChange(for: Bords.self) { g in
                let haut = g.contentOffset.y + g.contentInsets.top
                let reste = g.contentSize.height + g.contentInsets.bottom - g.containerSize.height - g.contentOffset.y
                // un reste inférieur au point vient des arrondis : on est au bout
                return Bords(haut: min(1, max(0, haut / distance)), bas: reste < 1 ? 0 : min(1, reste / distance))
            } action: { _, nouveaux in
                bords = nouveaux
            }
            .overlay(alignment: .top) { ombre(bords.haut, depuis: .top) }
            .overlay(alignment: .bottom) { ombre(bords.bas, depuis: .bottom) }
    }

    private func ombre(_ opacite: Double, depuis bord: UnitPoint) -> some View {
        LinearGradient(colors: [.black.opacity(force), .clear], startPoint: bord, endPoint: bord == .top ? .bottom : .top)
            .frame(height: hauteur)
            .overlay(alignment: bord == .top ? .top : .bottom) { Rectangle().fill(.primary.opacity(0.2)).frame(height: 1) }
            .opacity(opacite)
            .animation(calme ? nil : .timingCurve(0.25, 0.1, 0.25, 1, duration: 0.18), value: opacite)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }

    private struct Bords: Equatable {
        var haut = 0.0
        var bas = 0.0
    }
}

extension View {
    /// À poser sur une ScrollView ou une List verticale.
    func bordsDeDefilement() -> some View {
        modifier(BordsDeDefilement())
    }
}

// MARK: - Essai

struct Essai: View {
    /// 6 lignes de 88 points dans une zone de 320 : la course fait 208 points.
    @State private var position = ScrollPosition(y: 208 * 0.45)
    @State private var haut = 208 * 0.45
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        ScrollView {
            VStack(spacing: 0) { ForEach(0..<6) { EssaiLigne(rang: $0) } }
        }
        .scrollIndicators(.hidden)
        .scrollPosition($position)
        .bordsDeDefilement()
        .frame(width: 440, height: 320)
        .background(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89))
        .clipShape(.rect(cornerRadius: 12))
        .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(.primary.opacity(0.1)))
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        .onTapGesture {
            // un clic descend d'une demi-course, puis revient en haut
            haut = haut >= 206 ? 0 : min(208, haut + 208 * 0.55)
            withAnimation(calme ? nil : .easeInOut(duration: 0.4)) { position.scrollTo(y: haut) }
        }
    }
}

private struct EssaiLigne: View {
    let rang: Int

    var body: some View {
        HStack(spacing: 16) {
            EssaiPhoto(rang: rang).frame(width: 84, height: 60).clipShape(.rect(cornerRadius: 5))
            VStack(alignment: .leading, spacing: 6) {
                Text(["Lac de montagne", "Place du village", "Sentier en forêt", "Salon d'hiver", "Vase et fruits", "Dunes au soir"][rang]).font(.headline)
                Text(["12 photos", "8 photos", "21 photos", "5 photos", "3 photos", "16 photos"][rang]).font(.subheadline).foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
        }
        .padding(.horizontal, 18)
        .frame(height: 88)
        .overlay(alignment: .bottom) { Rectangle().fill(.primary.opacity(0.1)).frame(height: 1) }
    }
}

/// Petit paysage dessiné, à la place d'une photo.
private struct EssaiPhoto: View {
    let rang: Int

    var body: some View {
        Canvas { dessin, t in
            let teinte = [0.05, 0.1, 0.27, 0.08, 0.02, 0.12][rang % 6]
            func ton(_ s: Double, _ l: Double) -> Color { Color(hue: teinte, saturation: s, brightness: l) }
            dessin.fill(Path(CGRect(origin: .zero, size: t)), with: .linearGradient(Gradient(colors: [ton(0.35, 0.5), ton(0.3, 0.9)]), startPoint: .zero, endPoint: CGPoint(x: 0, y: t.height)))
            for (k, haut) in [0.35, 0.55, 0.78].enumerated() {
                var p = Path()
                p.move(to: CGPoint(x: 0, y: t.height))
                for x in stride(from: 0.0, through: 1, by: 0.05) {
                    p.addLine(to: CGPoint(x: x * t.width, y: t.height * (haut + 0.13 * sin(x * 7 + Double(k * 2 + rang)))))
                }
                p.addLine(to: CGPoint(x: t.width, y: t.height))
                dessin.fill(p, with: .color(ton(0.5, 0.5 - 0.15 * Double(k))))
            }
        }
    }
}

#Preview { Essai() }
