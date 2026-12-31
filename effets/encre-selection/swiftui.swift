import SwiftUI

/// Encre de sélection (sHADEX)
/// Au choix d'une ligne, une onde mate part du point touché et la remplit ; l'ancienne sélection s'efface en fondu.
struct EncreSelection: ViewModifier {
    var choisie: Bool
    var arrondi: CGFloat = 12
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141)
    var duree: Double = 0.44 // sx:duree/1000
    var force: Double = 0.55 // sx:force
    var sortie: Double = 0.22 // sx:sortie/1000
    var choisir: () -> Void

    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var touche: CGPoint?
    @State private var posee = false

    func body(content: Content) -> some View {
        content
            .background {
                ZStack {
                    if choisie {
                        // la sélection de départ est déjà pleine ; sans point touché (clavier, code), l'onde part du centre
                        OndeEncre(depart: touche, animation: posee && !calme ? .timingCurve(0.25, 0.7, 0.25, 1, duration: duree) : nil, couleur: couleur)
                            .opacity(force)
                            .transition(.asymmetric(insertion: .identity, removal: .opacity))
                    }
                }
                .animation(calme ? nil : .easeOut(duration: sortie), value: choisie)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .geometryGroup() // si la mise en page bouge en même temps, l'effet suit d'un bloc
            }
            .clipShape(.rect(cornerRadius: arrondi))
            .contentShape(.rect(cornerRadius: arrondi))
            .onTapGesture { point in prendre(point) }
            .focusable(interactions: .activate)
            .onKeyPress(.space) { prendre(nil); return .handled }
            .onAppear { posee = true }
            .accessibilityElement(children: .combine)
            .accessibilityAddTraits(choisie ? [.isButton, .isSelected] : .isButton)
            .accessibilityAction { prendre(nil) }
    }

    private func prendre(_ point: CGPoint?) {
        guard !choisie else { return }
        touche = point
        choisir()
    }
}

/// Le disque couvre toujours le coin le plus éloigné du point de départ.
private struct OndeEncre: View {
    let depart: CGPoint?
    let animation: Animation?
    let couleur: Color
    @State private var pleine = false

    var body: some View {
        GeometryReader { cadre in
            let t = cadre.size
            let p = depart ?? CGPoint(x: t.width / 2, y: t.height / 2)
            let rayon = hypot(max(p.x, t.width - p.x), max(p.y, t.height - p.y))
            Circle()
                .fill(couleur)
                .frame(width: rayon * 2, height: rayon * 2)
                .scaleEffect(pleine ? 1 : 0)
                .position(p)
        }
        .onAppear { withAnimation(animation) { pleine = true } }
    }
}

extension View {
    /// Rend la ligne actionnable et la remplit d'encre quand elle est choisie.
    func encreSelection(choisie: Bool, arrondi: CGFloat = 12, choisir: @escaping () -> Void) -> some View {
        modifier(EncreSelection(choisie: choisie, arrondi: arrondi, choisir: choisir))
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var choix = 0

    var body: some View {
        VStack(spacing: 10) {
            ForEach(0..<3) { i in
                HStack(spacing: 18) {
                    Circle().frame(width: 20, height: 20).opacity(0.65)
                    Capsule().frame(width: [214, 270, 172][i], height: 11).opacity(0.7)
                    Spacer(minLength: 0)
                }
                .foregroundStyle(theme == .dark ? Color(red: 0.894, green: 0.863, blue: 0.796) : Color(red: 0.169, green: 0.149, blue: 0.098))
                .padding(.horizontal, 22)
                .frame(height: 68)
                .encreSelection(choisie: choix == i) { choix = i }
                .background(theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 12))
                .accessibilityLabel("Ligne \(i + 1)")
            }
        }
        .frame(width: 392)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

#Preview { Essai() }
