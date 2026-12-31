import SwiftUI

/// Maintenir pour confirmer (sHADEX)
/// Un anneau, ou tout le bouton, se remplit tant qu'on maintient ; relâcher avant la fin annule.
/// Style de bouton : l'action du Button part seulement au bout du maintien.
struct StyleMaintien: PrimitiveButtonStyle {
    /// Symbole SF montré dans l'anneau.
    var signe = "trash"
    var duree: Double = 1.1 // sx:duree
    var couleur = Color(red: 0.878, green: 0.384, blue: 0.353) // sx:couleur
    var fond = false // sx:fond

    func makeBody(configuration: Configuration) -> some View {
        BoutonMaintenu(style: self, configuration: configuration)
    }
}

extension PrimitiveButtonStyle where Self == StyleMaintien {
    static func maintien(_ signe: String) -> StyleMaintien { StyleMaintien(signe: signe) }
}

private struct BoutonMaintenu: View {
    let style: StyleMaintien
    let configuration: PrimitiveButtonStyleConfiguration

    @State private var course = CourseMaintien()
    @State private var fait = false
    @State private var tenu = false
    @State private var sorti = false
    @State private var arme = false
    @State private var attente: Task<Void, Never>?
    @State private var taille = CGSize.zero
    @FocusState private var clavier: Bool
    @Environment(\.accessibilityReduceMotion) private var calme
    @Environment(\.colorScheme) private var theme

    var body: some View {
        // l'image suit l'horloge le temps du maintien et du retour, puis s'arrête
        TimelineView(.animation(paused: !course.enCours)) { bouton(avance: course.valeur(a: $0.date)) }
    }

    private func bouton(avance: Double) -> some View {
        let forme = RoundedRectangle(cornerRadius: 22)
        return HStack(spacing: 18) {
            ZStack {
                if !style.fond {
                    Circle().stroke(.primary.opacity(0.12), lineWidth: 4)
                    Circle().trim(from: 0, to: avance)
                        .stroke(style.couleur, style: StrokeStyle(lineWidth: 4, lineCap: .round))
                        .rotationEffect(.degrees(-90))
                        .opacity(avance)
                }
                Image(systemName: style.signe).opacity(fait ? 0 : 1)
                    .animation(calme ? nil : .timingCurve(0.25, 0.1, 0.25, 1, duration: 0.2), value: fait)
                Image(systemName: "checkmark").fontWeight(.semibold)
                    .animation(calme ? nil : .timingCurve(0.25, 0.1, 0.25, 1, duration: 0.2)) { $0.opacity(fait ? 1 : 0) }
                    .animation(calme ? nil : .timingCurve(0.2, 0.8, 0.2, 1, duration: 0.3)) { $0.scaleEffect(fait || calme ? 1 : 0.7) }
            }
            .font(.title2)
            .frame(width: 58, height: 58)
            configuration.label.font(.title3.weight(.medium))
        }
        .padding(.init(top: 14, leading: 16, bottom: 14, trailing: 28))
        .background {
            Rectangle().fill(.white.opacity(theme == .dark ? 0.07 : 0.55))
            Rectangle().fill(style.couleur.opacity(style.fond ? 0.34 : 0)).scaleEffect(x: avance, anchor: .leading)
        }
        .clipShape(forme)
        .overlay(forme.strokeBorder(.primary.opacity(0.1)))
        .contentShape(forme)
        .onGeometryChange(for: CGSize.self) { $0.size } action: { taille = $0 }
        .gesture(DragGesture(minimumDistance: 0).onChanged(suivre).onEnded { _ in lacher(); sorti = false })
        .focusable(interactions: .activate)
        .focused($clavier)
        .onChange(of: clavier) { if !clavier { lacher() } }
        .onKeyPress(keys: [.space, .return], phases: [.down, .up]) { touche in
            if touche.phase == .up { lacher() } else { commencer() }
            return .handled
        }
        .onKeyPress(.escape) { guard tenu else { return .ignored }; lacher(); return .handled }
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isButton)
        .accessibilityHint("Maintenir pour confirmer")
        .accessibilityAction { activer() }
    }

    /// Sortir du bouton annule, comme relâcher.
    private func suivre(_ geste: DragGesture.Value) {
        if !CGRect(origin: .zero, size: taille).contains(geste.location) { sorti = true; lacher() } else if !sorti { commencer() }
    }

    private func commencer() {
        guard !tenu, !fait else { return }
        attente?.cancel()
        tenu = true
        course.partir(vers: 1, en: style.duree)
        attente = Task {
            try? await Task.sleep(for: .seconds(style.duree))
            if !Task.isCancelled { confirmer() }
        }
    }

    private func lacher() {
        if tenu { remettre() }
    }

    private func confirmer() {
        tenu = false
        fait = true
        course = CourseMaintien(de: 1, vers: 1)
        configuration.trigger()
        attente = Task {
            try? await Task.sleep(for: .seconds(1.5))
            if !Task.isCancelled { remettre() }
        }
    }

    private func remettre() {
        attente?.cancel()
        (tenu, fait, arme) = (false, false, false)
        course.partir(vers: 0, en: calme ? 0 : 0.3)
        attente = Task {
            try? await Task.sleep(for: .seconds(0.35))
            if !Task.isCancelled { course.enCours = false }
        }
    }

    /// VoiceOver ne maintient pas : la première activation prévient, la seconde confirme.
    private func activer() {
        if arme { return confirmer() }
        arme = true
        AccessibilityNotification.Announcement("Activer une seconde fois pour confirmer").post()
    }
}

/// Remplissage en cours : régulier à l'aller, amorti au retour, toujours repris là où il en est.
private struct CourseMaintien {
    var de = 0.0
    var vers = 0.0
    var debut = Date.distantPast
    var duree = 0.0
    var enCours = false

    func valeur(a date: Date) -> Double {
        let t = duree > 0 ? min(1, max(0, date.timeIntervalSince(debut) / duree)) : 1
        return de + (vers - de) * (vers > de ? t : 1 - (1 - t) * (1 - t))
    }

    mutating func partir(vers but: Double, en secondes: Double) {
        self = CourseMaintien(de: valeur(a: .now), vers: but, debut: .now, duree: secondes, enCours: true)
    }
}

// MARK: - Essai

struct Essai: View {
    var body: some View {
        VStack(spacing: 28) {
            Button("Vider la corbeille") {}.buttonStyle(.maintien("trash"))
            Button("Réinitialiser") {}.buttonStyle(StyleMaintien(signe: "arrow.counterclockwise", fond: true))
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

#Preview { Essai() }
