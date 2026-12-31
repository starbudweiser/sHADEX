import SwiftUI

/// Halo de saisie (sHADEX)
/// Une lueur douce se pose autour du champ qui reçoit la saisie en se resserrant un peu, puis s'efface.
struct HaloChamp: ViewModifier {
    var actif: Bool
    var arrondi: CGFloat = 12
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141)
    var etendue: Double = 22 // sx:etendue
    var force: Double = 45 // sx:force
    var duree: Double = 0.35 // sx:duree

    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        let serre = actif || calme
        content
            .overlay {
                lueur
                    .scaleEffect(x: serre ? 1 : 1.035, y: serre ? 1 : 1.14)
                    .animation(calme ? nil : .timingCurve(0.2, 0.8, 0.2, 1, duration: duree), value: actif)
                    .opacity(actif ? 1 : 0)
                    .animation(calme ? nil : .timingCurve(0.25, 0.1, 0.25, 1, duration: duree), value: actif)
                    .geometryGroup() // si la mise en page bouge en même temps, l'effet suit d'un bloc
                    .allowsHitTesting(false)
            }
    }

    /// Un filet net et une lueur diffuse, dessinés autour du champ et jamais dessus.
    private var lueur: some View {
        let forme = RoundedRectangle(cornerRadius: arrondi)
        return ZStack {
            forme.inset(by: -2).fill(couleur.opacity(force / 100)).blur(radius: etendue / 2)
            forme.inset(by: -0.5).stroke(couleur.opacity(0.8), lineWidth: 1)
        }
        .mask { AutourDuChamp(arrondi: arrondi, marge: etendue * 2 + 4).fill(style: FillStyle(eoFill: true)) }
    }
}

private struct AutourDuChamp: Shape {
    var arrondi: CGFloat
    var marge: CGFloat

    func path(in rect: CGRect) -> Path {
        var p = Path(rect.insetBy(dx: -marge, dy: -marge))
        p.addRoundedRect(in: rect, cornerSize: CGSize(width: arrondi, height: arrondi))
        return p
    }
}

extension View {
    /// `actif` : la valeur du @FocusState du champ.
    func haloChamp(_ actif: Bool, arrondi: CGFloat = 12) -> some View {
        modifier(HaloChamp(actif: actif, arrondi: arrondi))
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @FocusState private var saisie: Bool
    @State private var texte = ""

    var body: some View {
        HStack(spacing: 14) {
            Circle().strokeBorder(.secondary, lineWidth: 2).frame(width: 17, height: 17)
            TextField("Rechercher", text: $texte)
                .textFieldStyle(.plain)
                .font(.system(size: 20))
                .focused($saisie)
        }
        .padding(.horizontal, 22)
        .frame(width: 403, height: 62)
        .background(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 18))
        .overlay { RoundedRectangle(cornerRadius: 18).inset(by: -0.5).stroke(.primary.opacity(0.1)) }
        .haloChamp(saisie, arrondi: 18)
        .tint(Color(red: 0.984, green: 0.749, blue: 0.141))
        .onTapGesture { saisie = true }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background { Color.clear.contentShape(Rectangle()).onTapGesture { saisie = false } }
    }
}

#Preview { Essai() }
