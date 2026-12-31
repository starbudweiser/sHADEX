import SwiftUI

/// Balance des choix (sHADEX)
/// Deux options sur un même fléau : cocher un critère laisse tomber son poids sur l'option qu'il avantage, et le fléau s'incline.
struct BalanceDesChoix<Gauche: View, Droite: View>: View {
    @Binding var criteres: [CritereBalance]
    @ViewBuilder var gauche: Gauche // image ou vue de chaque option, recadrée dans sa carte
    @ViewBuilder var droite: Droite
    var angle: Double = 8 // sx:angle
    var amorti: Double = 0.26 // sx:amorti
    var chute: Double = 1 // sx:chute

    @State private var fleau = FleauBalance()
    @State private var actif = false
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    private typealias F = FleauBalance

    var body: some View {
        let sombre = theme == .dark, metal = sombre ? Color(red: 0.635, green: 0.612, blue: 0.565) : Color(red: 0.36, green: 0.325, blue: 0.24)
        GeometryReader { g in
            let u = min(g.size.width / 232, g.size.height / 166), milieu = g.size.width / 2, places = F.cases(criteres)
            ZStack(alignment: .topLeading) {
                Color.clear
                ForEach($criteres) { $c in
                    caseCritere($c, u, sombre).frame(width: 15 * u, height: 15 * u).position(x: milieu + (places[c.id] ?? 0) * u, y: 7.5 * u)
                }
                Capsule().fill(metal.opacity(0.42)).frame(width: 68 * u, height: 2.4 * u).position(x: milieu, y: (F.pivot + 26.7) * u)
                PiedBalance().fill(LinearGradient(colors: [metal.opacity(0.75), metal.opacity(0.4)], startPoint: .leading, endPoint: .trailing))
                    .frame(width: 26 * u, height: 26 * u).position(x: milieu, y: (F.pivot + 13) * u)
                ZStack(alignment: .bottom) {
                    Capsule().fill(LinearGradient(stops: [.init(color: metal.mix(with: .white, by: 0.14), location: 0), .init(color: metal, location: 0.4), .init(color: metal.mix(with: .black, by: 0.38), location: 1)], startPoint: .top, endPoint: .bottom))
                        .frame(width: 188 * u, height: F.epaisseur * u)
                    HStack(spacing: (F.bras * 2 - F.carte) * u) {
                        carte(gauche, .gauche, u, sombre, metal)
                        carte(droite, .droite, u, sombre, metal)
                    }
                    .padding(.bottom, F.epaisseur * u)
                }
                .rotationEffect(.radians(fleau.angle), anchor: .bottom)
                .frame(width: g.size.width, height: F.pivot * u, alignment: .bottom)
                ForEach(criteres) { c in
                    if let p = fleau.pose(c, case: places[c.id] ?? 0) {
                        poids(c, u, sombre).rotationEffect(.radians(p.angle)).scaleEffect(p.echelle).opacity(p.opacite)
                            .position(x: milieu + p.x * u, y: p.y * u)
                    }
                }
                .allowsHitTesting(false).accessibilityHidden(true)
            }
        }
        .background { TimelineView(.animation(paused: !actif)) { t in Color.clear.onChange(of: t.date) { avancer(t.date) } } }
        .onAppear { fleau.poser(criteres, angle) }
        .onChange(of: criteres) { if calme { fleau.poser(criteres, angle) } else { fleau.cocher(criteres); actif = true } }
        .onChange(of: angle) { if calme { fleau.poser(criteres, angle) } else { actif = true } }
    }

    private func avancer(_ date: Date) {
        if !fleau.avancer(date, criteres, angle: angle, amorti: amorti, chute: chute) { actif = false }
    }

    private func caseCritere(_ c: Binding<CritereBalance>, _ u: CGFloat, _ sombre: Bool) -> some View {
        let oui = c.wrappedValue.coche
        return Button { c.wrappedValue.coche.toggle() } label: {
            Circle().fill((sombre ? Color(red: 0.251, green: 0.251, blue: 0.275) : Color(red: 0.827, green: 0.773, blue: 0.643)).opacity(oui ? 1 : 0))
                .overlay { Circle().strokeBorder(sombre ? Color(red: 0.478, green: 0.478, blue: 0.51) : Color(red: 0.522, green: 0.471, blue: 0.349), lineWidth: 0.6 + 0.5 * u).opacity(oui ? 0 : 1) }
                .overlay { Image(systemName: "checkmark").font(.system(size: 6.6 * u, weight: .bold)).opacity(oui ? 1 : 0) }
                .contentShape(Circle())
                .animation(.easeInOut(duration: 0.2), value: oui)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("\(c.wrappedValue.nom), poids \(c.wrappedValue.poids)").accessibilityAddTraits(oui ? .isSelected : [])
    }

    private func carte(_ contenu: some View, _ cote: CritereBalance.Cote, _ u: CGFloat, _ sombre: Bool, _ metal: Color) -> some View {
        let total = fleau.somme(cote, criteres), devant = total > fleau.somme(cote == .gauche ? .droite : .gauche, criteres)
        return VStack(spacing: 0) {
            Color.clear.overlay { contenu }.clipped()
            Text(total, format: .number).font(.system(size: 5 + 7.5 * u, weight: .bold)).monospacedDigit().contentTransition(.identity)
                .foregroundStyle(devant ? AnyShapeStyle(.primary) : AnyShapeStyle(metal))
                .animation(.easeInOut(duration: 0.3), value: devant)
                .frame(height: 20 * u)
        }
        .frame(width: F.carte * u, height: F.carte * u)
        .background(sombre ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89))
        .clipShape(.rect(cornerRadius: 7 * u))
        .overlay { RoundedRectangle(cornerRadius: 7 * u).stroke(sombre ? Color(red: 0.251, green: 0.251, blue: 0.275) : Color(red: 0.753, green: 0.69, blue: 0.549), lineWidth: 1) }
        .shadow(color: .black.opacity(0.28), radius: 3 * u, y: 2 * u)
    }

    private func poids(_ c: CritereBalance, _ u: CGFloat, _ sombre: Bool) -> some View {
        RoundedRectangle(cornerRadius: 3 * u)
            .fill(sombre ? Color(red: 0.788, green: 0.588, blue: 0.353) : Color(red: 0.753, green: 0.541, blue: 0.298))
            .overlay { RoundedRectangle(cornerRadius: 3 * u).fill(LinearGradient(stops: [.init(color: .white.opacity(0.28), location: 0), .init(color: .clear, location: 0.34), .init(color: .black.opacity(0.16), location: 1)], startPoint: .top, endPoint: .bottom)) }
            .overlay { RoundedRectangle(cornerRadius: 3 * u).strokeBorder(.black.opacity(0.35), lineWidth: 0.5) }
            .overlay { Text(c.poids, format: .number).font(.system(size: 2 + 7 * u, weight: .bold)).foregroundStyle(Color(red: 0.169, green: 0.11, blue: 0.039)) }
            .frame(width: (20 + CGFloat(min(4, c.poids)) * 9) * u, height: F.hautPoids * u)
            .shadow(color: .black.opacity(0.25), radius: u, y: u)
    }
}

struct CritereBalance: Identifiable, Equatable {
    enum Cote { case gauche, droite }
    var id: String { nom }
    var nom: String
    var poids: Int // 1 à 4
    var cote: Cote // l'option qu'il avantage
    var coche = false
}

/// Chaque poids tombe à la verticale, se pose, puis suit l'inclinaison de sa carte ; plus il y en a, plus le fléau est lent.
@MainActor @Observable private final class FleauBalance {
    // scène en unités : axe du pivot au centre, origine en haut
    static let pivot: CGFloat = 134, epaisseur: CGFloat = 5, carte: CGFloat = 58, bras: CGFloat = 57, hautPoids: CGFloat = 12
    private static let cran = 12.5, casier = 8.0
    private enum Etat { case haut, chute, pose, monte }
    private struct Poids { var etat = Etat.haut, h = 0.0, v = 0.0, m = 0.0, rang = 0.0 } // h : hauteur au-dessus de sa place

    private(set) var angle = 0.0 // radians
    private var poids: [String: Poids] = [:]
    private var piles: [CritereBalance.Cote: [String]] = [:]
    @ObservationIgnored private var vitesse = 0.0
    @ObservationIgnored private var avant: Date?

    /// les critères se rangent au-dessus de l'option qu'ils avantagent
    static func cases(_ criteres: [CritereBalance]) -> [String: CGFloat] {
        var x: [String: CGFloat] = [:]
        for cote in [CritereBalance.Cote.gauche, .droite] {
            let l = criteres.filter { $0.cote == cote }
            for (i, c) in l.enumerated() { x[c.id] = (cote == .gauche ? -bras : bras) + (CGFloat(i) - CGFloat(l.count - 1) / 2) * 20 }
        }
        return x
    }

    func somme(_ cote: CritereBalance.Cote, _ criteres: [CritereBalance]) -> Int { criteres.filter { $0.cote == cote && poids[$0.id]?.etat == .pose }.reduce(0) { $0 + $1.poids } }
    private func equilibre(_ c: [CritereBalance], _ max: Double) -> Double { max * .pi / 180 * 0.86 * tanh(Double(somme(.droite, c) - somme(.gauche, c)) / 3) }

    /// état final, sans mouvement
    func poser(_ criteres: [CritereBalance], _ max: Double) {
        poids = Dictionary(criteres.map { ($0.id, Poids(etat: $0.coche ? .pose : .haut)) }) { $1 }
        piles = Dictionary(grouping: criteres.filter(\.coche), by: \.cote).mapValues { $0.map(\.id) }
        angle = equilibre(criteres, max); vitesse = 0; avant = nil
    }

    func cocher(_ criteres: [CritereBalance]) {
        piles = piles.mapValues { $0.filter { id in criteres.contains { $0.id == id } } }
        for c in criteres {
            let p = poids[c.id] ?? Poids(), present = piles[c.cote]?.firstIndex(of: c.id)
            if c.coche, present == nil {
                piles[c.cote, default: []].append(c.id)
                poids[c.id] = Poids(etat: .chute)
                poids[c.id]!.h = place(c).y - Self.casier
            } else if !c.coche, let i = present {
                poids[c.id] = Poids(etat: .monte, rang: Double(i) + p.h / Self.cran)
                piles[c.cote]!.remove(at: i)
                for q in piles[c.cote]![i...] { poids[q]!.h += Self.cran } // les poids du dessus retombent d'un cran
            }
        }
    }

    private func place(_ c: CritereBalance) -> CGPoint {
        let i = piles[c.cote]?.firstIndex(of: c.id).map(Double.init) ?? poids[c.id]?.rang ?? 0 // retiré de la pile : il s'envole d'où il était
        let x = c.cote == .gauche ? -Self.bras : Self.bras, y = -(Self.epaisseur + Self.carte + 0.6 + (i + 0.5) * Self.cran)
        return CGPoint(x: x * cos(angle) - y * sin(angle), y: Self.pivot + x * sin(angle) + y * cos(angle))
    }

    func pose(_ c: CritereBalance, case x0: CGFloat) -> (x: CGFloat, y: CGFloat, angle: Double, echelle: Double, opacite: Double)? {
        guard let p = poids[c.id], p.etat != .haut else { return nil }
        let q = place(c)
        func borner(_ a: Double) -> Double { min(1, max(0, a)) }
        func doux(_ x: Double) -> Double { let t = borner(x); return t * t * (3 - 2 * t) }
        switch p.etat {
        case .monte:
            let t = doux(p.m)
            return (q.x + (x0 - q.x) * t, q.y + (Self.casier - q.y) * t, angle * (1 - t), 1 - 0.55 * t, 1 - doux((p.m - 0.55) / 0.45))
        case .chute:
            let f = borner(p.h / max(1, q.y - Self.casier)) // 1 : encore dans la case, 0 : posé
            return (q.x + (x0 - q.x) * doux(f), q.y - p.h, angle * (1 - borner(p.h / 14)), 1 - 0.55 * doux((f - 0.72) / 0.28), borner((1 - f) / 0.12))
        default: return (q.x, q.y - p.h, angle, 1, 1)
        }
    }

    /// pas d'intégration fixe et court : la balance se comporte pareil à 60 et à 120 images par seconde
    func avancer(_ date: Date, _ criteres: [CritereBalance], angle max: Double, amorti: Double, chute: Double) -> Bool {
        var reste = min(0.05, Swift.max(0, avant.map { date.timeIntervalSince($0) } ?? 1.0 / 60)), a = angle, ps = poids
        avant = date
        let w = 7.4 / (1 + 0.05 * Double(somme(.gauche, criteres) + somme(.droite, criteres))).squareRoot()
        while reste > 1e-5 {
            let dt = min(1.0 / 240, reste), d = criteres.reduce(0) { $0 + (ps[$1.id]?.etat == .pose ? ($1.cote == .droite ? $1.poids : -$1.poids) : 0) }
            reste -= dt
            vitesse += (w * w * (max * .pi / 180 * 0.86 * tanh(Double(d) / 3) - a) - 2 * amorti * w * vitesse) * dt
            a += vitesse * dt
            let butee = 9 * Double.pi / 180
            if abs(a) > butee { a = a < 0 ? -butee : butee; vitesse *= -0.2 }
            for c in criteres {
                guard var p = ps[c.id] else { continue }
                if p.etat == .chute || (p.etat == .pose && p.h > 0) {
                    p.v += 980 * dt
                    p.h -= p.v * dt
                    if p.h <= 0 {
                        let choc = p.v
                        if p.etat == .chute { p.etat = .pose; vitesse += (c.cote == .gauche ? -1 : 1) * Double(c.poids) * chute * choc * 0.00042 }
                        p.v = choc > 60 ? -choc * 0.16 : 0
                        p.h = p.v != 0 ? 0.01 : 0
                    }
                } else if p.etat == .monte {
                    p.m = min(1, p.m + dt / 0.34)
                    if p.m == 1 { p = Poids() }
                }
                ps[c.id] = p
            }
        }
        angle = a; poids = ps
        let but = equilibre(criteres, max), bouge = ps.values.contains { $0.etat == .chute || $0.etat == .monte || $0.h > 0 }
        if bouge || abs(vitesse) >= 0.004 || abs(but - a) >= 0.0004 { return true }
        angle = but; vitesse = 0; avant = nil
        return false
    }
}

private struct PiedBalance: Shape {
    func path(in r: CGRect) -> Path {
        let a = r.width / 2, b = r.height, q = r.width * 0.085
        return Path { p in
            p.move(to: CGPoint(x: a - q, y: q * 0.9))
            p.addQuadCurve(to: CGPoint(x: a + q, y: q * 0.9), control: CGPoint(x: a, y: -q * 0.6))
            p.addLine(to: CGPoint(x: 2 * a - q, y: b - q))
            p.addQuadCurve(to: CGPoint(x: 2 * a - q * 1.6, y: b), control: CGPoint(x: 2 * a, y: b))
            p.addLine(to: CGPoint(x: q * 1.6, y: b))
            p.addQuadCurve(to: CGPoint(x: q, y: b - q), control: CGPoint(x: 0, y: b))
            p.closeSubpath()
        }
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var criteres: [CritereBalance] = [
        .init(nom: "Lumière", poids: 3, cote: .gauche, coche: true), .init(nom: "Quartier", poids: 2, cote: .gauche, coche: true), .init(nom: "Loyer", poids: 1, cote: .gauche, coche: true),
        .init(nom: "Jardin", poids: 3, cote: .droite, coche: true), .init(nom: "Calme", poids: 2, cote: .droite),
    ]
    @State private var scenario: Task<Void, Never>?

    var body: some View {
        BalanceDesChoix(criteres: Binding(get: { criteres }, set: { scenario?.cancel(); criteres = $0 })) { EssaiPaysage(salon: true) } droite: { EssaiPaysage(salon: false) }
            .frame(width: 452, height: 324)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .overlay(alignment: .bottomTrailing) {
                Button("Rejouer", systemImage: "arrow.counterclockwise") { scenario?.cancel(); scenario = Task { await jouer() } }
                    .labelStyle(.iconOnly).buttonStyle(.plain).foregroundStyle(.secondary).padding(18)
            }
    }

    /// d'abord un poids à droite, puis l'autre plateau l'emporte
    private func jouer() async {
        for i in criteres.indices { criteres[i].coche = false }
        try? await Task.sleep(for: .seconds(0.43))
        for i in [3, 0, 1, 2] {
            if Task.isCancelled { return }
            criteres[i].coche = true
            try? await Task.sleep(for: .seconds(0.4))
        }
    }
}

/// deux vues dessinées, à remplacer par vos images
private struct EssaiPaysage: View {
    var salon: Bool
    var body: some View {
        Canvas { ctx, s in
            let (w, h) = (s.width, s.height)
            func bloc(_ x: CGFloat, _ y: CGFloat, _ l: CGFloat, _ t: CGFloat, _ r: CGFloat, _ c: Color) { ctx.fill(Path(roundedRect: CGRect(x: x * w, y: y * h, width: l * w, height: t * h), cornerRadius: r), with: .color(c)) }
            func fond(_ a: Color, _ b: Color) { ctx.fill(Path(CGRect(origin: .zero, size: s)), with: .linearGradient(Gradient(colors: [a, b]), startPoint: .zero, endPoint: CGPoint(x: 0, y: h))) }
            if salon {
                fond(Color(red: 0.72, green: 0.68, blue: 0.6), Color(red: 0.55, green: 0.5, blue: 0.43))
                bloc(0.08, 0.1, 0.3, 0.52, 1, Color(red: 0.3, green: 0.32, blue: 0.28))
                for (x, y) in [(0.1, 0.13), (0.24, 0.13), (0.1, 0.38), (0.24, 0.38)] { bloc(x, y, 0.12, 0.21, 0, Color(red: 0.8, green: 0.86, blue: 0.74)) }
                bloc(0.62, 0.14, 0.22, 0.24, 1, Color(red: 0.86, green: 0.83, blue: 0.76))
                bloc(0, 0.8, 1, 0.2, 0, Color(red: 0.42, green: 0.33, blue: 0.24))
                bloc(0.44, 0.5, 0.5, 0.24, 6, Color(red: 0.66, green: 0.63, blue: 0.58)); bloc(0.4, 0.62, 0.58, 0.22, 5, Color(red: 0.76, green: 0.73, blue: 0.68))
                bloc(0.14, 0.76, 0.34, 0.06, 2, Color(red: 0.3, green: 0.21, blue: 0.14)); bloc(0.17, 0.8, 0.03, 0.14, 0, Color(red: 0.24, green: 0.17, blue: 0.11)); bloc(0.42, 0.8, 0.03, 0.14, 0, Color(red: 0.24, green: 0.17, blue: 0.11))
            } else {
                fond(Color(red: 0.87, green: 0.89, blue: 0.86), Color(red: 0.95, green: 0.88, blue: 0.72))
                ctx.fill(Path(ellipseIn: CGRect(x: -w * 0.2, y: h * 0.42, width: w * 1.5, height: h * 0.4)), with: .color(Color(red: 0.55, green: 0.58, blue: 0.42)))
                bloc(0, 0.6, 1, 0.4, 0, Color(red: 0.77, green: 0.55, blue: 0.2))
                for i in 0..<90 { let x = Double(i * 37 % 100) / 100, y = 0.6 + Double(i * 53 % 40) / 100; bloc(x, y, 0.018, 0.05, 1, i % 3 == 0 ? Color(red: 0.95, green: 0.8, blue: 0.45) : Color(red: 0.62, green: 0.4, blue: 0.12)) }
                bloc(0.25, 0.38, 0.05, 0.28, 1, Color(red: 0.25, green: 0.17, blue: 0.1))
                for (x, y, r) in [(0.02, 0.08, 0.34), (0.2, -0.04, 0.38), (0.34, 0.1, 0.3), (0.12, 0.18, 0.36)] { ctx.fill(Path(ellipseIn: CGRect(x: x * w, y: y * h, width: r * w, height: r * w)), with: .color(Color(red: 0.24 + x * 0.2, green: 0.31 + x * 0.2, blue: 0.13))) }
            }
        }
    }
}

#Preview { Essai() }
