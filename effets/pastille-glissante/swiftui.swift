import SwiftUI

/// Pastille glissante (sHADEX)
/// Le fond de sélection glisse d'un onglet à l'autre en s'étirant un peu, avec un léger dépassement à l'arrivée.
struct PastilleGlissante<Choix: Hashable, Libelle: View>: View {
    var choix: [Choix]
    @Binding var selection: Choix
    var marge: CGFloat = 5
    var fond = AnyShapeStyle(.primary.opacity(0.08))
    var pastille = AnyShapeStyle(.background)
    var duree: Double = 0.34 // sx:duree/1000
    var etirement: Double = 0.14 // sx:etirement
    var rebond: Double = 0.2 // sx:rebond
    /// Reçoit le choix et s'il est sélectionné.
    @ViewBuilder var libelle: (Choix, Bool) -> Libelle

    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var cadres: [Choix: CGRect] = [:]
    @State private var posee: Choix?
    @State private var depart: PosePastille?
    @State private var debut = Date.distantPast
    @State private var tour = 0

    var body: some View {
        HStack(spacing: 0) {
            ForEach(choix, id: \.self) { c in
                Button { selection = c } label: {
                    libelle(c, c == selection)
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .contentShape(Capsule())
                }
                .buttonStyle(.plain)
                .animation(calme ? nil : .easeInOut(duration: 0.25), value: selection)
                .accessibilityAddTraits(c == selection ? .isSelected : [])
                .onGeometryChange(for: CGRect.self) { $0.frame(in: .named("rail")) } action: { cadres[c] = $0 }
            }
        }
        .background(alignment: .topLeading) {
            KeyframeAnimator(initialValue: 1.0, trigger: tour) { temps in
                let pose = pose(temps)
                Capsule()
                    .fill(pastille)
                    .overlay { Capsule().inset(by: -0.5).stroke(.primary.opacity(0.14)) }
                    .shadow(color: .black.opacity(0.18), radius: 5, y: 3)
                    .frame(width: max(0, pose.largeur))
                    .offset(x: pose.x)
            } keyframes: { _ in
                MoveKeyframe(0)
                LinearKeyframe(1, duration: calme ? 0 : duree)
            }
        }
        .coordinateSpace(.named("rail"))
        .padding(marge)
        .background(fond, in: Capsule())
        .onChange(of: selection, initial: true) { ancienne, _ in
            // un clic en cours de glissement repart de là où en est la pastille
            depart = ancienne == selection ? nil : pose(min(1, Date.now.timeIntervalSince(debut) / max(duree, 0.01)))
            (posee, debut) = (selection, .now)
            tour += 1
        }
    }

    /// Trajet : étirement à mi-chemin (42 % du temps), dépassement (80 %), puis place exacte.
    private func pose(_ temps: Double) -> PosePastille {
        let cadre = posee.flatMap { cadres[$0] } ?? .zero
        let fin = PosePastille(x: cadre.minX, largeur: cadre.width)
        guard let de = depart, temps < 1, !calme else { return fin }
        let largeur = (de.largeur + fin.largeur) / 2 * (1 + etirement)
        let milieu = PosePastille(x: (de.x + de.largeur / 2 + fin.x + fin.largeur / 2) / 2 - largeur / 2, largeur: largeur)
        let passe = PosePastille(x: fin.x + (fin.x > de.x ? 7 : -7) * rebond, largeur: fin.largeur)
        if temps < 0.42 { return de.vers(milieu, UnitCurve.bezier(startControlPoint: UnitPoint(x: 0.4, y: 0), endControlPoint: UnitPoint(x: 0.7, y: 0.6)).value(at: temps / 0.42)) }
        if temps < 0.8 { return milieu.vers(passe, UnitCurve.bezier(startControlPoint: UnitPoint(x: 0.25, y: 0.6), endControlPoint: UnitPoint(x: 0.35, y: 1)).value(at: (temps - 0.42) / 0.38)) }
        return passe.vers(fin, UnitCurve.easeInOut.value(at: (temps - 0.8) / 0.2))
    }
}

private struct PosePastille {
    var x: Double
    var largeur: Double

    func vers(_ b: PosePastille, _ k: Double) -> PosePastille {
        PosePastille(x: x + (b.x - x) * k, largeur: largeur + (b.largeur - largeur) * k)
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var onglet = 0

    var body: some View {
        PastilleGlissante(
            choix: [0, 1, 2],
            selection: $onglet,
            marge: 8,
            fond: AnyShapeStyle(theme == .dark ? Color(red: 0.173, green: 0.173, blue: 0.192) : Color(red: 0.882, green: 0.839, blue: 0.741)),
            pastille: AnyShapeStyle(theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89))
        ) { i, choisi in
            Capsule().fill(.primary.opacity(choisi ? 0.95 : 0.42)).frame(width: 66, height: 11)
                .accessibilityLabel("Onglet \(i + 1)")
        }
        .frame(width: 448, height: 76)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

#Preview { Essai() }
