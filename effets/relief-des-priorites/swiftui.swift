import SwiftUI

/// Relief des priorités (sHADEX)
/// La hauteur de chaque bloc est sa priorité, de 1 à 5, sous une même lumière rasante. Un clic le monte d'un cran.
///
/// La molette de la version web devient ici un glisser vertical, qui marche aussi au doigt.
struct ReliefDesPriorites<Donnee: Identifiable, Ligne: View>: View {
    /// Huit blocs au plus.
    var elements: [Donnee]
    var priorite: (Donnee) -> Int
    /// Demande une nouvelle priorité : à l'appli de l'enregistrer.
    var changer: (Donnee, Int) -> Void
    var hauteurLigne: CGFloat = 43
    var espacement: CGFloat = 16
    var arrondi: CGFloat = 10
    /// Matière des blocs ; sans valeur, une pierre mate adaptée au thème.
    var matiere: Color?
    var hauteur: Double = 34 // sx:hauteur
    var rasance: Double = 1.4 // sx:rasance
    var ombre: Double = 0.9 // sx:ombre
    var ressort: Double = 0.4 // sx:ressort
    @ViewBuilder var ligne: (Donnee) -> Ligne

    @Environment(\.colorScheme) private var theme
    @Environment(\.displayScale) private var echelle
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var blocs: [Donnee.ID: (h: Double, v: Double)] = [:] // hauteur de 0 à 1, vitesse
    @State private var bouge = false
    @State private var crans = 0
    @FocusState private var vise: Donnee.ID?

    var body: some View {
        TimelineView(.animation(paused: !bouge)) { temps in
            VStack(spacing: espacement) { ForEach(elements) { bloc($0) } }
                .background { calque }
                .onChange(of: temps.date) { avant, apres in
                    let dt = apres.timeIntervalSince(avant)
                    avancer(dt > 0.1 ? 1 / 60 : dt)
                }
        }
        .onChange(of: elements.map(priorite)) { avant, apres in
            if calme || avant.count != apres.count { blocs = [:] } else {
                for (i, e) in elements.enumerated() where blocs[e.id] == nil { blocs[e.id] = (fraction(avant[i]), 0) }
                bouge = true
            }
        }
    }

    private func bloc(_ e: Donnee) -> some View {
        let z = epaisseur(e), p = priorite(e)
        return ligne(e)
            .frame(maxWidth: .infinity).frame(height: hauteurLigne)
            .overlay { if vise == e.id { RoundedRectangle(cornerRadius: arrondi).strokeBorder(.primary, lineWidth: 2) } }
            .contentShape(.rect)
            .offset(x: z * 0.3, y: z * -0.72) // le contenu reste posé sur la face du dessus
            .onTapGesture { changer(e, p >= 5 ? 1 : p + 1) }
            .gesture(DragGesture(minimumDistance: 8).onChanged { g in
                let n = Int((-g.translation.height / 24).rounded(.towardZero))
                if n != crans { regler(e, p + (n > crans ? 1 : -1)); crans = n }
            }.onEnded { _ in crans = 0 })
            .focusable(interactions: .activate).focused($vise, equals: e.id).focusEffectDisabled()
            .onKeyPress(keys: [.upArrow, .rightArrow, .downArrow, .leftArrow]) { touche in
                regler(e, p + (touche.key == .upArrow || touche.key == .rightArrow ? 1 : -1))
                return .handled
            }
            .accessibilityElement(children: .combine)
            .accessibilityValue("Priorité \(p) sur 5")
            .accessibilityAdjustableAction { regler(e, p + ($0 == .increment ? 1 : -1)) }
    }

    private var calque: some View {
        let marge = (hauteur * max(1, rasance) * 1.1 + 6).rounded(.up), n = hypot(0.55, 1), norme = hypot(1, 1 / rasance)
        return GeometryReader { g in
            let boites = elements.prefix(8).enumerated().flatMap { i, e -> [Float] in
                let y = Double(i) * (hauteurLigne + espacement) + hauteurLigne / 2
                return [Float(g.size.width / 2), Float(marge + y), Float(g.size.width / 2 - marge), Float(hauteurLigne / 2), Float(epaisseur(e))]
            }
            Rectangle().colorEffect(ShaderLibrary.shadexRelief(
                .float(1 / echelle), .floatArray(boites), .float(arrondi), .float(min(max(hauteur * 0.07, 0.8), 2.6)), .float(elements.map(epaisseur).max() ?? 1),
                .float3(-0.55 / n / norme, -1 / n / norme, 1 / rasance / norme), .float(ombre), .float(theme == .dark ? 0 : 1), .color(teinte)))
        }
        .padding(-marge)
        .allowsHitTesting(false).accessibilityHidden(true)
    }

    private var teinte: Color { matiere ?? (theme == .dark ? Color(red: 0.392, green: 0.38, blue: 0.369) : Color(red: 0.965, green: 0.925, blue: 0.847)) }
    private func regler(_ e: Donnee, _ p: Int) { let q = min(max(p, 1), 5); if q != priorite(e) { changer(e, q) } }
    /// L'écart entre deux rangs grandit vers le haut : le rang 5 se détache nettement.
    private func fraction(_ p: Int) -> Double { [0.12, 0.27, 0.46, 0.7, 1][min(max(p, 1), 5) - 1] }
    private func epaisseur(_ e: Donnee) -> Double { max(1, (blocs[e.id]?.h ?? fraction(priorite(e))) * hauteur) }

    private func avancer(_ dt: Double) {
        let raideur = 230.0, frein = 2 * sqrt(raideur) * (1.05 - 0.55 * ressort)
        bouge = false
        for e in elements {
            guard var b = blocs[e.id] else { continue }
            let but = fraction(priorite(e))
            for _ in 0..<3 { b.v += ((but - b.h) * raideur - b.v * frein) * dt / 3; b.h += b.v * dt / 3 }
            if abs(but - b.h) > 0.0015 || abs(b.v) > 0.012 { bouge = true; blocs[e.id] = b } else { blocs[e.id] = nil }
        }
    }
}

// MARK: - Essai

private struct EssaiTache: Identifiable { let id: Int, largeur: CGFloat; var priorite: Int }

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var taches = [(5, 0.4), (1, 0.56), (3, 0.46), (4, 0.52), (2, 0.38)].enumerated().map { EssaiTache(id: $0.offset, largeur: $0.element.1, priorite: $0.element.0) }

    var body: some View {
        let accent = theme == .dark ? Color(red: 0.984, green: 0.749, blue: 0.141) : Color(red: 0.851, green: 0.467, blue: 0.024)
        let texte = theme == .dark ? Color(red: 0.894, green: 0.863, blue: 0.796) : Color(red: 0.169, green: 0.149, blue: 0.098)
        ReliefDesPriorites(elements: taches, priorite: \.priorite) { tache, p in
            if let i = taches.firstIndex(where: { $0.id == tache.id }) { taches[i].priorite = p }
        } ligne: { tache in
            HStack(spacing: 18) {
                Circle().fill(tache.priorite == 5 ? accent : .clear).stroke(tache.priorite == 5 ? accent : texte.opacity(0.65), lineWidth: 2.6).frame(width: 16, height: 16)
                Capsule().fill(texte.opacity(0.6)).frame(width: 340 * tache.largeur, height: 7.8)
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 20)
            .accessibilityElement().accessibilityLabel("Tâche \(tache.id + 1)")
        }
        .frame(width: 380)
        .padding(EdgeInsets(top: 36, leading: 35, bottom: 30, trailing: 47))
        .background(theme == .dark ? Color(red: 0.173, green: 0.173, blue: 0.192) : Color(red: 0.882, green: 0.839, blue: 0.741), in: .rect(cornerRadius: 21))
    }
}

#Preview { Essai() }
