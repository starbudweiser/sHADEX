import SwiftUI

/// Patine des données (sHADEX)
/// Une donnée ancienne se ternit et prend la poussière ; quand son âge baisse, un souffle la dépoussière de gauche à droite.
struct PatineDesDonnees: ViewModifier {
    /// 0 : toute fraîche. 1 : ancienne.
    var age: Double
    var arrondi: CGFloat = 12
    /// Change le dessin de la poussière d'une carte à l'autre.
    var graine = 7
    var poussiere: Double = 1 // sx:poussiere
    var ternissure: Double = 0.85 // sx:ternissure
    var souffle: Double = 0.85 // sx:souffle
    /// Appelé quand le souffle passe au milieu : c'est le moment de montrer la nouvelle valeur.
    var auPassage: () -> Void = {}

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var avant: Double? // l'âge d'avant, pendant le mouvement
    @State private var depart: Date?
    @State private var grains: [Grain] = []
    @State private var taille = CGSize.zero

    func body(content: Content) -> some View {
        TimelineView(.animation(paused: depart == nil)) { temps in
            let t = depart.map { max(0, temps.date.timeIntervalSince($0)) } ?? 0
            let de = avant ?? age, chasse = de > age
            // vieillir : la poussière se dépose en 0,35 s ; rajeunir : un front traverse la carte
            let p = chasse ? min(1, t / souffle / 1.06) * 1.35 : 0, depot = avant == nil ? 1 : min(1, t / 0.35)
            let marge = chasse && depart != nil ? taille.width * 0.9 : 0
            content
                .overlay {
                    ZStack {
                        let forme = RoundedRectangle(cornerRadius: arrondi)
                        let droite = chasse ? de : de + (age - de) * depot, gauche = chasse ? age : droite
                        forme.fill(voile(Color(white: 0.5), gauche, droite, p)).blendMode(.saturation)
                        forme.fill(theme == .dark ? voile(Color(red: 0.467, green: 0.439, blue: 0.373), gauche * 0.3, droite * 0.3, p) : voile(Color(red: 0.702, green: 0.659, blue: 0.561), gauche * 0.5, droite * 0.5, p))
                    }
                    .allowsHitTesting(false)
                }
                .compositingGroup()
                .overlay {
                    Canvas { dessin, zone in peindre(&dessin, zone, marge, t, de, depot) }
                        .padding(-marge)
                        .allowsHitTesting(false).accessibilityHidden(true)
                }
        }
        .zIndex(depart == nil ? 0 : 1)
        .onGeometryChange(for: CGSize.self) { $0.size } action: { taille = $0 }
        .onChange(of: taille) { grains = semer(max(age, avant ?? 0)) }
        .onChange(of: poussiere) { grains = semer(age) }
        .onChange(of: age) { ancien, neuf in
            grains = semer(max(ancien, neuf))
            if calme { if neuf < ancien { auPassage() }; return }
            avant = ancien
            depart = .now
        }
        .task(id: depart) {
            guard depart != nil, let avant else { return }
            let chasse = avant > age
            if chasse {
                try? await Task.sleep(for: .seconds(souffle * 0.42))
                if Task.isCancelled { return }
                auPassage()
            }
            try? await Task.sleep(for: .seconds(chasse ? souffle * 0.64 + 1.15 : 0.4))
            if Task.isCancelled { return }
            self.avant = nil
            depart = nil
            grains = semer(age)
        }
    }

    /// Une teinte dont la densité passe de `gauche` à `droite` au niveau du front.
    private func voile(_ c: Color, _ gauche: Double, _ droite: Double, _ p: Double) -> LinearGradient {
        LinearGradient(colors: [c.opacity(gauche * ternissure), c.opacity(droite * ternissure)], startPoint: UnitPoint(x: p - 0.35, y: 0), endPoint: UnitPoint(x: p, y: 0))
    }

    private func peindre(_ dessin: inout GraphicsContext, _ zone: CGSize, _ marge: CGFloat, _ t: Double, _ de: Double, _ depot: Double) {
        let u = min(taille.width / 66, taille.height / 60), chasse = de > age, front = depart == nil ? 0 : t / souffle, reste = nombre(min(age, de))
        let teinte = theme == .dark ? Color(red: 0.788, green: 0.737, blue: 0.643) : Color(red: 0.478, green: 0.416, blue: 0.314)
        dessin.translateBy(x: marge, y: marge)
        // de petites nuées partent avec le front
        if chasse, front > 0 {
            var hasard = Hasard(graine: graine + 5)
            for k in 0..<16 {
                let x = Double(k) / 16, y = 0.04 + hasard.tire() * 0.9, r = 7 + hasard.tire() * 9, vx = 70 + hasard.tire() * 60, vy = -10 - hasard.tire() * 22
                let s = t - x * souffle, o = 0.13 * de * min(1.3, poussiere) - 0.17 * s
                guard s > 0, o > 0 else { continue }
                let c = CGPoint(x: x * taille.width + vx * u / 1.4 * (1 - exp(-1.4 * s)), y: y * taille.height + vy * u * s), rayon = (r + 16 * s) * u
                dessin.fill(Path(ellipseIn: CGRect(x: c.x - rayon, y: c.y - rayon, width: rayon * 2, height: rayon * 2)), with: .radialGradient(Gradient(colors: [teinte.opacity(o), teinte.opacity(0)]), center: c, startRadius: 0, endRadius: rayon))
            }
        }
        // les grains, réunis par niveau d'opacité : seize tracés au lieu de milliers
        var niveaux = Array(repeating: Path(), count: 16)
        for (i, g) in grains.enumerated() {
            var c = CGPoint(x: g.x * taille.width, y: g.y * taille.height), o = g.o
            if i >= reste {
                if chasse {
                    let s = t - g.front * souffle
                    if s > 0 { // le front l'atteint : il décolle, les plus fins plus vite et plus haut
                        c.x += g.vx * u / 1.5 * (1 - exp(-1.5 * s))
                        c.y += u * (g.vy * s + 150 / 9 * (s * cos(g.phase) - (sin(g.phase + 9 * s) - sin(g.phase)) / 9) + 13 * s * s)
                        // il s'éteint avant le bord du calque : jamais de coupure
                        o *= max(0, 1 - s / g.vie) * borner((zone.width - marge - c.x) / (zone.width * 0.09)) * borner((c.y + marge) / (zone.height * 0.07))
                    }
                } else { o *= depot }
            }
            if o < 0.015 { continue }
            let cote = g.taille * pow(u, 0.55)
            niveaux[min(15, Int(o * 20))].addRect(CGRect(x: c.x - cote / 2, y: c.y - cote / 2, width: cote, height: cote))
        }
        for (k, trace) in niveaux.enumerated() { dessin.fill(trace, with: .color(teinte.opacity((Double(k) + 0.5) / 20))) }
    }

    private func borner(_ a: Double) -> Double { max(0, min(1, a)) }
    private func nombre(_ age: Double) -> Int { Int(1700 * poussiere * pow(age, 1.3) * min(1.5, pow(min(taille.width / 66, taille.height / 60), 0.7))) }

    /// La poussière se dépose sur le bord haut, dans les coins, et par plaques irrégulières.
    private func semer(_ age: Double) -> [Grain] {
        guard taille.width > 0, age > 0 else { return [] }
        var h = Hasard(graine: graine), pose: [Grain] = []
        let plaques = (0..<9).map { _ in (h.tire(), h.tire(), 0.08 + h.tire() * 0.16) }, prop = taille.height / taille.width, n = nombre(age)
        for _ in 0..<n * 12 where pose.count < n {
            let x = h.tire(), y = h.tire(), bordX = min(x, 1 - x), bordY = min(y, 1 - y) * prop
            let tache = plaques.reduce(0) { $0 + exp(-(pow(x - $1.0, 2) + pow((y - $1.1) * prop, 2)) / ($1.2 * $1.2)) }
            let depot = 0.06 + 1.15 * exp(-y * prop / 0.07) + 1.05 * exp(-hypot(bordX, bordY) / 0.2) + 0.24 * exp(-bordX / 0.05) + 0.26 * tache
            if h.tire() * 1.5 > depot { continue }
            if hypot(max(0, arrondi - bordX * taille.width), max(0, arrondi - bordY * taille.width)) > arrondi - 0.5 { continue } // coins arrondis
            let gros = pow(h.tire(), 3), cote = 0.42 + 0.75 * gros, fin = 1.5 - min(1, cote / 1.2)
            pose.append(Grain(x: x, y: y, taille: cote, o: 0.2 + 0.55 * h.tire(), front: x + (h.tire() - 0.5) * 0.12, vx: (60 + h.tire() * 130) * fin, vy: (-14 - h.tire() * 58) * fin, phase: h.tire() * 6.28, vie: 0.45 + h.tire() * 0.65))
        }
        return pose
    }
}

extension View {
    func patine(age: Double, arrondi: CGFloat = 12, graine: Int = 7, auPassage: @escaping () -> Void = {}) -> some View {
        modifier(PatineDesDonnees(age: age, arrondi: arrondi, graine: graine, auPassage: auPassage))
    }
}

private struct Grain { var x, y, taille, o, front, vx, vy, phase, vie: Double }

private struct Hasard {
    var graine: Int
    mutating func tire() -> Double { graine = graine * 16807 % 2_147_483_647; return Double(graine) / 2_147_483_647 }
}

// MARK: - Essai

private struct EssaiDonnee { var age: Double, valeur: Int, ancienne: Int, nouvelle: Int, barres: [Double], sombre: Int, clair: Int }

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var donnees = [
        EssaiDonnee(age: 0, valeur: 128, ancienne: 119, nouvelle: 128, barres: [0.38, 0.52, 0.44, 0.66, 0.82], sombre: 0xD79A45, clair: 0xC9862A),
        EssaiDonnee(age: 0.5, valeur: 74, ancienne: 74, nouvelle: 91, barres: [0.7, 0.48, 0.62, 0.55, 0.76], sombre: 0x86A35F, clair: 0x6F8F45),
        EssaiDonnee(age: 1, valeur: 305, ancienne: 305, nouvelle: 342, barres: [0.3, 0.58, 0.46, 0.88, 0.72], sombre: 0xCB6D4B, clair: 0xBC5733),
    ]

    var body: some View {
        HStack(spacing: 19) {
            ForEach(donnees.indices, id: \.self) { i in
                Button {
                    // actualiser ; une carte déjà fraîche reprend de l'âge, pour recommencer l'essai
                    if donnees[i].age == 0 { donnees[i].valeur = donnees[i].ancienne; donnees[i].age = 1 } else { donnees[i].age = 0 }
                } label: { carte(donnees[i]) }
                    .buttonStyle(.plain)
                    .patine(age: donnees[i].age, arrondi: 23, graine: 7 + i * 31) { donnees[i].valeur = donnees[i].nouvelle }
            }
        }
    }

    private func carte(_ d: EssaiDonnee) -> some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .bottom, spacing: 6) {
                ForEach(d.barres.indices, id: \.self) { k in
                    UnevenRoundedRectangle(topLeadingRadius: 4, topTrailingRadius: 4)
                        .fill(teinte(d.sombre, d.clair).opacity(k == 4 ? 1 : 0.62)).frame(height: 106 * d.barres[k])
                }
            }
            .frame(height: 106, alignment: .bottom)
            Text("\(d.valeur)").font(.system(size: 42, weight: .bold)).monospacedDigit().tracking(-0.8)
                .foregroundStyle(teinte(0xF3EAD8, 0x1C180E)).padding(.top, 14)
            Capsule().fill(.primary.opacity(0.25)).frame(width: 68, height: 8).padding(.top, 8)
        }
        .padding(21)
        .frame(width: 140, height: 237, alignment: .top)
        .background(teinte(0x232327, 0xF7F1E3), in: .rect(cornerRadius: 23))
        .overlay(RoundedRectangle(cornerRadius: 23).strokeBorder(teinte(0x404046, 0xD6C9AB)))
        .contentShape(.rect(cornerRadius: 23))
    }

    private func teinte(_ sombre: Int, _ clair: Int) -> Color {
        let v = theme == .dark ? sombre : clair
        return Color(red: Double(v >> 16 & 255) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255)
    }
}

#Preview { Essai() }
