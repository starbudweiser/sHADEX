import SwiftUI

/// Champ qui écoute (sHADEX)
/// Pendant la dictée, le bord du champ ondule avec la voix ; en silence, il redevient droit. `niveau` (0 à 1) vient de votre micro.
struct ChampQuiEcoute: ViewModifier {
    var niveau: Double // niveau sonore, aussi souvent que l'on veut
    var ecoute: Bool // micro ouvert : le bord garde un peu de couleur dans les silences
    var rayon: CGFloat = 34
    var micro = UnitPoint(x: 0.89, y: 0.5) // place du bouton du micro : l'onde part du bord voisin
    var fond: Color? // couleur du champ ; par défaut, une surface selon le thème
    var amplitude: Double = 7 // sx:amplitude
    var longueur: Double = 46 // sx:longueur
    var vitesse: Double = 940 // sx:vitesse
    var portee: Double = 0.45 // sx:portee

    @State private var onde = OndeVoix()
    @State private var actif = false
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        content
            .background {
                TimelineView(.animation(paused: !actif)) { temps in
                    Canvas { ctx, s in
                        let taille = CGSize(width: s.width - 32, height: s.height - 32)
                        let encore = onde.avancer(temps.date, voulu: niveau, ecoute: ecoute, vitesse: vitesse, longueur: longueur)
                        ctx.translateBy(x: 16, y: 16)
                        let bord = onde.contour(taille, rayon: rayon, micro: micro, amplitude: calme ? 0 : amplitude, longueur: longueur, vitesse: vitesse, portee: portee)
                        let sombre = theme == .dark, loin = sombre ? Color(red: 0.251, green: 0.251, blue: 0.275) : Color(red: 0.753, green: 0.69, blue: 0.549)
                        let pres = loin.mix(with: sombre ? Color(red: 0.984, green: 0.749, blue: 0.141) : Color(red: 0.851, green: 0.467, blue: 0.024), by: onde.vif)
                        ctx.fill(bord, with: .color(fond ?? (sombre ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89))))
                        ctx.stroke(bord, with: .radialGradient(Gradient(stops: [.init(color: pres, location: 0.12), .init(color: loin, location: 1)]), center: CGPoint(x: micro.x * taille.width, y: micro.y * taille.height), startRadius: 0, endRadius: taille.width * 0.95), style: StrokeStyle(lineWidth: 2, lineJoin: .round))
                        if encore != actif { Task { actif = encore } }
                    }
                }
                .padding(-16) // les crêtes dépassent un peu du champ
                .accessibilityHidden(true)
            }
    }
}

extension View {
    func champQuiEcoute(niveau: Double, ecoute: Bool, rayon: CGFloat = 34) -> some View {
        modifier(ChampQuiEcoute(niveau: niveau, ecoute: ecoute, rayon: rayon))
    }
}

/// L'onde part du micro et court le long du contour en s'affaiblissant : chaque point relit ce que le micro entendait un peu plus tôt.
@MainActor private final class OndeVoix {
    private(set) var vif = 0.0
    private let tic = 0.008 // pas de l'historique, en secondes
    private var trace = [Double](repeating: 0, count: 220) // niveaux entendus, le plus récent en tête
    private var niveau = 0.0, reste = 0.0, phase = 0.0, avant: Date?
    private var points: [Point] = [], cle: [CGFloat] = [], tour: CGFloat = 1
    private struct Point { var x, y, nx, ny, l, f: CGFloat; var s: CGFloat = 0, d: CGFloat = 0, bout: CGFloat = 0 }

    func avancer(_ date: Date, voulu: Double, ecoute: Bool, vitesse: Double, longueur: Double) -> Bool {
        let dt = min(0.04, max(0, avant.map { date.timeIntervalSince($0) } ?? 0))
        avant = date
        // les crêtes avancent moins vite que la voix qui les porte, comme des rides sur l'eau
        phase += 2 * .pi * vitesse * 0.42 / longueur * dt
        reste += dt
        while reste >= tic { // montée rapide, retombée plus lente : le bord répond à la syllabe sans grésiller
            reste -= tic
            niveau += (min(1, max(0, voulu)) - niveau) * (1 - exp(-tic / (voulu > niveau ? 0.034 : 0.11)))
            if niveau < 0.002 { niveau = 0 }
            trace.removeLast()
            trace.insert(niveau, at: 0)
        }
        let cible = max(ecoute ? 0.55 : 0, min(1, niveau * 1.6))
        vif += (cible - vif) * (1 - exp(-dt / 0.12))
        if abs(cible - vif) < 0.004 { vif = cible }
        // plus rien à entendre ni à propager : on s'arrête, même micro ouvert
        let vivant = voulu > 0 || niveau > 0 || vif != cible || trace.contains { $0 > 0.003 }
        if !vivant { avant = nil }
        return vivant
    }

    func contour(_ t: CGSize, rayon: CGFloat, micro: UnitPoint, amplitude: Double, longueur: Double, vitesse: Double, portee: Double) -> Path {
        mesurer(t, rayon, micro)
        let k = 2 * .pi / longueur, etendue = tour * 0.5 * portee
        return Path { p in
            for q in points {
                let i = Double(q.d) / vitesse / tic, n = Int(i), entendu = n >= trace.count - 1 ? 0 : trace[n] + (trace[n + 1] - trace[n]) * (i - Double(n))
                let v = entendu * exp(-q.d / etendue) * q.bout * q.f * amplitude * sin(k * q.d - phase)
                let ici = CGPoint(x: q.x + q.nx * v, y: q.y + q.ny * v)
                if p.isEmpty { p.move(to: ici) } else { p.addLine(to: ici) }
            }
            p.closeSubpath()
        }
    }

    private func mesurer(_ t: CGSize, _ rayon: CGFloat, _ micro: UnitPoint) {
        guard cle != [t.width, t.height, rayon, micro.x, micro.y] else { return }
        cle = [t.width, t.height, rayon, micro.x, micro.y]
        let (W, H) = (t.width, t.height), R = min(rayon, W / 2, H / 2)
        var pts: [Point] = []
        func lisser(_ x: CGFloat) -> CGFloat { let a = min(1, max(0, x)); return a * a * (3 - 2 * a) }
        // f : part de l'onde admise. Nulle dans les arrondis, elle naît et meurt en douceur : le champ reste un rectangle arrondi
        func droite(_ x0: CGFloat, _ y0: CGFloat, _ x1: CGFloat, _ y1: CGFloat, _ nx: CGFloat, _ ny: CGFloat, _ force: CGFloat) {
            let l = hypot(x1 - x0, y1 - y0), n = max(1, Int((l / 3).rounded())), rampe = max(0.01, min(l / 2, 46))
            for i in 0..<n {
                let u = CGFloat(i) / CGFloat(n), q = l * u
                pts.append(Point(x: x0 + (x1 - x0) * u, y: y0 + (y1 - y0) * u, nx: nx, ny: ny, l: l / CGFloat(n), f: force * lisser(min(q, l - q) / rampe)))
            }
        }
        func arc(_ cx: CGFloat, _ cy: CGFloat, _ a0: CGFloat) {
            let l = R * .pi / 2, n = max(1, Int((l / 3).rounded()))
            for i in 0..<n { let a = a0 + .pi / 2 * CGFloat(i) / CGFloat(n); pts.append(Point(x: cx + R * cos(a), y: cy + R * sin(a), nx: cos(a), ny: sin(a), l: l / CGFloat(n), f: 0)) }
        }
        let petit: CGFloat = 0.22 // les petits côtés ne font que frémir
        droite(R, 0, W - R, 0, 0, -1, 1); arc(W - R, R, -.pi / 2)
        droite(W, R, W, H - R, 1, 0, petit); arc(W - R, H - R, 0)
        droite(W - R, H, R, H, 0, 1, 1); arc(R, H - R, .pi / 2)
        droite(0, H - R, 0, R, -1, 0, petit); arc(R, R, .pi)
        tour = 0
        for i in pts.indices { pts[i].s = tour; tour += pts[i].l }
        // distance au micro en suivant le contour, dans les deux sens
        let bord = CGPoint(x: micro.x < 0.5 ? 0 : W, y: micro.y * H)
        let s0 = pts.min { hypot($0.x - bord.x, $0.y - bord.y) < hypot($1.x - bord.x, $1.y - bord.y) }?.s ?? 0
        for i in pts.indices {
            let d = abs(pts[i].s - s0), q = min(d, tour - d)
            pts[i].d = hypot(q, 20) - 20 // arrondi près du micro : pas de pointe là où les deux ondes partent
            pts[i].bout = lisser((tour / 2 - q) / 60) // les deux ondes sont presque éteintes là où elles se rejoignent
        }
        points = pts
    }
}

// MARK: - Essai

struct Essai: View {
    private let voix = EssaiVoix("Rappeler Nadia demain, pour la visite de jeudi")
    @State private var depart: Date?
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let sombre = theme == .dark, encre = sombre ? Color(red: 0.953, green: 0.918, blue: 0.847) : Color(red: 0.11, green: 0.094, blue: 0.055)
        TimelineView(.animation(paused: depart == nil)) { temps in
            let t = depart.map { max(0, temps.date.timeIntervalSince($0)) }
            HStack(spacing: 24) {
                voix.mots.indices.reduce(Text("")) { suite, i in
                    suite + Text(verbatim: (i > 0 ? " " : "") + voix.mots[i]).foregroundStyle(encre.opacity(t.map { min(1, max(0, ($0 - voix.dits[i]) / 0.14)) } ?? 1))
                }
                .font(.system(size: 22.5)).lineSpacing(5)
                .frame(maxWidth: .infinity, alignment: .leading)
                Button { if depart == nil { dicter() } else { depart = nil } } label: {
                    Image(systemName: "mic").font(.system(size: 27)).foregroundStyle(t != nil ? Color.black.opacity(0.85) : encre)
                        .frame(width: 65, height: 65)
                        .background(t != nil ? Color(red: 0.984, green: 0.749, blue: 0.141) : .primary.opacity(0.1), in: .circle)
                }
                .buttonStyle(.plain).accessibilityLabel("Dicter").accessibilityAddTraits(t != nil ? .isSelected : [])
            }
            .padding(EdgeInsets(top: 22, leading: 32, bottom: 22, trailing: 25))
            .frame(minHeight: 133)
            .champQuiEcoute(niveau: t.map(voix.niveau) ?? 0, ecoute: t != nil)
        }
        .frame(width: 440)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .onAppear(perform: dicter)
        .task(id: depart) {
            guard depart != nil else { return }
            try? await Task.sleep(for: .seconds(voix.fin + 0.1))
            if !Task.isCancelled { depart = nil }
        }
    }

    private func dicter() { depart = calme ? nil : .now }
}

/// Une phrase plausible, à remplacer par le vrai niveau du micro (AVAudioEngine) : attaque nette, déclin, accents inégaux, un silence à la virgule.
private struct EssaiVoix {
    var mots: [String], dits: [Double] = [], fin = 0.18
    private var syllabes: [(t: Double, duree: Double, a: Double)] = []

    init(_ phrase: String) {
        let alea = { (i: Int) in let s = sin(Double(i) * 91.7 + 13.1) * 43758.5453; return s - s.rounded(.down) }
        mots = phrase.split(separator: " ").map(String.init)
        var n = 0
        for m in mots {
            let debut = fin, combien = max(1, m.split { !"aeiouyàâäéèêëîïôöùûü".contains($0.lowercased()) }.count)
            for i in 0..<combien {
                let duree = 0.105 + alea(n) * 0.05
                syllabes.append((fin, duree, 0.5 + 0.5 * alea(n + 40) * (i == combien - 1 ? 1 : 0.85)))
                fin += duree; n += 1
            }
            dits.append(debut + (fin - debut) * 0.55)
            fin += m.hasSuffix(",") ? 0.5 : 0.035 + alea(n + 7) * 0.03
        }
    }

    func niveau(_ t: Double) -> Double {
        syllabes.map { s in
            let x = (t - s.t) / s.duree, u = x / 0.22
            return x <= 0 || x >= 1.6 ? 0 : s.a * (x < 0.22 ? u * u * (3 - 2 * u) : exp(-(x - 0.22) * 1.5))
        }.max() ?? 0
    }
}

#Preview { Essai() }
