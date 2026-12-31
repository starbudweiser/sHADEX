import SwiftUI

/// Lumière sous le curseur (sHADEX)
/// Une lueur chaude suit le curseur sur les cartes et allume leur bord, y compris celui des voisines.
struct HaloCarte<Forme: InsettableShape>: ViewModifier {
    var forme: Forme
    var portee: Double = 160 // sx:portee
    var taille: Double = 380 // sx:taille
    var fond: Double = 0.085 // sx:fond
    var force: Double = 0.75 // sx:force
    var bord = Color(red: 0.961, green: 0.620, blue: 0.043) // sx:bord

    @Environment(\.curseurHalo) private var curseur

    func body(content: Content) -> some View {
        let creme = Color(red: 1, green: 0.914, blue: 0.769)
        content
            .background {
                lumiere(taille, [.init(color: creme.opacity(fond), location: 0), .init(color: creme.opacity(0), location: 0.55)]) {
                    forme.fill($0)
                }
            }
            .overlay {
                lumiere(240, [
                    .init(color: bord.opacity(force), location: 0),
                    .init(color: bord.opacity(force * 0.24), location: 0.45),
                    .init(color: bord.opacity(0), location: 0.7),
                ]) { forme.strokeBorder($0, lineWidth: 1) }
            }
    }

    /// Dégradé centré sur le curseur ; seule l'opacité s'anime, la lumière suit sans retard.
    private func lumiere(_ rayon: Double, _ arrets: [Gradient.Stop], trace: @escaping (RadialGradient) -> some View) -> some View {
        GeometryReader { geo in
            let cadre = geo.frame(in: .global)
            let centre = UnitPoint(x: (curseur.point.x - cadre.minX) / max(cadre.width, 1), y: (curseur.point.y - cadre.minY) / max(cadre.height, 1))
            trace(RadialGradient(stops: arrets, center: centre, startRadius: 0, endRadius: rayon))
                .animation(.timingCurve(0.25, 0.1, 0.25, 1, duration: 0.4)) { $0.opacity(eclat(cadre)) }
        }
        .allowsHitTesting(false)
    }

    /// 1 sous le curseur, puis de moins en moins jusqu'à la portée.
    private func eclat(_ cadre: CGRect) -> Double {
        guard curseur.present else { return 0 }
        let dx = max(cadre.minX - curseur.point.x, 0, curseur.point.x - cadre.maxX)
        let dy = max(cadre.minY - curseur.point.y, 0, curseur.point.y - cadre.maxY)
        if dx == 0, dy == 0 { return 1 }
        return portee == 0 ? 0 : max(0, 1 - hypot(dx, dy) / portee)
    }
}

/// Suit le curseur pour toutes les cartes de la grille ; rien ne se calcule tant qu'il ne bouge pas.
struct ZoneHalo: ViewModifier {
    @State private var curseur = CurseurHalo()

    func body(content: Content) -> some View {
        content
            .environment(\.curseurHalo, curseur)
            .contentShape(Rectangle())
            .onContinuousHover(coordinateSpace: .global) { phase in
                if case .active(let p) = phase { curseur = CurseurHalo(point: p, present: true) } else { curseur.present = false }
            }
    }
}

private struct CurseurHalo: Equatable {
    var point = CGPoint.zero
    var present = false
}

extension EnvironmentValues {
    @Entry fileprivate var curseurHalo = CurseurHalo()
}

extension View {
    /// Sur le conteneur des cartes.
    func zoneHalo() -> some View { modifier(ZoneHalo()) }

    /// Sur le contenu de chaque carte, avant son fond : la lueur passe entre les deux.
    func haloCarte(in forme: some InsettableShape = RoundedRectangle(cornerRadius: 12)) -> some View {
        modifier(HaloCarte(forme: forme))
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme

    var body: some View {
        HStack(spacing: 18) {
            ForEach([0.07, 0.1], id: \.self) { teinte in
                VStack(alignment: .leading, spacing: 11) {
                    EssaiPaysage(teinte: teinte)
                        .aspectRatio(8 / 3, contentMode: .fit)
                        .clipShape(.rect(topLeadingRadius: 12, topTrailingRadius: 12))
                    ForEach([0.7, 0.45, 0.7], id: \.self) { l in
                        Capsule().fill(.primary.opacity(0.16)).frame(height: 9)
                            .containerRelativeFrame(.horizontal) { w, _ in w * 0.42 * l }
                    }
                    .padding(.leading, 12)
                }
                .padding(.bottom, 14)
                .haloCarte()
                .background(theme == .dark ? Color(white: 0.14) : Color(red: 0.97, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 12))
                .overlay { RoundedRectangle(cornerRadius: 12).stroke(.primary.opacity(0.08)) }
            }
        }
        .padding(18)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .zoneHalo()
    }
}

/// Un paysage dessiné, à la place de vos images.
private struct EssaiPaysage: View {
    var teinte: Double

    var body: some View {
        Canvas { c, t in
            let ciel = Gradient(colors: [Color(hue: teinte, saturation: 0.3, brightness: 0.5), Color(hue: teinte, saturation: 0.5, brightness: 0.88)])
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
