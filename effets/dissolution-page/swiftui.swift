import SwiftUI

/// Fondu en bruit doux (sHADEX)
/// La page affichée fond en la suivante par petites nappes, à travers un bruit doux.
struct FonduEnBruit<Page: Hashable, Contenu: View>: View {
    /// La page à montrer ; en changer lance le fondu.
    var page: Page
    var duree: Double = 0.4 // sx:duree/1000
    var grain: Double = 90 // sx:grain
    var douceur: Double = 0.18 // sx:douceur
    @ViewBuilder var contenu: (Page) -> Contenu

    @State private var affichee: Page?
    @State private var sortante: Page?
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let ici = affichee ?? page
        ZStack {
            // l'identité suit la page : la vue sortante garde son état jusqu'au bout
            ForEach([ici] + (sortante.map { [$0] } ?? []), id: \.self) { p in
                let part = p == sortante
                contenu(p)
                    .mask {
                        if part {
                            DecoupeEnBruit(duree: duree, grain: grain, douceur: douceur) { if sortante == p { sortante = nil } }
                        } else {
                            Rectangle().padding(-200) // rien n'est rogné, ombres comprises
                        }
                    }
                    .zIndex(part ? 1 : 0)
                    .allowsHitTesting(!part)
                    .accessibilityHidden(part)
            }
        }
        .onChange(of: page) { ancienne, nouvelle in
            sortante = calme ? nil : affichee ?? ancienne
            affichee = nouvelle
        }
    }
}

/// Masque de la page sortante : il se perce dès qu'il apparaît, puis prévient qu'il a fini.
private struct DecoupeEnBruit: View {
    var duree: Double, grain: Double, douceur: Double
    var fini: () -> Void

    @State private var avancement = 0.0

    var body: some View {
        SeuilEnBruit(avancement: avancement, grain: grain, douceur: douceur)
            .onAppear {
                // cette courbe est exactement x²(3 − 2x)
                withAnimation(.timingCurve(1 / 3, 0, 2 / 3, 1, duration: duree)) { avancement = 1 } completion: { fini() }
            }
    }
}

private struct SeuilEnBruit: View, Animatable {
    var avancement: Double, grain: Double, douceur: Double

    nonisolated var animatableData: Double {
        get { avancement }
        set { avancement = newValue }
    }

    var body: some View {
        Rectangle().colorEffect(ShaderLibrary.shadexFondu(.float(avancement), .float(grain), .float(douceur)))
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var page = 0

    var body: some View {
        FonduEnBruit(page: page) { p in
            EssaiPaysage(teinte: p == 0 ? 0.06 : 0.11, nuit: p == 1)
                .clipShape(.rect(cornerRadius: 16))
                .overlay { RoundedRectangle(cornerRadius: 16).strokeBorder(.primary.opacity(0.2)) }
        }
        .frame(width: 420, height: 292)
        .contentShape(Rectangle())
        .onTapGesture { page = 1 - page }
        .accessibilityAddTraits(.isButton)
        .accessibilityLabel("Page suivante")
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

/// Un paysage dessiné, à la place de vos pages.
private struct EssaiPaysage: View {
    var teinte: Double, nuit: Bool

    var body: some View {
        Canvas { c, t in
            let ciel = Gradient(colors: [Color(hue: teinte, saturation: 0.4, brightness: nuit ? 0.12 : 0.5), Color(hue: teinte, saturation: 0.5, brightness: nuit ? 0.42 : 0.92)])
            c.fill(Path(CGRect(origin: .zero, size: t)), with: .linearGradient(ciel, startPoint: .zero, endPoint: CGPoint(x: 0, y: t.height * 0.7)))
            c.fill(Path(ellipseIn: CGRect(x: t.width * (nuit ? 0.72 : 0.2), y: t.height * 0.16, width: 44, height: 44)), with: .color(Color(red: 1, green: 0.93, blue: 0.8).opacity(0.9)))
            for (k, crete) in [[0.62, 0.36, 0.55, 0.26, 0.5, 0.4, 0.6], [0.82, 0.66, 0.76, 0.6, 0.74, 0.62, 0.78]].enumerated() {
                var p = Path()
                p.move(to: CGPoint(x: 0, y: t.height))
                for (i, y) in (nuit ? crete.reversed() : crete).enumerated() { p.addLine(to: CGPoint(x: t.width * Double(i) / 6, y: t.height * y)) }
                p.addLine(to: CGPoint(x: t.width, y: t.height))
                c.fill(p, with: .color(Color(hue: teinte, saturation: 0.35, brightness: (k == 0 ? 0.36 : 0.2) * (nuit ? 0.6 : 1))))
            }
        }
    }
}

#Preview { Essai() }
