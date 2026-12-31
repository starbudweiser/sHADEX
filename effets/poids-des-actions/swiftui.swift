import SwiftUI

/// Le poids des actions (sHADEX)
/// Glisser pour confirmer, avec une résistance et une inertie qui grandissent avec le nombre d'éléments touchés.
/// Relâcher avant le bout annule. Clavier : maintenir Flèche droite, Fin, Espace ou Entrée.
struct GlissiereDePoids: View {
    /// Nombre d'éléments touchés par l'action.
    let poids: Int
    var duree: Double = 1.6 // sx:duree
    var plafond: Double = 500 // sx:plafond
    var inertie: Double = 0.6 // sx:inertie
    var couleur = Color(red: 0.878, green: 0.384, blue: 0.353) // sx:couleur
    var hauteur = 58.0
    let confirmer: () -> Void

    @State private var m = MouvementDuPoids()
    @State private var arme = false
    @State private var largeur = 0.0
    @State private var attente: Task<Void, Never>?
    @FocusState private var clavier: Bool
    @Environment(\.accessibilityReduceMotion) private var calme
    @Environment(\.colorScheme) private var theme

    init(poids: Int, confirmer: @escaping () -> Void) {
        self.poids = poids
        self.confirmer = confirmer
    }

    /// Poids ressenti, de 0 à 1 : l'échelle est logarithmique.
    private var w: Double { min(1, log(Double(max(1, poids))) / log(max(2, plafond))) }
    private var leger: Bool { w < 0.15 }
    private var haut: Double { hauteur * (1 + w * 0.22) }
    private var course: Double { max(1, largeur - haut) }
    private var vert: Color { theme == .dark ? Color(red: 0.188, green: 0.82, blue: 0.345) : Color(red: 0.153, green: 0.376, blue: 0.22) }

    var body: some View {
        ZStack(alignment: .leading) {
            Capsule().fill(.primary.opacity(0.09)).strokeBorder(.primary.opacity(0.08))
            Capsule().fill(couleur.opacity(0.24)).frame(width: haut + course * m.x)
            // le lien et le point montrent où est le doigt quand la poignée peine à suivre
            let ecart = max(0, m.cible - m.x)
            Rectangle().fill(couleur).frame(width: course * ecart, height: 2).offset(x: haut / 2 + course * m.x).opacity(min(1, ecart * 3))
            Circle().strokeBorder(couleur, lineWidth: 2).frame(width: 14, height: 14).offset(x: haut / 2 + course * (m.x + ecart) - 7).opacity(min(1, ecart * 8))
            poignee.offset(x: 4 + course * m.x)
        }
        .frame(height: haut)
        .onGeometryChange(for: Double.self) { $0.size.width } action: { largeur = $0 }
        .background {
            // l'horloge ne tourne que pendant le mouvement
            TimelineView(.animation(paused: !m.enMarche)) { temps in
                Color.clear.onChange(of: temps.date) { avancer(temps.date) }
            }
        }
        .onChange(of: poids) { remettre() }
        .sensoryFeedback(.success, trigger: m.fait) { _, fait in fait }
        .accessibilityElement()
        .accessibilityLabel("Glisser pour confirmer, \(poids) élément\(poids > 1 ? "s" : "")")
        .accessibilityValue(m.fait ? "Action confirmée" : "")
        .accessibilityAddTraits(.isButton)
        .accessibilityAction { activer() }
    }

    private var poignee: some View {
        let d = haut - 8
        return Image(systemName: m.fait ? "checkmark" : "chevron.right")
            .font(.system(size: d * 0.34, weight: .semibold))
            .foregroundStyle(m.fait ? AnyShapeStyle(.background) : AnyShapeStyle(.primary))
            .frame(width: d, height: d)
            .background {
                if m.fait {
                    Circle().fill(vert)
                } else {
                    Circle().fill(couleur).padding(-(1 + w * 2)).shadow(color: .black.opacity(0.28), radius: 2 + w * 6, y: 1 + w * 5)
                    Circle().fill(.background)
                }
            }
            .overlay { if arme { Circle().stroke(couleur, style: StrokeStyle(lineWidth: 2, dash: [4, 4])).padding(-5) } }
            .contentShape(Circle())
            .gesture(DragGesture(minimumDistance: 0, coordinateSpace: .global).onChanged(tirer).onEnded { _ in lacher(annule: false) })
            .focusable(interactions: .activate)
            .focused($clavier)
            .onChange(of: clavier) { if !clavier { lacher(annule: true) } }
            .onKeyPress(keys: [.rightArrow, .end, .space, .return], phases: [.down, .up]) { touche in
                if touche.phase == .up { lacher(annule: false) } else { saisir(); m.viser(1) }
                return .handled
            }
            .onKeyPress(.escape) { guard m.tenu else { return .ignored }; lacher(annule: true); return .handled }
    }

    private func tirer(_ geste: DragGesture.Value) {
        saisir()
        let vise = min(1, max(0, m.base + geste.translation.width / course))
        m.viser(vise > 0.97 ? 1 : vise)
    }

    private func saisir() {
        guard !m.tenu else { return }
        if m.fait { remettre() }
        attente?.cancel()
        (arme, m.tenu, m.lance, m.base) = (false, true, false, m.x)
    }

    private func lacher(annule: Bool) {
        guard m.tenu else { return }
        m.tenu = false
        // action légère : un geste vif jusqu'au bout suffit, même si la poignée n'est pas encore arrivée
        if !annule && leger && m.cible >= 0.9 {
            m.lance = true
            m.viser(1)
        } else if calme { remettre() } else { m.viser(0) }
    }

    /// Une image : la poignée va vers la cible, à une vitesse plafonnée par le poids.
    private func avancer(_ date: Date) {
        let pleine = 0.12 + w * w * (duree - 0.12)
        m.avancer(a: date, plafond: 1 / (m.cible > m.x ? pleine : 0.18 + w * 0.3), inertie: calme ? 0 : 0.012 + inertie * w * 0.22)
        if m.x >= 0.995 && m.cible >= 0.995 && !m.fait && (m.tenu || m.lance) { conclure() }
    }

    private func conclure() {
        (m, arme) = (MouvementDuPoids(x: 1, cible: 1, fait: true), false)
        confirmer()
        attente?.cancel()
        attente = Task {
            try? await Task.sleep(for: .seconds(1.6))
            if !Task.isCancelled { remettre() }
        }
    }

    private func remettre() {
        attente?.cancel()
        (m, arme) = (MouvementDuPoids(), false)
    }

    /// VoiceOver : deux activations, sauf pour une action légère.
    private func activer() {
        if leger || arme { return conclure() }
        arme = true
        AccessibilityNotification.Announcement("\(poids) éléments concernés. Activer une seconde fois pour confirmer.").post()
        attente = Task {
            try? await Task.sleep(for: .seconds(6))
            if !Task.isCancelled { arme = false }
        }
    }
}

/// Position, vitesse et cible, de 0 à 1 le long de la course.
private struct MouvementDuPoids {
    var x = 0.0, v = 0.0, cible = 0.0, base = 0.0
    var tenu = false, lance = false, fait = false, enMarche = false
    var avant: Date?

    mutating func viser(_ but: Double) {
        cible = but
        if !enMarche { (enMarche, avant) = (true, nil) }
    }

    mutating func avancer(a date: Date, plafond: Double, inertie tau: Double) {
        guard enMarche else { return }
        let dt = min(0.05, max(0, avant.map { date.timeIntervalSince($0) } ?? 0.016))
        avant = date
        guard dt > 0 else { return }
        let voulue = max(-plafond, min(plafond, ((cible >= 1 ? 1.15 : cible) - x) / max(dt, 0.03 + tau)))
        v = tau > 0 ? v + (voulue - v) * (1 - exp(-dt / tau)) : voulue
        x += v * dt
        if x <= 0 { (x, v) = (0, max(0, v)) }
        if x >= 1 { (x, v) = (1, 0) }
        if abs(cible - x) < 0.002 && abs(v) < 0.02 { (x, v) = (cible, 0) }
        enMarche = x != cible || v != 0
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var poids = 500
    @Environment(\.colorScheme) private var theme

    var body: some View {
        VStack(spacing: 28) {
            HStack(spacing: 18) {
                Text("\(poids)").font(.system(size: 52, weight: .bold)).monospacedDigit()
                VStack(alignment: .leading, spacing: 3) {
                    Text(poids > 1 ? "fichiers sélectionnés" : "fichier sélectionné").font(.headline)
                    Text(poids > 1 ? "Glisser pour les supprimer" : "Glisser pour le supprimer").foregroundStyle(.secondary)
                }
                Spacer(minLength: 0)
            }
            GlissiereDePoids(poids: poids) {}
            // même glissière, trois ampleurs
            Picker("Nombre de fichiers", selection: $poids) { ForEach([1, 40, 500], id: \.self) { Text("\($0)") } }.pickerStyle(.segmented).labelsHidden()
        }
        .padding(30)
        .frame(width: 400)
        .background(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 26))
        .overlay(RoundedRectangle(cornerRadius: 26).strokeBorder(.primary.opacity(0.1)))
        .backgroundStyle(theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89))
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

#Preview { Essai() }
