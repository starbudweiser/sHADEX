import SwiftUI

/// Grain mat (sHADEX)
/// Un grain très fin et immobile sur les surfaces, comme du papier mat ; jamais en mode clair.
struct GrainMat: ViewModifier {
    var force: Double = 9 // sx:force
    var taille: Double = 180 // sx:taille

    @Environment(\.colorScheme) private var theme

    func body(content: Content) -> some View {
        content
            .overlay {
                if theme == .dark, force > 0, let tuile = TuileDeGrain.image(force: force, cote: Int(taille)) {
                    Image(decorative: tuile, scale: 1)
                        .resizable(resizingMode: .tile)
                        .blendMode(.sourceAtop) // le grain ne déborde pas de la forme
                        .allowsHitTesting(false)
                }
            }
            .compositingGroup()
    }
}

/// Un carré de bruit, calculé une fois par réglage puis répété.
@MainActor private enum TuileDeGrain {
    private static var pretes: [String: CGImage] = [:]

    static func image(force: Double, cote: Int) -> CGImage? {
        let cle = "\(force)|\(cote)"
        if let prete = pretes[cle] { return prete }
        var octets = [UInt8](repeating: 0, count: cote * cote * 4)
        for i in stride(from: 0, to: octets.count, by: 4) {
            let hasard = Double.random(in: 0..<1)
            let alpha = UInt8(min(abs(hasard - 0.5) * 2 * force, 255).rounded())
            // point blanc ou noir, plus ou moins couvrant (couleurs prémultipliées)
            let teinte = hasard > 0.5 ? alpha : 0
            (octets[i], octets[i + 1], octets[i + 2], octets[i + 3]) = (teinte, teinte, teinte, alpha)
        }
        guard let source = CGDataProvider(data: Data(octets) as CFData), let espace = CGColorSpace(name: CGColorSpace.sRGB) else { return nil }
        let image = CGImage(
            width: cote, height: cote, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: cote * 4, space: espace,
            bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue),
            provider: source, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
        if pretes.count >= 8 { pretes.removeAll() }
        pretes[cle] = image
        return image
    }
}

extension View {
    /// Sur une surface, sous le contenu : `.background(Color.gris.grainMat())` ou `RoundedRectangle(…).fill(…).grainMat()`.
    func grainMat() -> some View { modifier(GrainMat()) }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let surface = theme == .dark ? Color(red: 0.173, green: 0.173, blue: 0.192) : Color(red: 0.882, green: 0.839, blue: 0.741)
        HStack(spacing: 2) {
            moitie("Sans").background(surface)
            moitie("Avec").background(surface.grainMat())
        }
        .background(.primary.opacity(0.18))
    }

    private func moitie(_ titre: String) -> some View {
        Text(titre)
            .foregroundStyle(.primary.opacity(0.85))
            .padding(.bottom, 14)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom)
    }
}

#Preview { Essai() }
