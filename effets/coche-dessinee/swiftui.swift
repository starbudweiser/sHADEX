import SwiftUI

/// Coche dessinée (sHADEX)
/// Quand `faite` devient vrai, le cercle puis le trait de la coche se dessinent, une seule fois.
struct CocheDessinee: View {
    var faite: Bool
    var libelle = "Terminé"
    /// Sans couleur imposée : vert de validation, clair sur fond sombre et profond sur fond clair.
    var couleur: Color?
    var duree: Double = 0.42 // sx:duree
    var epaisseur: Double = 4.5 // sx:epaisseur
    var cercle = true // sx:cercle
    var halo = true // sx:halo

    @Environment(\.accessibilityReduceMotion) private var calme
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let encre = couleur ?? (theme == .dark ? Color(red: 0.188, green: 0.82, blue: 0.345) : Color(red: 0.153, green: 0.376, blue: 0.22))
        let style = StrokeStyle(lineWidth: epaisseur, lineCap: .round, lineJoin: .round)
        ZStack {
            if halo {
                Circle().fill(encre)
                    .scaleEffect(faite || calme ? 0.88 : 0.616)
                    .opacity(faite ? 0.12 : 0)
                    .animation(temps(0.2, 0.9, 0.25, 1, duree: 0.5, retard: duree * 1.25), value: faite)
            }
            if cercle {
                RondCoche().trim(from: 0, to: faite ? 1 : 0)
                    .stroke(encre, style: style)
                    .animation(temps(0.45, 0.05, 0.25, 1, duree: duree), value: faite)
                    .opacity(faite ? 0.45 : 0)
                    .animation(temps(0.45, 0.05, 0.25, 1, duree: duree * 0.12), value: faite)
            }
            TraitCoche().trim(from: 0, to: faite ? 1 : 0)
                .stroke(encre, style: style)
                .animation(temps(0.5, 0, 0.2, 1, duree: duree, retard: duree * 0.55), value: faite)
                .opacity(faite ? 1 : 0)
                .animation(temps(0.5, 0, 0.2, 1, duree: duree * 0.08, retard: duree * 0.55), value: faite)
        }
        .aspectRatio(1, contentMode: .fit)
        .geometryGroup() // si la mise en page bouge en même temps, l'effet suit d'un bloc
        .accessibilityElement()
        .accessibilityLabel(libelle)
        .accessibilityHidden(!faite)
    }

    /// L'effacement est immédiat : seule la validation se dessine.
    private func temps(_ a: Double, _ b: Double, _ c: Double, _ d: Double, duree: Double, retard: Double = 0) -> Animation? {
        calme || !faite ? nil : .timingCurve(a, b, c, d, duration: duree).delay(retard)
    }
}

/// Les deux tracés suivent une grille de 100 sur 100, ramenée à la taille de la vue.
private struct RondCoche: Shape {
    func path(in r: CGRect) -> Path {
        Path { $0.addArc(center: CGPoint(x: r.midX, y: r.midY), radius: r.width * 0.44, startAngle: .degrees(-90), endAngle: .degrees(270), clockwise: false) }
    }
}

private struct TraitCoche: Shape {
    func path(in r: CGRect) -> Path {
        func point(_ x: Double, _ y: Double) -> CGPoint { CGPoint(x: r.minX + r.width * x / 100, y: r.minY + r.height * y / 100) }
        return Path { p in
            p.move(to: point(29, 52))
            p.addLine(to: point(44, 66))
            p.addLine(to: point(72, 36))
        }
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var faite = false

    var body: some View {
        Button { faite.toggle() } label: {
            CocheDessinee(faite: faite)
                .frame(width: 180, height: 180)
                .background { Circle().inset(by: 10.8).stroke(.primary.opacity(faite ? 0 : 0.14), lineWidth: 2) }
                .contentShape(Circle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Valider")
        .accessibilityValue(faite ? "Fait" : "À faire")
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

#Preview { Essai() }
