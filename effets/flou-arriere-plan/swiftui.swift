import SwiftUI

/// Flou derrière les panneaux (sHADEX)
/// L'appli passe au second plan quand un panneau s'ouvre, sans voile noir.
struct FlouDerriere: ViewModifier {
    var ouvert: Bool
    var flou: Double = 1 // sx:flou
    var lumiereSombre: Double = 0.82 // sx:lumiere
    var lumiereClaire: Double = 0.9 // sx:lumiereClair
    var saturation: Double = 1 // sx:saturation
    var duree: Double = 0.28 // sx:duree

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        content
            .blur(radius: ouvert ? flou : 0)
            .colorMultiply(Color(white: ouvert ? lumiere : 1))
            .saturation(ouvert ? saturation : 1)
            .animation(calme ? nil : .easeInOut(duration: duree), value: ouvert)
    }

    private var lumiere: Double { theme == .dark ? lumiereSombre : lumiereClaire }
}

extension View {
    func flouDerriere(_ ouvert: Bool) -> some View {
        modifier(FlouDerriere(ouvert: ouvert))
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var ouvert = false

    var body: some View {
        ZStack {
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 14), count: 3), spacing: 14) {
                ForEach(0..<6) { i in
                    RoundedRectangle(cornerRadius: 10)
                        .fill(Color(hue: 0.06 + Double(i) * 0.03, saturation: 0.35, brightness: 0.62))
                        .frame(height: 120)
                }
            }
            .padding(24)
            .flouDerriere(ouvert)

            if ouvert {
                RoundedRectangle(cornerRadius: 16)
                    .fill(.background)
                    .frame(width: 280, height: 130)
                    .shadow(color: .black.opacity(0.3), radius: 24, y: 10)
                    .transition(.move(edge: .bottom).combined(with: .opacity))
            }
        }
        .contentShape(Rectangle())
        .onTapGesture { withAnimation(.spring(duration: 0.4, bounce: 0.15)) { ouvert.toggle() } }
    }
}

#Preview { Essai() }
