import SwiftUI

/// Trace tiède (sHADEX)
/// Le document garde la chaleur des lignes où l'on s'est arrêté, puis elle refroidit : `page.traceTiede(memoire)`.
struct TraceTiede: ViewModifier {
    var memoire: MemoireTiede
    var marge: CGFloat = 20 // place du repère de lecture
    var force: Double = 0.9 // sx:force
    var portee: Double = 0.45 // sx:portee
    var refroidir: Double = 45 // sx:refroidir

    @State private var actif = false
    @State private var avant: Date?
    @State private var vitesse: CGFloat = 0
    @State private var dernier: CGFloat = 0
    @State private var dedans = false
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        content
            .backgroundPreferenceValue(Text.LayoutKey.self) { textes in
                GeometryReader { g in
                    let lignes = textes.flatMap { t in t.layout.map { g[t.origin].y + $0.typographicBounds.rect.midY } }
                    TimelineView(.animation(paused: !actif)) { temps in
                        fond(g.size).onChange(of: temps.date) { avancer(temps.date) }
                    }
                    .onChange(of: lignes, initial: true) { memoire.lignes = lignes.sorted() }
                    .onChange(of: g.size.height, initial: true) { memoire.hauteur = g.size.height }
                }
            }
            .overlay(alignment: .topLeading) {
                Capsule().fill(.primary).frame(width: 3, height: 20)
                    .offset(x: marge, y: (memoire.repere ?? dernier) - 10)
                    .opacity(memoire.repere == nil ? 0 : 0.85)
                    .animation(.easeInOut(duration: 0.25), value: memoire.repere == nil)
                    .allowsHitTesting(false).accessibilityHidden(true)
            }
            .onContinuousHover { phase in
                guard case .active(let p) = phase else { dedans = false; memoire.repere = nil; return }
                if !dedans { memoire.rattraper(minutes: refroidir); vitesse = 0; dedans = true } else { vitesse += abs(p.y - dernier) * 7 }
                dernier = p.y
                let y = memoire.surLigne(p.y)
                memoire.repere = y
                if calme { memoire.deposer(en: y, 0.12) } else { actif = true }
            }
            .onChange(of: memoire.repere) { _, y in if let y, !dedans { dernier = y } }
    }

    /// lire lentement chauffe ; passer vite ne laisse rien
    private func avancer(_ date: Date) {
        let dt = min(0.05, max(0, avant.map { date.timeIntervalSince($0) } ?? 0))
        avant = date
        guard dedans, let y = memoire.repere else { actif = false; avant = nil; return }
        vitesse *= exp(-dt / 0.08)
        let lent = 1 - min(1, vitesse / (memoire.interligne * 9))
        let plein = memoire.deposer(en: y, dt * 1.5 * lent * lent)
        memoire.rattraper(minutes: refroidir)
        if plein, vitesse < 1 { actif = false; avant = nil }
    }

    /// une petite image agrandie : un bord vif dans la marge, puis une nappe qui s'éteint derrière le texte
    private func fond(_ taille: CGSize) -> some View {
        let clair = theme == .light, colonnes = 120, profil = memoire.profil, L = max(1, taille.width), etendue = 40 + portee * L * 0.72
        // braise sourde, puis ambre : loin du bord, il ne reste que la braise
        let tons: [SIMD3<Double>] = clair ? [[176, 112, 44], [214, 122, 24], [236, 150, 30]] : [[148, 58, 22], [222, 108, 28], [251, 178, 46]]
        let nappe = (0..<colonnes).map { x in
            let px = Double(x) / Double(colonnes) * L
            return 0.5 * exp(-pow(px / etendue, 1.5) * 1.6) + 0.62 * exp(-pow(px / (L * 0.03), 2))
        }
        var octets = [UInt8](repeating: 0, count: colonnes * profil.count * 4)
        for (y, T) in profil.enumerated() where T > 0.004 {
            let chaleur = pow(T, 0.85) * force * (clair ? 0.62 : 0.66)
            for x in 0..<colonnes {
                let t = T * min(1, 0.25 + nappe[x] * 0.8) * 2, k = min(1, Int(t)), i = (y * colonnes + x) * 4
                let ton = tons[k] + (tons[k + 1] - tons[k]) * (t - Double(k))
                (octets[i], octets[i + 1], octets[i + 2]) = (UInt8(ton.x), UInt8(ton.y), UInt8(ton.z))
                octets[i + 3] = UInt8(max(0, min(255, min(1, nappe[x] * chaleur) * 255 + .random(in: 0..<1)))) // un rien de bruit évite les marches
            }
        }
        let image = CGDataProvider(data: Data(octets) as CFData).flatMap {
            CGImage(width: colonnes, height: profil.count, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: colonnes * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!,
                    bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.last.rawValue), provider: $0, decode: nil, shouldInterpolate: true, intent: .defaultIntent)
        }
        return Group { if let image { Image(decorative: image, scale: 1).resizable().interpolation(.high) } }
    }
}

extension View {
    /// à poser sur la page, marges comprises ; les lignes sont celles des `Text` qu'elle contient
    func traceTiede(_ memoire: MemoireTiede) -> some View { modifier(TraceTiede(memoire: memoire)) }
}

/// La chaleur du document : à garder avec lui (`profil` et `date` suffisent pour la retrouver plus tard).
@MainActor @Observable final class MemoireTiede {
    var profil: [Double] = [0] // de haut en bas, une case tous les 3 points
    var date = Date.now // instant auquel le profil est à jour
    var repere: CGFloat? // ligne en cours de lecture ; à fournir quand elle ne vient pas du curseur
    fileprivate(set) var lignes: [CGFloat] = []
    fileprivate(set) var hauteur: CGFloat = 0 {
        didSet {
            let n = max(1, Int((hauteur / 3).rounded(.up))), ancien = profil
            if n != ancien.count { profil = (0..<n).map { ancien[min(ancien.count - 1, $0 * ancien.count / n)] } }
        }
    }
    var interligne: CGFloat { lignes.count > 1 ? lignes[1] - lignes[0] : 22 }

    /// on s'arrête sur une ligne, jamais entre deux
    func surLigne(_ y: CGFloat) -> CGFloat { lignes.min { abs($0 - y) < abs($1 - y) } ?? y }

    /// dépose de la chaleur autour de y ; vrai une fois la ligne saturée
    @discardableResult func deposer(en y: CGFloat, _ q: Double) -> Bool {
        let s = interligne * 0.92 / 3, c = y / 3
        var plein = true, p = profil
        for i in p.indices where abs(Double(i) - c) < 3 * s {
            let g = exp(-pow((Double(i) - c) / s, 2) * 0.9)
            if p[i] < g { p[i] += (g - p[i]) * min(1, q); if g - p[i] > 0.02 { plein = false } }
        }
        profil = p
        return plein
    }

    /// la chaleur diffuse un peu et baisse ; `duree` en fraction du temps de refroidissement
    func refroidir(_ duree: Double) {
        guard duree > 0 else { return }
        var p = profil
        for _ in 0..<min(24, Int(duree * 40 + .random(in: 0..<1))) {
            let q = p
            for i in p.indices.dropFirst().dropLast() { p[i] = (q[i - 1] + 2 * q[i] + q[i + 1]) / 4 }
        }
        profil = p.map { $0 * exp(-duree * 1.6) }
    }

    /// applique le temps écoulé depuis la dernière lecture : rien ne tourne entre les deux
    func rattraper(minutes: Double) {
        refroidir(Date.now.timeIntervalSince(date) / (minutes * 60))
        date = .now
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var memoire = MemoireTiede()
    @State private var scenario: Task<Void, Never>?
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let sombre = theme == .dark, forme = RoundedRectangle(cornerRadius: 16)
        VStack(alignment: .leading, spacing: 17) {
            Text("Le village vit au rythme de la rivière. Au printemps, elle déborde et nourrit les prés ; en été, on la traverse à pied. Chaque maison garde, près de la porte, une marque de la crue de 1910.")
            Text("Les anciens la montrent aux enfants, puis parlent du pont emporté en une nuit. Il a fallu deux ans pour le rebâtir, pierre après pierre, un peu plus haut. Depuis, personne n'a construit sur la rive basse, et les saules y sont revenus.")
        }
        .font(.system(size: 15.75)).lineSpacing(6.1)
        .foregroundStyle(sombre ? Color(red: 0.894, green: 0.863, blue: 0.796) : Color(red: 0.169, green: 0.149, blue: 0.098))
        .fixedSize(horizontal: false, vertical: true)
        .padding(EdgeInsets(top: 28, leading: 41, bottom: 28, trailing: 31))
        .traceTiede(memoire)
        .background(sombre ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89))
        .clipShape(forme)
        .overlay { forme.strokeBorder(.primary.opacity(0.1)).allowsHitTesting(false) }
        .frame(width: 446)
        .onHover { if $0 { scenario?.cancel() } }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay(alignment: .bottomTrailing) {
            Button("Rejouer", systemImage: "arrow.counterclockwise") {
                scenario?.cancel()
                if calme { repos() } else { scenario = Task { await jouer() } }
            }
            .labelStyle(.iconOnly).buttonStyle(.plain).foregroundStyle(.secondary).padding(18)
        }
        .onChange(of: memoire.lignes) { repos() }
    }

    private var passages: (CGFloat, CGFloat) { (memoire.surLigne(memoire.hauteur * 0.32), memoire.surLigne(memoire.hauteur * 0.68)) }

    /// deux passages lus : le premier a déjà refroidi
    private func repos() {
        memoire.profil = memoire.profil.map { _ in 0 }
        memoire.deposer(en: passages.0, 1)
        memoire.refroidir(0.42)
        memoire.deposer(en: passages.1, 1)
        memoire.date = .now
    }

    /// le repère descend, s'arrête sur deux passages, puis s'en va ; le temps passe plus vite pour la démonstration
    private func jouer() async {
        memoire.profil = memoire.profil.map { _ in 0 }
        let (a, b) = passages, haut = memoire.lignes.first ?? 0, fin = memoire.surLigne(memoire.hauteur * 0.86)
        let etapes = [(0, 0.5, haut, a), (0.5, 1.05, a, a), (1.05, 1.5, a, b), (1.5, 2.15, b, b), (2.15, 2.5, b, fin)]
        let depart = Date.now
        var avant = 0.0
        while avant < 2.5, !Task.isCancelled {
            try? await Task.sleep(for: .seconds(1.0 / 60))
            let x = Date.now.timeIntervalSince(depart), dt = min(0.05, x - avant)
            avant = x
            let e = etapes.first { x < $0.1 } ?? etapes[4], k = min(1, (x - e.0) / (e.1 - e.0)), y = e.2 + (e.3 - e.2) * k * k * (3 - 2 * k)
            memoire.repere = x < 2.2 ? y : nil
            memoire.deposer(en: y, dt * (e.2 == e.3 ? 6 : 0.35))
            memoire.refroidir(dt * (x < 1.05 ? 0.05 : x < 2.1 ? 0.36 : 0.02))
        }
        memoire.date = .now
        if avant >= 2.5 { memoire.repere = nil }
    }
}

#Preview { Essai() }
