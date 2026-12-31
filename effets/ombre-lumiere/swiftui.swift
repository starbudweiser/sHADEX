import SwiftUI

/// Ombre qui suit la lumière (sHADEX)
/// Le curseur joue le rôle d'une lumière : l'ombre de la carte s'étire à l'opposé et un fin éclat marque le bord éclairé.
struct OmbreLumiere<Forme: InsettableShape>: ViewModifier {
    var forme: Forme
    var portee: Double = 18 // sx:portee
    var flou: Double = 32 // sx:flou
    var opacite: Double = 0.45 // sx:opacite
    var duree: Double = 0.45 // sx:duree

    @State private var cadre = CGRect.zero
    @State private var lumiere: CGPoint? // vue du centre de la carte, de -1 à 1 ; nil : elle vient du haut
    @Environment(\.curseurLumiere) private var curseur
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        let ombre = lumiere.map { CGSize(width: -$0.x * portee, height: -$0.y * portee) } ?? CGSize(width: 0, height: 10)
        let eclat = lumiere.map { CGSize(width: -$0.x * 1.5, height: -$0.y * 1.5) } ?? CGSize(width: 0, height: 1)
        let densite = opacite * (theme == .dark ? 1 : 0.45)
        content
            .overlay { EclatDeBord(forme: forme, decalage: eclat).fill(.white.opacity(0.11)).allowsHitTesting(false) }
            .background {
                forme.inset(by: 4).fill(.black.opacity(densite)).blur(radius: flou / 2).offset(ombre)
                forme.inset(by: 2).fill(.black.opacity(densite * 0.6)).blur(radius: 3).offset(x: ombre.width * 0.3, y: ombre.height * 0.3)
            }
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { cadre = $0 }
            .onChange(of: curseur) { _, point in
                guard !calme else { return }
                withAnimation(.timingCurve(0.2, 0.8, 0.2, 1, duration: duree)) { lumiere = point.map(direction) }
            }
    }

    private func direction(_ point: CGPoint) -> CGPoint {
        let x = (point.x - cadre.midX) / max(cadre.width, 1), y = (point.y - cadre.midY) / max(cadre.height, 1)
        let n = max(1, hypot(x, y))
        return CGPoint(x: x / n, y: y / n)
    }
}

/// Le filet éclairé, du côté de la lumière : la forme, moins elle-même décalée vers l'ombre.
private struct EclatDeBord<Forme: Shape>: Shape {
    var forme: Forme
    var decalage: CGSize

    var animatableData: CGSize.AnimatableData {
        get { decalage.animatableData }
        set { decalage.animatableData = newValue }
    }

    func path(in rect: CGRect) -> Path {
        let trace = forme.path(in: rect)
        return trace.subtracting(trace.offsetBy(dx: decalage.width, dy: decalage.height))
    }
}

/// Suit le curseur pour toute la zone : la lumière éclaire aussi quand elle est hors de la carte.
struct ZoneLumiere: ViewModifier {
    @State private var curseur: CGPoint?

    func body(content: Content) -> some View {
        content
            .environment(\.curseurLumiere, curseur)
            .contentShape(Rectangle())
            .onContinuousHover(coordinateSpace: .global) { phase in
                if case .active(let p) = phase { curseur = p } else { curseur = nil }
            }
    }
}

extension EnvironmentValues {
    @Entry fileprivate var curseurLumiere: CGPoint?
}

extension View {
    /// Sur l'écran ou le conteneur dans lequel la lumière se déplace.
    func zoneLumiere() -> some View { modifier(ZoneLumiere()) }

    /// Sur une carte au fond opaque, avec sa forme.
    func ombreLumiere(in forme: some InsettableShape = RoundedRectangle(cornerRadius: 16)) -> some View {
        modifier(OmbreLumiere(forme: forme))
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let sombre = theme == .dark
        RoundedRectangle(cornerRadius: 28)
            .fill(sombre ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89))
            .overlay { RoundedRectangle(cornerRadius: 28).inset(by: -0.5).stroke(.primary.opacity(sombre ? 0.09 : 0.14)) }
            .frame(width: 200, height: 200)
            .ombreLumiere(in: .rect(cornerRadius: 28))
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(sombre ? Color(white: 0.112) : Color(red: 0.969, green: 0.945, blue: 0.89))
            .zoneLumiere()
    }
}

#Preview { Essai() }
