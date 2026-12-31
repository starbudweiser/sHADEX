import SwiftUI

/// Liseré voyageur (sHADEX)
/// Au survol, un trait de lumière fait une seule fois le tour du bord, avec une traîne qui s'estompe, puis disparaît.
struct LisereVoyageur: ViewModifier {
    var duree: Double = 0.7 // sx:duree
    var longueur: Double = 0.22 // sx:longueur/100
    var epaisseur: Double = 1.5 // sx:epaisseur
    var intensite: Double = 0.7 // sx:intensite
    var rayon: Double = 16
    var couleur = Color.primary

    @State private var tour = 0
    @State private var depart = Date.distantPast
    @State private var survol = false
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        content
            .overlay {
                Group {
                    if calme {
                        RoundedRectangle(cornerRadius: rayon).stroke(couleur.opacity(survol ? 0.3 : 0))
                    } else {
                        Color.clear.keyframeAnimator(initialValue: 0.0, trigger: tour) { _, t in
                            TraitVoyageur(t: t, reglages: self)
                        } keyframes: { _ in
                            LinearKeyframe(1, duration: duree)
                        }
                    }
                }
                .allowsHitTesting(false)
                .accessibilityHidden(true)
            }
            .contentShape(Rectangle())
            .onHover { dedans in
                survol = dedans
                // un tour déjà lancé va à son terme
                guard dedans, !calme, Date.now.timeIntervalSince(depart) >= duree else { return }
                depart = .now
                tour += 1
            }
    }
}

/// Trois traits superposés, de tête commune : la traîne s'estompe vers l'arrière.
private struct TraitVoyageur: View {
    var t: Double // avancement du tour, de 0 à 1, à vitesse constante
    var reglages: LisereVoyageur

    var body: some View {
        let tete = UnitCurve.bezier(startControlPoint: UnitPoint(x: 0.45, y: 0.05), endControlPoint: UnitPoint(x: 0.35, y: 1)).value(at: t)
        let trait = StrokeStyle(lineWidth: reglages.epaisseur, lineCap: .round)
        ZStack {
            ForEach([(1, 0.22), (0.55, 0.4), (0.22, 1)], id: \.0) { part, opacite in
                ArcDeContour(tete: tete, longueur: reglages.longueur * part, rayon: reglages.rayon)
                    .stroke(reglages.couleur.opacity(opacite), style: trait)
            }
        }
        .compositingGroup()
        .opacity(reglages.intensite * min(t / 0.12, (1 - t) / 0.22, 1))
    }
}

/// Morceau du contour, à partir du coin haut gauche et dans le sens horaire ; il passe le point de départ sans coupure.
private struct ArcDeContour: Shape {
    var tete: Double, longueur: Double, rayon: Double

    func path(in rect: CGRect) -> Path {
        let c = rect.insetBy(dx: 0.75, dy: 0.75)
        let r = min(max(rayon - 0.75, 0), c.width / 2, c.height / 2)
        var tour = Path()
        tour.move(to: CGPoint(x: c.minX + r, y: c.minY))
        for (coin, sortie) in [
            (CGPoint(x: c.maxX, y: c.minY), CGPoint(x: c.maxX, y: c.maxY)),
            (CGPoint(x: c.maxX, y: c.maxY), CGPoint(x: c.minX, y: c.maxY)),
            (CGPoint(x: c.minX, y: c.maxY), CGPoint(x: c.minX, y: c.minY)),
            (CGPoint(x: c.minX, y: c.minY), CGPoint(x: c.maxX, y: c.minY)),
        ] { tour.addArc(tangent1End: coin, tangent2End: sortie, radius: r) }
        tour.closeSubpath()

        var arc = tour.trimmedPath(from: max(tete - longueur, 0), to: tete)
        if tete < longueur { arc.addPath(tour.trimmedPath(from: 1 + tete - longueur, to: 1)) }
        return arc
    }
}

extension View {
    /// Sur la carte terminée, avec le rayon de ses coins.
    func lisereVoyageur(rayon: Double = 16) -> some View { modifier(LisereVoyageur(rayon: rayon)) }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme

    var body: some View {
        VStack(spacing: 14) {
            Capsule().fill(.primary.opacity(0.16)).frame(width: 170, height: 11)
            Capsule().fill(.primary.opacity(0.16)).frame(width: 104, height: 11)
        }
        .frame(width: 370, height: 231)
        .background(theme == .dark ? Color(white: 0.112) : Color(red: 0.969, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 20))
        .overlay { RoundedRectangle(cornerRadius: 20).stroke(.primary.opacity(0.09)) }
        .lisereVoyageur(rayon: 20)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

#Preview { Essai() }
