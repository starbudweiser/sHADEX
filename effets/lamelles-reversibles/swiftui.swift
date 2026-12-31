import SwiftUI

/// Lamelles réversibles (sHADEX)
/// Changer d'unité retourne toute la colonne comme des persiennes, depuis la ligne cliquée.
///
///     ForEach(lignes) { l in
///         LamelleReversible(rang: l.rang, persiennes: $persiennes) { Text(l.montant) } verso: { Text(l.part) }
///             .frame(width: 150, height: 38)
///     }
struct LamelleReversible<Recto: View, Verso: View>: View {
    var rang: Int
    /// partagé par toute la colonne : un clic sur une lamelle les retourne toutes
    @Binding var persiennes: Persiennes
    var alignement = Alignment.trailing
    var duree: Double = 0.55 // sx:duree
    var decalage: Double = 0.07 // sx:decalage/1000
    var rebond: Double = 0.4 // sx:rebond
    var epaisseur: Double = 0.25 // sx:epaisseur
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141) // sx:couleur
    @ViewBuilder var recto: () -> Recto
    @ViewBuilder var verso: () -> Verso

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    /// angle de la lamelle en degrés (0 : recto, 180 : verso), vitesse, attente avant son tour
    @State private var angle = 0.0
    @State private var vitesse = 0.0
    @State private var attente = 0.0
    @State private var avant: Date?
    @State private var anime = false

    var body: some View {
        Button { persiennes = Persiennes(verso: !persiennes.verso, depuis: rang) } label: {
            TimelineView(.animation(paused: !anime)) { instant in
                GeometryReader { g in
                    let e = g.size.height * epaisseur, c = teintes
                    ZStack {
                        RoundedRectangle(cornerRadius: 3).fill(c.creux).opacity(angle == 0 || angle == 180 ? 0 : 1)
                        // le volume est convexe : seules les faces tournées vers l'œil sont dessinées, elles ne se recouvrent jamais
                        face(angle - 90, g.size.height / 2, g.size, e) { c.tranche.frame(height: e) }
                        face(angle + 90, g.size.height / 2, g.size, e) { c.tranche.frame(height: e) }
                        face(angle, e / 2, g.size, e) { recto().foregroundStyle(.primary).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: alignement).background(c.recto) }
                        face(angle - 180, e / 2, g.size, e) { verso().foregroundStyle(c.encre).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: alignement).background(c.verso) }
                    }
                }
                .onChange(of: instant.date) { _, date in avancer(date) }
            }
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .onChange(of: persiennes, initial: true) { ancien, nouveau in
            guard ancien != nouveau, !calme else { angle = nouveau.verso ? 180 : 0; vitesse = 0; return }
            attente = Double(abs(rang - nouveau.depuis)) * decalage
            if !anime { avant = nil; anime = true }
        }
    }

    /// pose une face : angle de sa normale (0 : face à l'œil), distance de la face à l'axe
    @ViewBuilder private func face(_ degres: Double, _ rayon: Double, _ taille: CGSize, _ e: Double, @ViewBuilder _ contenu: () -> some View) -> some View {
        let a = degres * .pi / 180, oeil = taille.height * 15, recul = e / 2
        if cos(a) * (oeil + recul) - rayon > 0 {
            // lumière venant du haut, un peu de face : une face tournée vers le haut s'éclaircit
            let lum = (0.62 * sin(a) + 0.78 * cos(a)) / 0.78 - 1
            contenu()
                .overlay { lum > 0 ? Color.white.opacity(lum * 0.3) : teintes.nuit.opacity(min(0.6, -lum * 0.55)) }
                .clipShape(RoundedRectangle(cornerRadius: 3))
                .frame(width: taille.width, height: taille.height)
                .projectionEffect(abs(degres) < 0.05 ? ProjectionTransform() : projeter(a, rayon, recul, oeil, taille))
        }
    }

    private func projeter(_ a: Double, _ rayon: Double, _ recul: Double, _ oeil: Double, _ s: CGSize) -> ProjectionTransform {
        var t = CATransform3DIdentity
        t.m34 = -1 / oeil
        t = CATransform3DTranslate(t, 0, 0, -recul)
        t = CATransform3DRotate(t, a, 1, 0, 0)
        t = CATransform3DTranslate(t, 0, 0, rayon)
        let milieu = CATransform3DConcat(CATransform3DMakeTranslation(-s.width / 2, -s.height / 2, 0), t)
        return ProjectionTransform(CATransform3DConcat(milieu, CATransform3DMakeTranslation(s.width / 2, s.height / 2, 0)))
    }

    private func avancer(_ date: Date) {
        guard anime else { return }
        let dt = avant.map { min(0.034, date.timeIntervalSince($0)) } ?? 1 / 60
        avant = date
        guard attente <= 0 else { return attente -= dt }
        let but: Double = persiennes.verso ? 180 : 0, w = (4.4 + 1.2 * rebond) / duree
        let v = vitesse + (w * w * (but - angle) - 2 * (1 - 0.55 * rebond) * w * vitesse) * dt, a = angle + v * dt
        let pose = abs(but - a) < 0.15 && abs(v) < 3
        (angle, vitesse, anime) = pose ? (but, 0, false) : (a, v, true)
    }

    private var teintes: (recto: Color, verso: Color, encre: Color, tranche: Color, creux: Color, nuit: Color) {
        func melange(_ a: Color, _ part: Double, _ r: Double, _ v: Double, _ b: Double) -> Color { a.mix(with: Color(red: r, green: v, blue: b), by: 1 - part, in: .device) }
        if theme == .dark {
            return (Color(red: 0.22, green: 0.22, blue: 0.243), melange(melange(couleur, 0.58, 0.847, 0.263, 0.122), 0.26, 0.173, 0.173, 0.192), couleur,
                    Color(red: 0.251, green: 0.251, blue: 0.275), Color(red: 0.047, green: 0.047, blue: 0.055), .black)
        }
        return (Color(red: 0.921, green: 0.887, blue: 0.807), melange(melange(couleur, 0.74, 0.886, 0.4, 0.122), 0.36, 0.969, 0.945, 0.89), melange(couleur, 0.34, 0.541, 0.247, 0),
                Color(red: 0.804, green: 0.749, blue: 0.624), Color(red: 0.745, green: 0.678, blue: 0.543), Color(red: 0.376, green: 0.227, blue: 0.063))
    }
}

/// L'état de la colonne : face visible, et rang de la ligne d'où part la cascade.
struct Persiennes: Equatable {
    var verso = false
    var depuis = 0
}

// MARK: - Essai

private struct EssaiPoste: Identifiable { let id: Int; let montant: Int; let part: Int }

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var persiennes = Persiennes()
    private let postes = [(1260, 35), (900, 25), (648, 18), (432, 12), (252, 7), (108, 3)].enumerated().map { EssaiPoste(id: $0.offset, montant: $0.element.0, part: $0.element.1) }

    var body: some View {
        VStack(spacing: 6) {
            ForEach(postes) { p in
                HStack(spacing: 18) {
                    Circle().fill(.secondary).opacity(0.6).frame(width: 14, height: 14)
                    GeometryReader { g in
                        Capsule().fill(.secondary).opacity(0.5).frame(width: g.size.width * (0.18 + Double(p.part) * 0.019), height: 10).frame(maxHeight: .infinity)
                    }
                    LamelleReversible(rang: p.id, persiennes: $persiennes) {
                        Text("\(p.montant, format: .number.locale(Locale(identifier: "fr_FR")))\u{a0}€").padding(.trailing, 18)
                    } verso: {
                        Text("\(p.part)\u{a0}%").padding(.trailing, 18)
                    }
                    .font(.system(size: 21, weight: .semibold).monospacedDigit())
                    .frame(width: 150, height: 38)
                }
                .frame(height: 38)
            }
        }
        .padding(EdgeInsets(top: 22, leading: 30, bottom: 22, trailing: 22))
        .frame(width: 456)
        .background(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: RoundedRectangle(cornerRadius: 28))
        .overlay { RoundedRectangle(cornerRadius: 28).strokeBorder(.primary.opacity(0.1)).allowsHitTesting(false) }
    }
}

#Preview { Essai() }
