import SwiftUI

/// Focus contextuel (sHADEX)
/// Les voisins s'estompent autour de l'élément survolé, atteint au clavier ou choisi.
struct FocusContextuel<ID: Hashable>: ViewModifier {
    let id: ID
    @Binding var cible: CibleDuFocus<ID>
    var estompage: Double = 0.55 // sx:estompage
    var retrait: Double = 0.02 // sx:retrait
    var duree: Double = 0.26 // sx:duree/1000

    @FocusState private var clavier: Bool
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        let net = cible.visee == nil || cible.visee == id
        Button { cible.choisie = id } label: { content.contentShape(Rectangle()) }
            .buttonStyle(.plain)
            .focused($clavier)
            .accessibilityAddTraits(cible.choisie == id ? .isSelected : [])
            .animation(calme ? nil : .timingCurve(0.2, 0.8, 0.25, 1, duration: duree)) {
                $0.scaleEffect(net || calme ? 1 : 1 - retrait)
            }
            .animation(calme ? nil : .timingCurve(0.25, 0.1, 0.25, 1, duration: duree)) {
                $0.opacity(net ? 1 : 1 - estompage)
            }
            .onHover { dedans in
                if dedans { cible.survolee = id } else if cible.survolee == id { cible.survolee = nil }
            }
            .onChange(of: clavier) { _, dedans in
                if dedans { cible.auClavier = id } else if cible.auClavier == id { cible.auClavier = nil }
            }
    }
}

/// À garder en @State, un par groupe d'éléments voisins. Le survol passe avant le clavier, puis le choix.
struct CibleDuFocus<ID: Hashable> {
    var choisie: ID?
    fileprivate var survolee: ID?
    fileprivate var auClavier: ID?
    var visee: ID? { survolee ?? auClavier ?? choisie }

    init(choisie: ID? = nil) { self.choisie = choisie }
}

extension View {
    /// À poser sur chaque élément du groupe.
    func focusContextuel<ID: Hashable>(_ id: ID, dans cible: Binding<CibleDuFocus<ID>>) -> some View {
        modifier(FocusContextuel(id: id, cible: cible))
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var cible = CibleDuFocus(choisie: 1)

    var body: some View {
        VStack(spacing: 14) {
            ForEach(0..<3) { i in
                EssaiLigne(rang: i).focusContextuel(i, dans: $cible)
            }
        }
        .frame(width: 440)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

private struct EssaiLigne: View {
    let rang: Int
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let sombre = theme == .dark
        let forme = RoundedRectangle(cornerRadius: 14)
        HStack(spacing: 18) {
            EssaiPhoto(rang: rang).frame(width: 104, height: 70).clipShape(.rect(cornerRadius: 6))
            VStack(alignment: .leading, spacing: 7) {
                Text(["Lac de montagne", "Place du village", "Sentier en forêt"][rang]).font(.headline)
                Text(["12 photos", "8 photos", "21 photos"][rang]).font(.subheadline).foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
        }
        .padding(12)
        .background(sombre ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: forme)
        .overlay(forme.strokeBorder(.primary.opacity(0.1)))
        .accessibilityElement(children: .combine)
    }
}

/// Petit paysage dessiné, à la place d'une photo.
private struct EssaiPhoto: View {
    let rang: Int

    var body: some View {
        Canvas { dessin, t in
            let teinte = [0.05, 0.1, 0.27][rang % 3]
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
