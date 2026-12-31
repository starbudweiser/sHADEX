import SwiftUI

/// Éventail de cartes (sHADEX)
/// Une pile de cartes s'ouvre en éventail au survol ; la carte visée se soulève et celles qui la couvrent s'écartent.
struct EventailCartes<Cartes: View>: View {
    var angle: Double = 11 // sx:angle
    var profondeur: Double = 16 // sx:profondeur
    var decalage: Double = 0.024 // sx:decalage/1000
    var duree: Double = 0.48 // sx:duree/1000
    /// Une vue par carte, de la plus basse à la plus haute de la pile. Donner au composant un cadre plus large que les cartes.
    @ViewBuilder var cartes: Cartes

    @State private var ouvert = false
    @State private var visee: Int?
    @State private var largeur = 1.0
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        Group(subviews: cartes) { vues in
            ZStack {
                ForEach(Array(vues.enumerated()), id: \.element.id) { rang, vue in
                    let ecart = Double(rang) - Double(vues.count - 1) / 2
                    let levee = visee == rang
                    vue
                        // tout tourne autour d'un point situé sous la pile, comme dans une main
                        .scaleEffect(levee ? 1.04 : 1, anchor: poignet)
                        .offset(y: levee ? -(profondeur + 6) : 0)
                        .rotationEffect(.degrees(inclinaison(rang, ecart)), anchor: poignet)
                        .animation(mouvement(ecart), value: PoseEventail(ouvert: ouvert, visee: visee))
                }
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .contentShape(Rectangle())
            .onGeometryChange(for: Double.self) { $0.size.width } action: { largeur = max($0, 1) }
            .onContinuousHover { phase in
                if case .active(let p) = phase { viser(p.x / largeur, parmi: vues.count) } else { (ouvert, visee) = (false, nil) }
            }
        }
    }

    private var poignet: UnitPoint { UnitPoint(x: 0.5, y: 1.35) }

    private func inclinaison(_ rang: Int, _ ecart: Double) -> Double {
        let couvre = visee.map { rang > $0 } ?? false
        return ecart * angle * (ouvert ? 1 : 0.32) + (couvre ? angle * 0.9 : 0)
    }

    /// Les cartes partent l'une après l'autre à l'ouverture, ensemble quand on en vise une.
    private func mouvement(_ ecart: Double) -> Animation? {
        calme ? nil : .timingCurve(0.22, 0.9, 0.24, 1, duration: duree).delay(visee == nil ? abs(ecart) * decalage : 0)
    }

    /// Le premier mouvement ouvre la pile, les suivants désignent une carte ; un peu d'inertie évite les hésitations entre deux.
    private func viser(_ part: Double, parmi nombre: Int) {
        guard !calme, nombre > 0 else { return }
        guard ouvert else { return ouvert = true }
        let place = part * Double(nombre)
        if let visee, abs(place - Double(visee) - 0.5) < 0.65 { return }
        visee = min(max(Int(place), 0), nombre - 1)
    }
}

private struct PoseEventail: Equatable {
    var ouvert: Bool, visee: Int?
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme

    var body: some View {
        EventailCartes {
            ForEach([0.95, 0.12, 0.05, 0.24, 0.08], id: \.self) { teinte in
                VStack(alignment: .leading, spacing: 10) {
                    EssaiPaysage(teinte: teinte).frame(height: 166).clipShape(.rect(cornerRadius: 10))
                    Capsule().fill(.primary.opacity(0.5)).frame(width: 114, height: 9).padding(.leading, 8)
                    Capsule().fill(.primary.opacity(0.5)).frame(width: 70, height: 9).padding(.leading, 8)
                }
                .padding(8)
                .frame(width: 170, height: 236, alignment: .top)
                .background(theme == .dark ? Color(white: 0.14) : Color(red: 0.969, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 16))
                .overlay { RoundedRectangle(cornerRadius: 16).strokeBorder(.primary.opacity(0.18)) }
                .compositingGroup()
                .shadow(color: .black.opacity(0.26), radius: 8, y: 6)
            }
        }
        .frame(width: 440, height: 300)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

/// Un paysage dessiné, à la place de vos images.
private struct EssaiPaysage: View {
    var teinte: Double

    var body: some View {
        Canvas { c, t in
            let ciel = Gradient(colors: [Color(hue: teinte, saturation: 0.25, brightness: 0.5), Color(hue: teinte, saturation: 0.4, brightness: 0.85)])
            c.fill(Path(CGRect(origin: .zero, size: t)), with: .linearGradient(ciel, startPoint: .zero, endPoint: CGPoint(x: 0, y: t.height * 0.7)))
            for (k, crete) in [[0.62, 0.36, 0.55, 0.26, 0.5, 0.4, 0.6], [0.82, 0.66, 0.76, 0.6, 0.74, 0.62, 0.78]].enumerated() {
                var p = Path()
                p.move(to: CGPoint(x: 0, y: t.height))
                for (i, y) in crete.enumerated() { p.addLine(to: CGPoint(x: t.width * Double(i) / 6, y: t.height * y)) }
                p.addLine(to: CGPoint(x: t.width, y: t.height))
                c.fill(p, with: .color(Color(hue: teinte, saturation: 0.3, brightness: k == 0 ? 0.36 : 0.2)))
            }
        }
    }
}

#Preview { Essai() }
