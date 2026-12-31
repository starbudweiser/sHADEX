import SwiftUI

/// Bouton extrudé (sHADEX)
/// Un bouton épais, à la tranche faite de lamelles empilées et éclairées, qui s'enfonce à l'appui.
struct BoutonExtrude: ButtonStyle {
    var epaisseur: Double = 24 // sx:epaisseur
    var inclinaison: Double = 38 // sx:inclinaison
    var duree: Double = 0.22 // sx:duree/1000
    var reflet: Double = 0.28 // sx:reflet
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141)
    var rayon: Double = 14

    func makeBody(configuration: Configuration) -> some View {
        BlocExtrude(style: self, configuration: configuration)
    }
}

extension ButtonStyle where Self == BoutonExtrude {
    /// Le libellé, marges comprises, donne la taille de la face. Un seul par écran.
    static var extrude: BoutonExtrude { BoutonExtrude() }
    static func extrude(couleur: Color, rayon: Double = 14) -> BoutonExtrude { BoutonExtrude(couleur: couleur, rayon: rayon) }
}

private struct BlocExtrude: View {
    var style: BoutonExtrude
    var configuration: ButtonStyleConfiguration

    @State private var lumiere = Self.repos
    @State private var taille = CGSize(width: 1, height: 1)
    @Environment(\.accessibilityReduceMotion) private var calme
    @Environment(\.isEnabled) private var actif

    private static let repos = UnitPoint(x: 0.28, y: 0)
    private static let lames = 26

    var body: some View {
        let appui = configuration.isPressed
        let hauteur = style.epaisseur * (appui ? 0.22 : 1)
        configuration.label
            .background { face }
            .animation(nil) { $0.colorMultiply(Color(white: appui ? 0.94 : 1)) }
            .modifier(EtageExtrude(z: hauteur, inclinaison: style.inclinaison))
            .background {
                ForEach(0..<Self.lames, id: \.self) { i in
                    lame(ombre: i == 0).modifier(EtageExtrude(z: hauteur * Double(i) / Double(Self.lames), inclinaison: style.inclinaison))
                }
            }
            .animation(calme ? nil : .timingCurve(0.3, 0.7, 0.3, 1, duration: style.duree), value: appui)
            .opacity(actif ? 1 : 0.45)
            // la zone sensible reste à plat
            .contentShape(Rectangle())
            .onGeometryChange(for: CGSize.self) { $0.size } action: { taille = $0 }
            .onContinuousHover { phase in
                if case .active(let p) = phase, !calme { lumiere = UnitPoint(x: p.x / taille.width, y: p.y / taille.height) } else { lumiere = Self.repos }
            }
    }

    private var forme: RoundedRectangle { RoundedRectangle(cornerRadius: style.rayon) }

    /// Le dessus, avec un reflet qui suit le curseur.
    private var face: some View {
        let degrade = LinearGradient(stops: [
            .init(color: style.couleur.mix(with: .white, by: 0.08, in: .device), location: 0),
            .init(color: style.couleur, location: 0.55),
            .init(color: style.couleur.mix(with: .black, by: 0.12, in: .device), location: 1),
        ], startPoint: .top, endPoint: .bottom)
        return forme.fill(degrade)
            .overlay {
                EllipticalGradient(stops: [.init(color: .white.opacity(style.reflet), location: 0), .init(color: .white.opacity(0), location: 0.6)], startRadiusFraction: 0, endRadiusFraction: 0.5)
                    .frame(width: taille.width * 2.4, height: taille.height * 2.8)
                    .position(x: taille.width * lumiere.x, y: taille.height * lumiere.y)
            }
            .overlay(alignment: .top) { forme.stroke(.white.opacity(0.9), lineWidth: 1).offset(y: 0.5).mask(alignment: .top) { Rectangle().frame(height: style.rayon * 0.6) }.opacity(0.5) }
            .overlay(alignment: .bottom) { forme.stroke(.black.opacity(0.36), lineWidth: 1).offset(y: -0.5).mask(alignment: .bottom) { Rectangle().frame(height: style.rayon * 0.6) }.opacity(0.5) }
            .clipShape(forme)
    }

    /// Une tranche du bloc ; la première porte l'ombre au sol.
    private func lame(ombre: Bool) -> some View {
        forme.fill(LinearGradient(stops: [
            .init(color: style.couleur.mix(with: .black, by: 0.3, in: .device), location: 0),
            .init(color: style.couleur.mix(with: .black, by: 0.48, in: .device), location: 0.45),
            .init(color: style.couleur.mix(with: .black, by: 0.64, in: .device), location: 1),
        ], startPoint: .leading, endPoint: .trailing))
        .background { if ombre { forme.inset(by: -2).fill(.black.opacity(0.4)).blur(radius: 11).offset(y: 10) } }
    }
}

/// Place une tranche à sa hauteur dans le bloc incliné, avec une perspective de 700 points.
private struct EtageExtrude: GeometryEffect {
    var z: Double, inclinaison: Double

    var animatableData: Double {
        get { z }
        set { z = newValue }
    }

    func effectValue(size: CGSize) -> ProjectionTransform {
        var m = CATransform3DIdentity
        m.m34 = -1 / 700
        m = CATransform3DRotate(m, inclinaison * .pi / 180, 1, 0, 0)
        m = CATransform3DRotate(m, -4 * .pi / 180, 0, 0, 1)
        m = CATransform3DTranslate(m, 0, 0, z)
        let centre = CGAffineTransform(translationX: size.width / 2, y: size.height / 2)
        return ProjectionTransform(centre.inverted()).concatenating(ProjectionTransform(m)).concatenating(ProjectionTransform(centre))
    }
}

// MARK: - Essai

struct Essai: View {
    var body: some View {
        Button {} label: {
            HStack(spacing: 20) {
                Image(systemName: "play.fill")
                    .font(.system(size: 26))
                    .frame(width: 60, height: 60)
                    .background(.white.opacity(0.35), in: .rect(cornerRadius: 16))
                Text("Lancer").font(.system(size: 30, weight: .bold))
            }
            .foregroundStyle(.black.opacity(0.82))
            .frame(width: 310, height: 108)
        }
        .buttonStyle(.extrude(couleur: Color(red: 0.984, green: 0.749, blue: 0.141), rayon: 28))
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

#Preview { Essai() }
