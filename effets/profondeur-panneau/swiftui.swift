import SwiftUI

/// Profondeur derrière les panneaux (sHADEX)
/// Le panneau monte en léger rebond, son bord haut s'éclaire un instant et l'appli recule d'un cheveu derrière lui.
struct ProfondeurPanneau<Panneau: View>: ViewModifier {
    var ouvert: Bool
    var arrondi: CGFloat = 12
    var recul: Double = 0.985 // sx:recul
    var duree: Double = 0.62 // sx:duree
    var rebond: Double = 0.2 // sx:rebond
    var bord = true // sx:bord
    var lueur: Double = 0.09 // sx:lueur
    @ViewBuilder var panneau: Panneau

    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        content
            .scaleEffect(ouvert && !calme ? recul : 1, anchor: .top)
            .animation(calme ? nil : .timingCurve(0.2, 0.9, 0.25, 1, duration: 0.5), value: ouvert)
            .accessibilityHidden(ouvert)
            .overlay {
                ZStack {
                    if ouvert {
                        habille
                            .frame(maxWidth: .infinity, maxHeight: .infinity)
                            .transition(calme ? .opacity : .move(edge: .bottom))
                    }
                }
                .animation(arrivee, value: ouvert)
            }
    }

    /// Le deuxième point de la courbe dépasse 1 : c'est lui qui donne le rebond.
    private var arrivee: Animation {
        calme ? .timingCurve(0.25, 0.1, 0.25, 1, duration: 0.15) : .timingCurve(0.17, 1 + rebond, 0.32, 1, duration: duree)
    }

    private var forme: RoundedRectangle { RoundedRectangle(cornerRadius: arrondi, style: .continuous) }

    private var habille: some View {
        panneau
            .overlay(alignment: .top) { if bord { BordEclaire(lueur: calme ? 0 : lueur) } }
            .clipShape(forme)
            .background {
                forme.fill(.background)
                    .shadow(color: .black.opacity(0.25), radius: 9, y: 6)
                    .shadow(color: .black.opacity(0.42), radius: 35, y: 28)
            }
            .overlay { forme.inset(by: -0.5).stroke(.primary.opacity(0.12), lineWidth: 1) }
    }
}

/// Un filet clair sur l'arête, et une lueur chaude qui passe une seule fois à l'arrivée.
private struct BordEclaire: View {
    var lueur: Double
    @State private var arrive = false

    var body: some View {
        let clair = Color(red: 1, green: 0.925, blue: 0.804).opacity(0.32)
        ZStack(alignment: .top) {
            KeyframeAnimator(initialValue: 0.0, trigger: arrive) { force in
                LinearGradient(colors: [Color(red: 0.961, green: 0.62, blue: 0.043).opacity(lueur), .clear], startPoint: .top, endPoint: .bottom)
                    .frame(height: 110)
                    .opacity(force)
            } keyframes: { _ in
                LinearKeyframe(0, duration: 0.3)
                LinearKeyframe(1, duration: 0.26, timingCurve: .easeOut)
                LinearKeyframe(0, duration: 1.04, timingCurve: .easeOut)
            }
            LinearGradient(stops: [.init(color: .clear, location: 0.08), .init(color: clair, location: 0.33), .init(color: clair, location: 0.67), .init(color: .clear, location: 0.92)], startPoint: .leading, endPoint: .trailing)
                .frame(height: 1)
        }
        .allowsHitTesting(false)
        .onAppear { arrive = true }
    }
}

extension View {
    /// Pose un panneau devant cette vue ; elle recule tant qu'il est ouvert.
    func profondeurPanneau<P: View>(_ ouvert: Bool, @ViewBuilder panneau: () -> P) -> some View {
        modifier(ProfondeurPanneau(ouvert: ouvert, panneau: panneau))
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var ouvert = false

    var body: some View {
        VStack(spacing: 16) {
            ForEach(0..<2) { rang in
                HStack(spacing: 16) { ForEach(0..<3) { EssaiPaysage(ton: 0.01 + Double(rang * 3 + $0) * 0.028).clipShape(.rect(cornerRadius: 8)) } }
            }
        }
        .padding(28)
        .profondeurPanneau(ouvert) {
            VStack(alignment: .leading, spacing: 11) {
                ForEach(0..<3) { ligne($0 == 1 ? 0.6 : 1) }
                RoundedRectangle(cornerRadius: 8).fill(Color(red: 0.984, green: 0.749, blue: 0.141))
                    .frame(width: 130, height: 26).frame(maxWidth: .infinity, alignment: .trailing)
            }
            .padding(22)
            .background(theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89))
            .frame(width: 320)
        }
        .clipped()
        .contentShape(Rectangle())
        .onTapGesture { ouvert.toggle() }
        .accessibilityAction(named: ouvert ? "Fermer le panneau" : "Ouvrir le panneau") { ouvert.toggle() }
    }

    private func ligne(_ part: Double) -> some View {
        Capsule().fill(.primary.opacity(0.18)).frame(width: 276 * part, height: 9)
    }
}

/// Paysage dessiné, à la place d'une photo.
private struct EssaiPaysage: View {
    var ton: Double

    var body: some View {
        Canvas { dessin, t in
            let ciel = Gradient(colors: [Color(hue: ton, saturation: 0.4, brightness: 0.5), Color(hue: ton + 0.05, saturation: 0.3, brightness: 0.95)])
            dessin.fill(Path(CGRect(origin: .zero, size: t)), with: .linearGradient(ciel, startPoint: .zero, endPoint: CGPoint(x: 0, y: t.height)))
            for k in 0..<4 {
                let n = Double(k)
                var crete = Path()
                crete.move(to: CGPoint(x: 0, y: t.height))
                for x in stride(from: 0, through: t.width + 4, by: 4) {
                    let u: Double = x / t.width
                    let onde: Double = 0.06 * sin(u * (6 + n * 2) + n * 2 + ton * 40) + 0.025 * sin(u * 23 + n)
                    crete.addLine(to: CGPoint(x: x, y: t.height * (0.42 + 0.15 * n + onde)))
                }
                crete.addLine(to: CGPoint(x: t.width + 4, y: t.height))
                dessin.fill(crete, with: .color(Color(hue: ton + 0.03, saturation: 0.35 + 0.07 * n, brightness: 0.62 - 0.14 * n)))
            }
        }
    }
}

#Preview { Essai() }
