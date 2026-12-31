import SwiftUI

/// Dépli origami (sHADEX)
/// Le panneau se déplie en trois volets de même hauteur, les plis s'ombrant selon leur angle.
struct OrigamiDepli<Tete: View, Milieu: View, Pied: View>: View {
    var ouvert: Bool
    /// Taille du panneau déplié à plat.
    var taille = CGSize(width: 320, height: 318)
    var rayon = 10.0
    var duree: Double = 0.64 // sx:duree/1000
    var pli: Double = 22 // sx:pli
    var ombre: Double = 0.45 // sx:ombre
    var perspective: Double = 800 // sx:perspective
    @ViewBuilder var tete: Tete
    @ViewBuilder var milieu: Milieu
    @ViewBuilder var pied: Pied

    @Environment(\.accessibilityReduceMotion) private var calme

    init(ouvert: Bool, @ViewBuilder tete: () -> Tete, @ViewBuilder milieu: () -> Milieu, @ViewBuilder pied: () -> Pied) {
        self.ouvert = ouvert
        self.tete = tete()
        self.milieu = milieu()
        self.pied = pied()
    }

    var body: some View {
        let pliage = Pliage(taille: taille, pli: calme ? 0 : pli, ombre: calme ? 0 : ombre, perspective: perspective, plat: calme)
        // le premier volet est devant, les suivants se replient derrière lui
        ZStack(alignment: .top) {
            pied.modifier(Volet(rang: 2, pliage: pliage, forme: .init(bottomLeadingRadius: rayon, bottomTrailingRadius: rayon), p: ouvert ? 1 : 0))
            milieu.modifier(Volet(rang: 1, pliage: pliage, forme: .init(), p: ouvert ? 1 : 0))
            tete.modifier(Volet(rang: 0, pliage: pliage, forme: .init(topLeadingRadius: rayon, topTrailingRadius: rayon), p: ouvert ? 1 : 0))
        }
        .frame(width: taille.width, height: taille.height, alignment: .top)
        .animation(calme ? nil : .linear(duration: duree), value: ouvert)
    }
}

/// Un volet : sa place dans l'espace et son ombre pour un avancement p de 0 (plié) à 1 (ouvert).
private struct Volet: ViewModifier, Animatable {
    let rang: Int
    let pliage: Pliage
    let forme: UnevenRoundedRectangle
    var p: Double
    nonisolated var animatableData: Double { get { p } set { p = newValue } }

    func body(content: Content) -> some View {
        let (matrice, deFace) = pliage.pose(rang, p)
        let (haut, bas) = pliage.ombres(rang, p)
        content
            .frame(width: pliage.taille.width, height: pliage.taille.height / 3)
            .overlay { LinearGradient(colors: [.black.opacity(haut), .black.opacity(bas)], startPoint: .top, endPoint: .bottom).allowsHitTesting(false) }
            .clipShape(forme)
            .projectionEffect(ProjectionTransform(matrice))
            .opacity(deFace ? 1 : 0)
            .allowsHitTesting(deFace && p == 1 || rang == 0)
            .accessibilityHidden(rang > 0 && p < 1)
    }
}

/// Géométrie commune : trois volets articulés, vus à travers une même perspective.
private struct Pliage {
    let taille: CGSize
    let pli, ombre, perspective: Double
    let plat: Bool

    private func doux(_ x: Double) -> Double { let b = min(1, max(0, x)); return b * b * (3 - 2 * b) }

    /// Angles des deux charnières, la seconde en retard sur la première.
    private func angles(_ p: Double) -> (Double, Double) {
        let (a, b) = (doux(p / 0.72), doux((p - 0.28) / 0.72))
        return (pli + (1 - a) * (178 - pli), pli + (1 - b) * (178 - pli))
    }

    func ombres(_ rang: Int, _ p: Double) -> (Double, Double) {
        let (a2, a3) = angles(p)
        let (k2, k3) = (ombre * min(1, a2 / 90), ombre * min(1, a3 / 90))
        return [(0, k2 * 0.3), (k2, k2 * 0.35), (k3 * 0.05, k3 * 0.5)][rang]
    }

    /// Matrice du volet, et vrai s'il présente sa face avant.
    func pose(_ rang: Int, _ p: Double) -> (CATransform3D, Bool) {
        let h = taille.height / 3
        let centre = (1 - doux(p)) * taille.height * 0.33
        if plat { return (CATransform3DMakeTranslation(0, Double(rang) * h + centre, 0), rang == 0 || p > 0) }
        // chaque volet se raccourcit selon son angle, puis tout le panneau s'incline en perspective
        let (a2, a3) = angles(p)
        let (c2, c3) = (cos(a2 * .pi / 180), cos((a3 - a2) * .pi / 180))
        let haut = [0, h, h + h * c2][rang]
        let face = [1, c2, c3][rang]
        var vue = CATransform3DIdentity
        vue.m34 = -1 / perspective
        let etapes = [
            CATransform3DMakeScale(1, max(0.001, face), 1),
            CATransform3DMakeTranslation(-taille.width / 2, haut - taille.height / 2, 0),
            CATransform3DMakeRotation(-14 * .pi / 180, 0, 1, 0),
            CATransform3DMakeRotation(6 * .pi / 180, 1, 0, 0),
            CATransform3DMakeTranslation(0, centre, 0),
            vue,
            CATransform3DMakeTranslation(taille.width / 2, taille.height / 2, 0),
        ]
        return (etapes.dropFirst().reduce(etapes[0], CATransform3DConcat), face > 0)
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var ouvert = true
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let fond = theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89)
        OrigamiDepli(ouvert: ouvert) {
            HStack(spacing: 16) {
                EssaiPhoto(rang: 1).frame(width: 64, height: 64).clipShape(.rect(cornerRadius: 16))
                VStack(alignment: .leading, spacing: 4) {
                    Text("Atelier du soir").font(.title3.bold())
                    Text("Jeudi à 19 h").foregroundStyle(.secondary)
                }
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 24)
            .frame(maxHeight: .infinity)
            .background(fond)
            .overlay { EssaiBords() }
        } milieu: {
            EssaiPhoto(rang: 0)
        } pied: {
            VStack(alignment: .leading, spacing: 10) {
                Text("Deux heures, matériel fourni, huit places.").font(.callout).foregroundStyle(.secondary)
                Text("Réserver").font(.headline).foregroundStyle(.black)
                    .frame(maxWidth: .infinity, minHeight: 34)
                    .background(Color(red: 0.984, green: 0.749, blue: 0.141), in: .rect(cornerRadius: 9))
            }
            .padding(.horizontal, 24)
            .frame(maxHeight: .infinity)
            .background(fond)
            .overlay { EssaiBords() }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        .onTapGesture { ouvert.toggle() }
        .accessibilityAction(named: ouvert ? "Replier" : "Déplier") { ouvert.toggle() }
    }
}

/// Filets sur les côtés du volet.
private struct EssaiBords: View {
    var body: some View {
        HStack { Rectangle().frame(width: 1); Spacer(); Rectangle().frame(width: 1) }.foregroundStyle(.primary.opacity(0.14))
    }
}

/// Petit paysage dessiné, à la place d'une photo.
private struct EssaiPhoto: View {
    let rang: Int

    var body: some View {
        Canvas { dessin, t in
            func ton(_ s: Double, _ l: Double) -> Color { Color(hue: rang == 0 ? 0.08 : 0.03, saturation: s, brightness: l) }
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
