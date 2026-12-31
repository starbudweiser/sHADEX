import SwiftUI

/// Validation de champ (sHADEX)
/// Le contour et un signe changent en douceur pendant la saisie, sans secousse.
/// « Juste » est signalé aussitôt ; « à corriger » seulement après une pause ou en quittant le champ.
struct ChampValide: View {
    let titre: String
    @Binding var texte: String
    /// Conseil affiché sous le champ et lu par VoiceOver.
    let conseil: String
    var duree: Double = 0.3 // sx:duree
    var patience: Double = 0.9 // sx:patience
    var couleur = Color(red: 0.851, green: 0.604, blue: 0.239) // sx:couleur
    var aide = true // sx:aide
    var accent = Color(red: 0.984, green: 0.749, blue: 0.141)
    let juste: (String) -> Bool

    private enum Etat { case neutre, juste, corriger }
    @State private var etat = Etat.neutre
    @State private var attente: Task<Void, Never>?
    @FocusState private var clavier: Bool
    @Environment(\.accessibilityReduceMotion) private var calme
    @Environment(\.colorScheme) private var theme

    init(_ titre: String, texte: Binding<String>, conseil: String, juste: @escaping (String) -> Bool) {
        self.titre = titre
        _texte = texte
        self.conseil = conseil
        self.juste = juste
    }

    private var vert: Color { theme == .dark ? Color(red: 0.188, green: 0.82, blue: 0.345) : Color(red: 0.153, green: 0.376, blue: 0.22) }
    private var fondu: Animation { .timingCurve(0.25, 0.1, 0.25, 1, duration: duree) }
    private var contour: Color {
        switch etat {
        case .juste: vert
        case .corriger: couleur
        case .neutre: clavier ? accent : .primary.opacity(0.12)
        }
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(spacing: 10) {
                TextField(titre, text: $texte)
                    .textFieldStyle(.plain)
                    .focused($clavier)
                    .onSubmit(juger)
                    .accessibilityHint(etat == .corriger ? conseil : "")
                ZStack {
                    signe("checkmark", vert, visible: etat == .juste)
                    signe("exclamationmark.circle", couleur, visible: etat == .corriger)
                }
                .accessibilityHidden(true)
            }
            .padding(.leading, 26)
            .padding(.trailing, 20)
            .frame(height: 70)
            .background(.background, in: .rect(cornerRadius: 18))
            .overlay(RoundedRectangle(cornerRadius: 18).strokeBorder(contour, lineWidth: etat == .neutre && !clavier ? 1 : 1.5))
            .animation(fondu, value: etat)
            .animation(fondu, value: clavier)
            .contentShape(Rectangle())
            .onTapGesture { clavier = true }

            Text(conseil)
                .font(.callout)
                .foregroundStyle(couleur.mix(with: .primary, by: 0.25))
                .padding(.horizontal, 6)
                .offset(y: aide && etat == .corriger || calme ? 0 : -4)
                .opacity(aide && etat == .corriger ? 1 : 0)
                .animation(calme ? nil : fondu, value: etat)
                .accessibilityHidden(true)
        }
        .onChange(of: texte) { ecouter() }
        .onChange(of: clavier) { if !clavier { juger() } }
    }

    private func signe(_ nom: String, _ teinte: Color, visible: Bool) -> some View {
        Image(systemName: nom)
            .font(.title2.weight(.semibold))
            .foregroundStyle(teinte)
            .animation(calme ? nil : .timingCurve(0.2, 0.8, 0.2, 1, duration: duree)) { $0.scaleEffect(visible || calme ? 1 : 0.75) }
            .animation(calme ? nil : fondu) { $0.opacity(visible ? 1 : 0) }
    }

    /// Pendant la frappe : la bonne nouvelle tout de suite, l'autre après une pause.
    private func ecouter() {
        attente?.cancel()
        if !texte.isEmpty && juste(texte) { etat = .juste; return }
        etat = .neutre
        guard !texte.isEmpty else { return }
        attente = Task {
            try? await Task.sleep(for: .seconds(patience))
            if !Task.isCancelled { juger() }
        }
    }

    private func juger() {
        attente?.cancel()
        let avant = etat
        etat = texte.isEmpty ? .neutre : juste(texte) ? .juste : .corriger
        if etat == .corriger && avant != .corriger { AccessibilityNotification.Announcement(conseil).post() }
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var adresse = ""
    @State private var demonstration: Task<Void, Never>?
    @Environment(\.colorScheme) private var theme

    var body: some View {
        ChampValide("Adresse électronique", texte: $adresse, conseil: "Il manque la fin de l'adresse, par exemple .fr") {
            $0.wholeMatch(of: #/[^\s@]+@[^\s@]+\.[^\s@]{2,}/#) != nil
        }
        .font(.title2)
        .backgroundStyle(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89))
        .frame(width: 420)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        // un clic à côté du champ rejoue une saisie
        .onTapGesture {
            demonstration?.cancel()
            demonstration = Task {
                for (pause, saisie) in [(0, ""), (0.25, "alex@"), (1.9, "alex@exemple.fr")] {
                    try? await Task.sleep(for: .seconds(pause))
                    if Task.isCancelled { return }
                    adresse = saisie
                }
            }
        }
    }
}

#Preview { Essai() }
