import SwiftUI

/// Chiffre roulant (sHADEX)
/// À chaque nouvelle valeur, les chiffres défilent comme un compteur puis s'arrêtent l'un après l'autre.
struct ChiffreRoulant: View {
    /// Entier positif ; police, taille et couleur viennent de l'environnement.
    var valeur: Int
    var espacement: CGFloat = 0
    var duree: Double = 0.7 // sx:duree
    var decalage: Double = 0.06 // sx:decalage/1000
    var tours = 1 // sx:tours
    var fondu = true // sx:fondu

    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let texte = max(0, valeur).formatted()
        let total = duree + Double(texte.count) * decalage
        KeyframeAnimator(initialValue: Double.greatestFiniteMagnitude, trigger: valeur) { temps in
            rangee(texte, temps: calme ? .greatestFiniteMagnitude : temps)
        } keyframes: { _ in
            MoveKeyframe(0)
            LinearKeyframe(total, duration: total)
        }
        .monospacedDigit()
        .accessibilityElement()
        .accessibilityLabel(texte)
    }

    private func rangee(_ texte: String, temps: Double) -> some View {
        let signes = Array(texte)
        return HStack(spacing: espacement) {
            ForEach(signes.indices, id: \.self) { i in
                if let chiffre = signes[i].wholeNumberValue {
                    let rang = signes[..<i].count { $0.isNumber }
                    let avance = Self.courbe.value(at: min(1, max(0, (temps - Double(rang) * decalage) / duree)))
                    BandeChiffres(position: Double(tours * 10 + chiffre) * avance)
                } else {
                    Text(verbatim: signes[i].isWhitespace ? " " : String(signes[i]))
                }
            }
        }
        .mask {
            LinearGradient(stops: [.init(color: fondu ? .clear : .black, location: 0), .init(color: .black, location: 0.16), .init(color: .black, location: 0.84), .init(color: fondu ? .clear : .black, location: 1)], startPoint: .top, endPoint: .bottom)
        }
    }

    private static let courbe = UnitCurve.bezier(startControlPoint: UnitPoint(x: 0.22, y: 0.9), endControlPoint: UnitPoint(x: 0.2, y: 1))
}

/// Une bande 0, 1, 2… 9, 0, 1… dont on ne dessine que les deux chiffres visibles.
private struct BandeChiffres: View {
    var position: Double

    var body: some View {
        let n = Int(position)
        let reste = position - Double(n)
        Text(verbatim: "0")
            .hidden()
            .overlay {
                GeometryReader { cadre in
                    Text(verbatim: "\(n % 10)").offset(y: -reste * cadre.size.height)
                    if reste > 0 { Text(verbatim: "\((n + 1) % 10)").offset(y: (1 - reste) * cadre.size.height) }
                }
            }
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var total = 2486

    var body: some View {
        Button { total = total == 2486 ? 3907 : 2486 } label: {
            ChiffreRoulant(valeur: total, espacement: -2.4)
                .font(.system(size: 120, weight: .semibold))
                .foregroundStyle(theme == .dark ? Color(red: 0.953, green: 0.918, blue: 0.847) : Color(red: 0.11, green: 0.094, blue: 0.055))
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

#Preview { Essai() }
