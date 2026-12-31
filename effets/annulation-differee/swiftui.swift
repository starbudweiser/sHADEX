import SwiftUI

/// Annulation différée (sHADEX)
/// La ligne supprimée laisse place à un message « annuler » dont la barre s'écoule.
/// Le survol et le clavier suspendent le décompte ; Échap ou ⌘Z annulent.
struct AnnulationDifferee<Message: View>: ViewModifier {
    @Binding var supprime: Bool
    var delai: Double = 5 // sx:delai
    var epaisseur: Double = 3 // sx:barre
    var suspendre = true // sx:pause
    var accent = Color(red: 0.984, green: 0.749, blue: 0.141)
    /// Appelé une fois le délai écoulé : l'action est acquise.
    var expirer: () -> Void
    @ViewBuilder var message: Message

    @State private var reste = 1.0
    @State private var depart: Date?
    @State private var survol = false
    @FocusState private var clavier: Bool
    @Environment(\.accessibilityReduceMotion) private var calme

    init(supprime: Binding<Bool>, expirer: @escaping () -> Void, @ViewBuilder message: () -> Message) {
        _supprime = supprime
        self.expirer = expirer
        self.message = message()
    }

    private var glisse: Animation? { calme ? nil : .timingCurve(0.2, 0.8, 0.2, 1, duration: 0.35) }
    private func fondu(_ d: Double) -> Animation? { calme ? nil : .timingCurve(0.25, 0.1, 0.25, 1, duration: d) }

    func body(content: Content) -> some View {
        content
            .disabled(supprime)
            .accessibilityHidden(supprime)
            .animation(glisse) { $0.offset(x: supprime && !calme ? 24 : 0) }
            .animation(fondu(0.3)) { $0.opacity(supprime ? 0 : 1) }
            .overlay {
                bandeau
                    .disabled(!supprime)
                    .allowsHitTesting(supprime)
                    .accessibilityHidden(!supprime)
                    .animation(glisse) { $0.offset(y: supprime || calme ? 0 : 14) }
                    .animation(fondu(0.25)) { $0.opacity(supprime ? 1 : 0) }
            }
            .task(id: [supprime, suspendre && (survol || clavier)]) { await decompter() }
    }

    private var bandeau: some View {
        let forme = RoundedRectangle(cornerRadius: 20)
        return HStack(spacing: 20) {
            message
            Spacer(minLength: 0)
            Button("Annuler", systemImage: "arrow.uturn.backward", action: annuler)
                .buttonStyle(.bordered)
                .controlSize(.large)
                .keyboardShortcut("z")
                .focused($clavier)
        }
        .padding(.horizontal, 20)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background { Button("Annuler", action: annuler).keyboardShortcut(.cancelAction).opacity(0).accessibilityHidden(true) }
        .overlay(alignment: .bottom) {
            TimelineView(.animation(paused: depart == nil)) { temps in
                Rectangle().fill(accent).scaleEffect(x: part(a: temps.date), anchor: .leading)
            }
            .frame(height: epaisseur)
        }
        .clipShape(forme)
        .overlay(forme.strokeBorder(.primary.opacity(0.1)))
        .background(forme.fill(.background).shadow(color: .black.opacity(0.18), radius: 12, y: 8))
        .onHover { survol = $0 }
    }

    /// Part du délai encore disponible à un instant donné.
    private func part(a date: Date) -> Double {
        max(0, reste - (depart.map { date.timeIntervalSince($0) } ?? 0) / delai)
    }

    /// Reprend le décompte là où il en était, ou le fige pendant une suspension.
    private func decompter() async {
        guard supprime else { (reste, depart, survol) = (1, nil, false); return }
        (reste, depart) = (part(a: .now), nil)
        guard !(suspendre && (survol || clavier)) else { return }
        depart = .now
        try? await Task.sleep(for: .seconds(reste * delai))
        if !Task.isCancelled { (reste, depart) = (0, nil); expirer() }
    }

    private func annuler() { supprime = false }
}

extension View {
    /// Passer « supprime » à vrai masque la vue et montre le message à sa place.
    func annulationDifferee(_ supprime: Binding<Bool>, expirer: @escaping () -> Void, @ViewBuilder message: () -> some View) -> some View {
        modifier(AnnulationDifferee(supprime: supprime, expirer: expirer, message: message))
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var supprime = false
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let forme = RoundedRectangle(cornerRadius: 20)
        HStack(spacing: 18) {
            Image(systemName: "doc.text").font(.title2).foregroundStyle(.secondary)
            Text("Compte rendu de mars").font(.title3)
            Spacer()
            Button { supprime = true } label: {
                Image(systemName: "trash").font(.title3).frame(width: 50, height: 50).background(.primary.opacity(0.08), in: .rect(cornerRadius: 14))
            }
            .buttonStyle(.plain)
            .accessibilityLabel("Supprimer")
        }
        .padding(.init(top: 0, leading: 24, bottom: 0, trailing: 16))
        .frame(width: 420, height: 84)
        .background(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: forme)
        .overlay(forme.strokeBorder(.primary.opacity(0.1)))
        // pour l'essai, la ligne revient une fois le délai passé
        .annulationDifferee($supprime, expirer: { supprime = false }) {
            Label("Document supprimé", systemImage: "trash.circle.fill").font(.title3)
        }
        .backgroundStyle(theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89))
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

#Preview { Essai() }
