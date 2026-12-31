import SwiftUI

/// Zone de dépôt (sHADEX)
/// La cible s'éveille à mesure qu'un fichier approche, puis l'accueille.
struct ZoneDeDepot<Legende: View>: View {
    /// Éveil et réception : à lire, ou à piloter pour un aperçu.
    @Binding var etat: EtatDuDepot
    var portee: Double = 120 // sx:portee
    var grossir: Double = 0.04 // sx:grossir
    var teinte: Double = 12 // sx:teinte
    var accent = Color(red: 0.984, green: 0.749, blue: 0.141)
    var signe = 84.0
    /// Fichiers déposés.
    var recevoir: ([URL]) -> Void
    /// Clic, Espace ou VoiceOver : ouvrir ici un sélecteur, par exemple avec .fileImporter.
    var choisir: () -> Void
    @ViewBuilder var legende: Legende

    @Environment(\.accessibilityReduceMotion) private var calme

    init(_ etat: Binding<EtatDuDepot>, recevoir: @escaping ([URL]) -> Void, choisir: @escaping () -> Void, @ViewBuilder legende: () -> Legende) {
        _etat = etat
        self.recevoir = recevoir
        self.choisir = choisir
        self.legende = legende()
    }

    private func courbe(_ d: Double) -> Animation? { calme ? nil : .timingCurve(0.2, 0.8, 0.2, 1, duration: d) }
    private var fondu: Animation { .timingCurve(0.25, 0.1, 0.25, 1, duration: 0.25) }

    var body: some View {
        let forme = RoundedRectangle(cornerRadius: 18)
        let p = etat.eveil
        Button(action: choisir) {
            VStack(spacing: 18) {
                symbole
                legende
            }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .background {
                forme.fill(.background)
                forme.fill(accent.opacity(p * teinte / 100))
            }
            .overlay { forme.strokeBorder(.primary.opacity(0.22), style: StrokeStyle(lineWidth: 1.5, dash: [6, 6])) }
            .overlay { forme.strokeBorder(accent, lineWidth: 1.5).opacity(p) }
            .contentShape(forme)
            .animation(fondu, value: p)
        }
        .buttonStyle(.plain)
        .dropDestination(for: URL.self) { fichiers, _ in
            etat = EtatDuDepot(recu: true)
            recevoir(fichiers)
            return true
        } isTargeted: { dessus in
            etat.eveil = dessus ? 1 : 0
            if dessus { etat.recu = false }
        }
        .animation(courbe(0.25)) { $0.scaleEffect(calme ? 1 : 1 + p * grossir) }
        // autour de la cible, une couronne sans effet sur la mise en page mesure l'approche
        .background {
            GeometryReader { cadre in
                Color.clear
                    .onDrop(of: [.fileURL], delegate: Approche(portee: portee, cible: cadre.size, etat: $etat))
                    .padding(-portee)
            }
        }
        .task(id: etat.recu) {
            guard etat.recu else { return }
            try? await Task.sleep(for: .seconds(1.6))
            if !Task.isCancelled { etat.recu = false }
        }
    }

    /// Bac, flèche qui se soulève, puis document reçu : dessinés dans un carré de 48.
    private var symbole: some View {
        let u = signe / 48
        let trait = StrokeStyle(lineWidth: 2 * u, lineCap: .round, lineJoin: .round)
        return ZStack {
            TraitDepot { $0.move(to: .init(x: 10, y: 31)); $0.addLine(to: .init(x: 10, y: 37)); $0.addArc(tangent1End: .init(x: 10, y: 40), tangent2End: .init(x: 13, y: 40), radius: 3); $0.addLine(to: .init(x: 35, y: 40)); $0.addArc(tangent1End: .init(x: 38, y: 40), tangent2End: .init(x: 38, y: 37), radius: 3); $0.addLine(to: .init(x: 38, y: 31)) }
                .stroke(style: trait)
            TraitDepot { $0.move(to: .init(x: 24, y: 8)); $0.addLine(to: .init(x: 24, y: 30)); $0.addLines([.init(x: 16, y: 22), .init(x: 24, y: 30), .init(x: 32, y: 22)]) }
                .stroke(style: trait)
                .animation(courbe(0.35)) { $0.offset(y: calme ? 0 : -5 * u * etat.eveil) }
                .animation(calme ? nil : fondu) { $0.opacity(etat.recu ? 0 : 1) }
            TraitDepot { $0.addLines([.init(x: 17, y: 8), .init(x: 27, y: 8), .init(x: 33, y: 14), .init(x: 33, y: 32), .init(x: 17, y: 32)]); $0.closeSubpath(); $0.addLines([.init(x: 27, y: 8), .init(x: 27, y: 14), .init(x: 33, y: 14)]); $0.addLines([.init(x: 21, y: 24), .init(x: 24, y: 27), .init(x: 29, y: 21)]) }
                .stroke(style: trait)
                .animation(courbe(0.4)) { $0.offset(y: etat.recu || calme ? 0 : -10 * u) }
                .animation(calme ? nil : fondu) { $0.opacity(etat.recu ? 1 : 0) }
        }
        .frame(width: signe, height: signe)
        .accessibilityHidden(true)
    }
}

/// À garder en @State. « eveil » va de 0 (rien) à 1 (fichier au-dessus).
struct EtatDuDepot: Equatable {
    var eveil = 0.0
    var recu = false
}

/// À distance, la cible s'éveille à demi, selon la distance à son bord.
private struct Approche: DropDelegate {
    let portee: Double
    let cible: CGSize
    @Binding var etat: EtatDuDepot

    func dropUpdated(info: DropInfo) -> DropProposal? {
        let (x, y) = (info.location.x - portee, info.location.y - portee)
        let distance = hypot(max(-x, 0, x - cible.width), max(-y, 0, y - cible.height))
        if distance > 0 { etat = EtatDuDepot(eveil: 0.6 * max(0, 1 - distance / max(1, portee))) }
        return DropProposal(operation: .cancel)
    }
    func dropExited(info: DropInfo) { etat.eveil = 0 }
    func performDrop(info: DropInfo) -> Bool { false }
}

private struct TraitDepot: Shape {
    let dessin: @Sendable (inout Path) -> Void

    func path(in cadre: CGRect) -> Path {
        var p = Path()
        dessin(&p)
        return p.applying(CGAffineTransform(scaleX: cadre.width / 48, y: cadre.height / 48))
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var depot = EtatDuDepot()
    @State private var nom = ""
    @Environment(\.colorScheme) private var theme

    var body: some View {
        ZoneDeDepot($depot) { fichiers in
            nom = fichiers.first?.lastPathComponent ?? ""
        } choisir: {
            // pour l'essai, un clic montre un dépôt ; dans une appli, ouvrir .fileImporter
            Task {
                for (pause, etat) in [(0.1, EtatDuDepot(eveil: 0.35)), (0.35, EtatDuDepot(eveil: 1)), (0.55, EtatDuDepot(recu: true))] {
                    try? await Task.sleep(for: .seconds(pause))
                    depot = etat
                }
            }
        } legende: {
            Text(nom.isEmpty ? "Déposez un fichier ici" : nom).foregroundStyle(.secondary)
        }
        .backgroundStyle(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89))
        .frame(width: 340, height: 220)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

#Preview { Essai() }
