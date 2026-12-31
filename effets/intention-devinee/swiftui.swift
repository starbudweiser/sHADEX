import SwiftUI

/// Intention devinée (sHADEX)
/// La vitesse et la direction du curseur désignent la cible probable, préparée avant qu'il arrive.
struct IntentionDevinee<Contenu: View>: View {
    var anticipation: Double = 0.32 // sx:anticipation/1000
    var fermete: Double = 30 // sx:fermete
    var teinte: Double = 12 // sx:teinte
    var trace: Double = 35 // sx:trace
    var accent = Color(red: 0.984, green: 0.749, blue: 0.141)
    /// Curseur simulé, pour une démonstration ou un test.
    var simule: CGPoint?
    /// Reçoit l'identifiant de la cible retenue, ou nil : c'est le moment de précharger son contenu.
    var preparer: (AnyHashable?) -> Void
    @ViewBuilder var contenu: Contenu

    @State private var devin = Devin()
    @Environment(\.accessibilityReduceMotion) private var calme

    init(simule: CGPoint? = nil, preparer: @escaping (AnyHashable?) -> Void = { _ in }, @ViewBuilder contenu: () -> Contenu) {
        self.simule = simule
        self.preparer = preparer
        self.contenu = contenu()
    }

    var body: some View {
        contenu
            .environment(\.intention, ContexteIntention(devin: devin, teinte: teinte / 100, accent: accent))
            .overlay {
                if !calme && trace > 0 {
                    TracePrevue(devin: devin)
                        .opacity(devin.vise ? trace / 100 : 0)
                        .animation(.easeOut(duration: devin.vise ? 0.15 : 0.3), value: devin.vise)
                }
            }
            .contentShape(Rectangle())
            .coordinateSpace(.named(Devin.espace))
            .onContinuousHover(coordinateSpace: .named(Devin.espace)) { phase in
                if case .active(let p) = phase { devin.suivre(p, anticipation, fermete) } else { devin.quitter() }
            }
            .onChange(of: simule) { if let simule { devin.suivre(simule, anticipation, fermete) } }
            .onChange(of: devin.prete) { preparer(devin.prete) }
    }
}

extension View {
    /// À poser sur chaque cible, à l'intérieur de IntentionDevinee. Le fond suit .backgroundStyle().
    func cibleProbable(_ id: some Hashable, rayon: Double = 13) -> some View {
        modifier(CibleProbable(id: id, rayon: rayon))
    }
}

private struct CibleProbable: ViewModifier {
    let id: AnyHashable
    let rayon: Double
    @Environment(\.intention) private var contexte
    @FocusState private var clavier: Bool
    @Environment(\.accessibilityReduceMotion) private var calme

    init(id: some Hashable, rayon: Double) { (self.id, self.rayon) = (AnyHashable(id), rayon) }

    func body(content: Content) -> some View {
        let prete = contexte?.devin.prete == id
        let forme = RoundedRectangle(cornerRadius: rayon)
        let accent = contexte?.accent ?? .primary
        content
            .background {
                forme.fill(.background).shadow(color: .black.opacity(prete ? 0.14 : 0), radius: 6, y: 4)
                forme.fill(accent.opacity(prete ? contexte?.teinte ?? 0 : 0))
            }
            .overlay { forme.strokeBorder(prete ? accent.opacity(0.7) : .primary.opacity(0.1)) }
            .animation(calme ? nil : .timingCurve(0.25, 0.1, 0.25, 1, duration: 0.22), value: prete)
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .named(Devin.espace)) } action: { contexte?.devin.cadres[id] = $0 }
            .onDisappear { contexte?.devin.cadres[id] = nil }
            .animation(calme ? nil : .timingCurve(0.2, 0.8, 0.25, 1, duration: 0.22)) { $0.offset(y: prete && !calme ? -1 : 0) }
            .focused($clavier)
            .onChange(of: clavier) { contexte?.devin.auClavier(id, clavier) }
    }
}

private struct ContexteIntention {
    let devin: Devin
    let teinte: Double
    let accent: Color
}

private extension EnvironmentValues {
    @Entry var intention: ContexteIntention?
}

private struct TracePrevue: View {
    let devin: Devin

    var body: some View {
        ZStack {
            Path { $0.addLines([devin.depart, devin.arrivee]) }.stroke(style: StrokeStyle(lineWidth: 1.5, lineCap: .round, dash: [3, 5]))
            Path(ellipseIn: CGRect(x: devin.arrivee.x - 4, y: devin.arrivee.y - 4, width: 8, height: 8)).stroke(lineWidth: 1.5)
        }
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }
}

/// Lecture de la trajectoire. Aucune boucle : un calcul par mouvement, un seul délai après le dernier.
@MainActor @Observable private final class Devin {
    nonisolated static let espace = "shadex.intention"
    private(set) var prete: AnyHashable?
    private(set) var vise = false
    private(set) var depart = CGPoint.zero
    private(set) var arrivee = CGPoint.zero
    @ObservationIgnored var cadres: [AnyHashable: CGRect] = [:]
    @ObservationIgnored private var points: [(p: CGPoint, t: Double)] = []
    @ObservationIgnored private var rivale: (id: AnyHashable, depuis: Double)?
    @ObservationIgnored private var delai: Task<Void, Never>?

    /// Note d'une cible vue depuis p à la vitesse v (points par ms) : 0 hors de portée, 2 curseur dessus.
    private func noter(_ b: CGRect, _ p: CGPoint, _ v: CGVector, _ vitesse: Double, _ anticipation: Double) -> Double {
        if b.contains(p) { return 2 }
        if vitesse < 0.08 { return 0 }
        let (dx, dy) = (min(b.maxX, max(b.minX, p.x)) - p.x, min(b.maxY, max(b.minY, p.y)) - p.y)
        let distance = hypot(dx, dy), portee = vitesse * anticipation * 1000 + 24
        if distance > portee * 1.6 { return 0 }
        func ecart(_ x: Double, _ y: Double) -> Double { acos(min(1, max(-1, (x * v.dx + y * v.dy) / (max(hypot(x, y), 0.001) * vitesse)))) }
        let bord = ecart(dx, dy)
        if bord > 1.2 { return 0 }
        // à alignement comparable, la plus proche l'emporte
        return (exp(-pow(ecart(b.midX - p.x, b.midY - p.y) / 0.55, 2)) * 0.6 + exp(-pow(bord / 0.35, 2)) * 0.4) / (1 + distance / portee)
    }

    func suivre(_ p: CGPoint, _ anticipation: Double, _ fermete: Double) {
        delai?.cancel()
        let t = ProcessInfo.processInfo.systemUptime * 1000
        points.append((p, t))
        points.removeAll { t - $0.t > 90 }
        let dt = t - points[0].t
        let v = dt > 8 ? CGVector(dx: (p.x - points[0].p.x) / dt, dy: (p.y - points[0].p.y) / dt) : .zero
        let vitesse = hypot(v.dx, v.dy)
        let notes = cadres.mapValues { noter($0, p, v, vitesse, anticipation) }
        let (meilleure, note) = notes.max { $0.value < $1.value } ?? ("", 0)
        // la rivale doit dépasser la cible tenue d'une marge, et le rester un instant
        if note == 2 {
            (prete, rivale) = (meilleure, nil)
        } else if note > 0.3, meilleure != prete, note > (prete.flatMap { notes[$0] } ?? 0) * (1 + fermete / 100) {
            if rivale?.id != meilleure { rivale = (meilleure, t) }
            if t - (rivale?.depuis ?? t) >= 40 + fermete { (prete, rivale) = (meilleure, nil) }
        } else { rivale = nil }
        if let b = prete.flatMap({ cadres[$0] }), note != 2, vitesse >= 0.08 {
            (depart, arrivee, vise) = (p, CGPoint(x: b.midX, y: min(b.maxY - 6, max(b.minY + 6, p.y))), true)
        } else if vise { vise = false }
        // à l'arrêt, le tracé s'efface ; loin de tout, la préparation finit par se relâcher
        delai = Task {
            try? await Task.sleep(for: .milliseconds(140))
            if Task.isCancelled { return }
            (vise, points, rivale) = (false, [], nil)
            if let dessous = cadres.first(where: { $0.value.contains(p) }) { prete = dessous.key; return }
            try? await Task.sleep(for: .milliseconds(800))
            if !Task.isCancelled { prete = nil }
        }
    }

    func quitter() {
        delai?.cancel()
        (vise, points, rivale, prete) = (false, [], nil, nil)
    }

    /// Au clavier, aucune prévision : la cible qui a le focus est celle qu'on prépare.
    func auClavier(_ id: AnyHashable, _ dessus: Bool) {
        if dessus { quitter(); prete = id } else if prete == id { prete = nil }
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var curseur: CGPoint?
    @State private var trajet: Task<Void, Never>?
    @Environment(\.colorScheme) private var theme

    var body: some View {
        GeometryReader { cadre in
            let (l, h) = (cadre.size.width, cadre.size.height)
            IntentionDevinee(simule: curseur) {
                LazyVGrid(columns: Array(repeating: GridItem(.fixed(135), spacing: 22), count: 3), spacing: 40) {
                    ForEach(0..<6) { i in
                        Button { jouer(l, h) } label: {
                            VStack(alignment: .leading, spacing: 4) {
                                Text(["Boîte", "Envoyés", "Brouillons", "Photos", "Notes", "Archives"][i]).font(.headline)
                                Text(["12 lettres", "3 lettres", "2 lettres", "48 images", "9 pages", "Vide"][i]).font(.subheadline).foregroundStyle(.secondary)
                            }
                            .frame(maxWidth: .infinity, minHeight: 72, alignment: .leading)
                            .padding(.leading, 16)
                            .contentShape(Rectangle())
                        }
                        .buttonStyle(.plain)
                        .cibleProbable(i)
                    }
                }
                .padding(.bottom, 90)
                .frame(width: l, height: h)
                .contentShape(Rectangle())
                .onTapGesture { jouer(l, h) }
            }
            .backgroundStyle(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89))
            .overlay(alignment: .topLeading) {
                if let curseur { Image(systemName: "cursorarrow").offset(x: curseur.x, y: curseur.y).allowsHitTesting(false) }
            }
        }
    }

    /// Un clic lance un curseur simulé vers deux cibles, du bas vers la grille.
    private func jouer(_ l: Double, _ h: Double) {
        func centre(_ i: Int) -> CGPoint { CGPoint(x: l / 2 + Double(i % 3 - 1) * 157, y: h / 2 - 45 + (Double(i / 3) - 0.5) * 112) }
        trajet?.cancel()
        trajet = Task {
            for (a, b) in [(CGPoint(x: l * 0.2, y: h * 0.96), centre(4)), (centre(4), centre(2))] {
                for k in 0...47 {
                    let u = Double(k) / 47, e = u * u * (3 - 2 * u)
                    curseur = CGPoint(x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e)
                    try? await Task.sleep(for: .milliseconds(16))
                    if Task.isCancelled { return }
                }
                try? await Task.sleep(for: .milliseconds(350))
            }
            curseur = nil
        }
    }
}

#Preview { Essai() }
