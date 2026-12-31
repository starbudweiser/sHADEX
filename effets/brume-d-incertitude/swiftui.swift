import SwiftUI

/// Brume d'incertitude (sHADEX)
/// La courbe est nette jusqu'à aujourd'hui, puis se dissout en brume : la densité des grains est la probabilité.
// À joindre au projet : swiftui.metal.
struct CourbeBrume: View {
    var serie: SerieIncertaine
    var aujourdhui: Double // en jours ; l'augmenter fait avancer la courbe et reculer la brume
    var passe: Double = 15 // jours visibles avant et après aujourd'hui
    var avenir: Double = 12
    var bornes: ClosedRange<Double> = 26...82 // valeurs en bas et en haut
    var trait: CGFloat = 3.2
    var corps: CGFloat = 15 // taille des chiffres
    var couleur: Color?
    var etalement: Double = 1 // sx:etalement
    var densite: Double = 0.8 // sx:densite
    var grain: Double = 0.7 // sx:grain

    @State private var jour: Double?
    @State private var debut: Double?
    @State private var vise: CGFloat = 0
    @State private var force = 0.0 // condensation autour du jour visé
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let teinte = couleur ?? (theme == .dark ? Color(red: 0.867, green: 0.624, blue: 0.341) : Color(red: 0.678, green: 0.392, blue: 0.149))
        GeometryReader { g in
            DessinBrume(jour: jour ?? aujourdhui, debut: debut ?? aujourdhui - passe, vise: vise, force: force, serie: serie, etendue: passe + avenir, bornes: bornes,
                        trait: trait, corps: corps, teinte: teinte, etalement: etalement, densite: densite, grain: grain, gain: theme == .dark ? 1 : 1.3)
                .contentShape(Rectangle())
                .onContinuousHover { phase in if case .active(let p) = phase { viser(p.x, g.size.width) } else { lacher() } }
                .gesture(DragGesture(minimumDistance: 8).onChanged { viser($0.location.x, g.size.width) }.onEnded { _ in lacher() })
        }
        .onChange(of: aujourdhui) { avant, apres in
            // les données arrivent, la brume recule ; puis la fenêtre suit
            if jour == nil { jour = avant; debut = avant - passe }
            withAnimation(calme ? nil : .timingCurve(1.0 / 3, 0, 2.0 / 3, 1, duration: 1.25)) { jour = apres }
            withAnimation(calme ? nil : .timingCurve(1.0 / 3, 0, 2.0 / 3, 1, duration: 1.3).delay(0.75)) { debut = apres - passe }
        }
        .accessibilityElement()
        .accessibilityLabel("Prévision")
        .accessibilityValue(resume)
    }

    private var resume: String {
        let (m, e) = serie.prevision(aujourdhui, aujourdhui + avenir * 0.75), marge = 1.28 * e * etalement
        return "aujourd'hui \(Int(serie.valeur(aujourdhui).rounded())), dans \(Int(avenir * 0.75)) jours entre \(Int((m - marge).rounded())) et \(Int((m + marge).rounded()))"
    }
    private func viser(_ x: CGFloat, _ l: CGFloat) {
        let x = min(l * 0.93, max(l * 0.03, x))
        if force == 0 { vise = x } else { withAnimation(calme ? nil : .smooth(duration: 0.18)) { vise = x } }
        withAnimation(calme ? nil : .smooth(duration: 0.3)) { force = 1 }
    }
    private func lacher() { withAnimation(calme ? nil : .smooth(duration: 0.3)) { force = 0 } }
}

/// Ce que l'on sait et ce que l'on prévoit, en fonction du jour.
struct SerieIncertaine {
    var valeur: (Double) -> Double // mesurée, jusqu'à aujourd'hui
    var prevision: (_ aujourdhui: Double, _ jour: Double) -> (mediane: Double, ecart: Double) // écart type

    init(valeur: @escaping (Double) -> Double, prevision: @escaping (Double, Double) -> (mediane: Double, ecart: Double)) { self.valeur = valeur; self.prevision = prevision }

    /// à partir de tableaux : une mesure par jour depuis le jour 0, puis une prévision par jour (`ecart` : écart type)
    init(mesures: [Double], previsions: [(mediane: Double, ecart: Double)]) {
        let tout = mesures + previsions.map(\.mediane), ecarts = [0] + previsions.map(\.ecart)
        func lire(_ t: [Double], _ x: Double) -> Double { // interpolation douce entre les jours
            guard !t.isEmpty else { return 0 }
            let i = Int(x.rounded(.down)), f = x - x.rounded(.down), v = { (k: Int) in t[min(t.count - 1, max(0, k))] }
            let (a, b, c, d) = (v(i - 1), v(i), v(i + 1), v(i + 2))
            return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
        }
        valeur = { lire(tout, $0) }
        prevision = { auj, jour in (lire(tout, jour), max(0, lire(ecarts, jour - auj))) }
    }
}

private struct DessinBrume: View, Animatable {
    var jour: Double, debut: Double, vise: CGFloat, force: Double
    var serie: SerieIncertaine, etendue: Double, bornes: ClosedRange<Double>, trait: CGFloat, corps: CGFloat, teinte: Color
    var etalement: Double, densite: Double, grain: Double, gain: Double

    nonisolated var animatableData: AnimatablePair<AnimatablePair<Double, Double>, AnimatablePair<CGFloat, Double>> {
        get { AnimatablePair(AnimatablePair(jour, debut), AnimatablePair(vise, force)) }
        set { jour = newValue.first.first; debut = newValue.first.second; vise = newValue.second.first; force = newValue.second.second }
    }

    var body: some View {
        GeometryReader { g in
            let (l, h) = (g.size.width, g.size.height), xa = versX(jour, l)
            let points = (0...80).flatMap { i in
                let v = brume(debut + (xa + (l - xa) * CGFloat(i) / 80) / l * etendue)
                return [Float(versY(v.mediane, h)), Float(v.ecart * h * 0.84 / (bornes.upperBound - bornes.lowerBound))]
            }
            Rectangle().fill(teinte)
                .colorEffect(ShaderLibrary.shadexBrume(.boundingRect, .float(xa), .float3(vise, force, l * 0.052), .float4(densite, grain, trait, etendue / l), .float(gain), .floatArray(points)))
            Canvas { ctx, _ in dessiner(&ctx, l, h, xa) }
        }
    }

    private func versX(_ d: Double, _ l: CGFloat) -> CGFloat { (d - debut) / etendue * l }
    private func versY(_ v: Double, _ h: CGFloat) -> CGFloat { h * (0.9 - (v - bornes.lowerBound) / (bornes.upperBound - bornes.lowerBound) * 0.84) }
    private func brume(_ d: Double) -> (mediane: Double, ecart: Double) {
        if d <= jour { return (serie.valeur(d), 0) }
        let p = serie.prevision(jour, d)
        return (p.mediane, p.ecart * etalement)
    }

    private func dessiner(_ ctx: inout GraphicsContext, _ l: CGFloat, _ h: CGFloat, _ xa: CGFloat) {
        // un trait par jour, en bas : on voit le temps avancer
        for d in Int(debut.rounded(.up))...Int(debut + etendue) {
            let x = versX(Double(d), l), bout = min(1, max(0, min(x, l - x) / (l * 0.05)))
            ctx.fill(Path(CGRect(x: x - 0.5, y: h - (d % 7 == 0 ? 7 : 3) * trait / 2.6, width: 1, height: (d % 7 == 0 ? 7 : 3) * trait / 2.6)), with: .color(.secondary.opacity(bout * 0.4)))
        }
        let ya = versY(serie.valeur(jour), h)
        ctx.stroke(Path { $0.move(to: CGPoint(x: xa, y: ya + trait * 4)); $0.addLine(to: CGPoint(x: xa, y: h - trait * 3.5)) }, with: .color(.secondary.opacity(0.8)), style: StrokeStyle(lineWidth: 1, lineCap: .round, dash: [1, 4]))
        ctx.stroke(Path { c in
            for i in 0...90 {
                let d = debut + (jour - debut) * Double(i) / 90, p = CGPoint(x: versX(d, l), y: versY(serie.valeur(d), h))
                if i == 0 { c.move(to: p) } else { c.addLine(to: p) }
            }
        }, with: .color(teinte), style: StrokeStyle(lineWidth: trait, lineCap: .round, lineJoin: .round))
        point(&ctx, CGPoint(x: xa, y: ya), trait * 1.75, trait * 0.8)

        // le chiffre se pose au-dessus (ou au-dessous) de tout ce qui passe sous sa largeur
        func bord(_ x: CGFloat, _ sens: CGFloat, _ f: (Double) -> Double?) -> CGFloat {
            (-4...4).compactMap { i in f(debut + (x + CGFloat(i) / 4 * corps * 0.75) / l * etendue).map { versY($0, h) * sens } }.max().map { $0 * sens } ?? 0
        }
        func ecrire(_ v: Double, _ x: CGFloat, _ base: CGFloat, _ o: Double) {
            guard o > 0.01 else { return }
            ctx.draw(Text(Int(v.rounded()), format: .number).font(.system(size: corps, weight: .semibold)).monospacedDigit().foregroundStyle(.primary.opacity(o)), at: CGPoint(x: x, y: base - corps * 0.36))
        }
        let courbe = { (d: Double) in d <= jour ? serie.valeur(d) : nil }
        ecrire(serie.valeur(jour), xa, bord(xa, -1, courbe) - corps * 0.85, 1 - force * min(1, max(0, 1.6 - abs(vise - xa) / (corps * 1.6))))
        guard force > 0.02 else { return }
        let d = debut + vise / l * etendue, futur = d > jour + 0.4, v = brume(d), e = 1.28 * v.ecart // 8 chances sur 10
        point(&ctx, CGPoint(x: vise, y: versY(v.mediane, h)), trait * 1.35 * force, trait * 0.7)
        ecrire(futur ? v.mediane + e : v.mediane, vise, bord(vise, -1) { q in futur ? { $0.mediane + 1.28 * $0.ecart }(brume(q)) : courbe(q) } - corps * 0.62, force)
        if futur { ecrire(v.mediane - e, vise, bord(vise, 1) { q in { $0.mediane - 1.28 * $0.ecart }(brume(q)) } + corps * 1.2, force) }
    }

    private func point(_ ctx: inout GraphicsContext, _ c: CGPoint, _ r: CGFloat, _ filet: CGFloat) {
        let forme = Path(ellipseIn: CGRect(x: c.x - r, y: c.y - r, width: r * 2, height: r * 2))
        ctx.stroke(forme, with: .style(.background), lineWidth: filet) // liseré de la couleur du fond
        ctx.fill(forme, with: .color(teinte))
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var jour = 20.0
    @Environment(\.colorScheme) private var theme

    /// une saison prévisible, et l'imprévu ; la prévision part avec la bonne pente, puis revient vers la saison
    private var serie: SerieIncertaine {
        let saison = { (d: Double) in 50 + 10 * sin(d * 0.36 + 0.5) }, imprevu = { (d: Double) in 6.5 * sin(d * 0.93 + 1.2) + 4.2 * sin(d * 1.71 + 0.3) }
        return SerieIncertaine(valeur: { saison($0) + imprevu($0) }, prevision: { auj, d in
            let k = d - auj, pente = (imprevu(auj) - imprevu(auj - 0.05)) / 0.05
            return (saison(d) + imprevu(auj) * exp(-k / 3) + pente * k * exp(-k / 1.1) * 0.8, 1.9 * pow(max(0, k), 0.74))
        })
    }

    var body: some View {
        let surface = theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89)
        CourbeBrume(serie: serie, aujourdhui: jour)
            .backgroundStyle(surface)
            .padding(EdgeInsets(top: 21, leading: 25, bottom: 21, trailing: 25))
            .frame(width: 439, height: 297)
            .background(surface, in: .rect(cornerRadius: 23))
            .overlay { RoundedRectangle(cornerRadius: 23).strokeBorder(.primary.opacity(0.1)).allowsHitTesting(false) }
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .overlay(alignment: .bottomTrailing) {
                Button("Rejouer", systemImage: "arrow.counterclockwise") { jour += 7 }
                    .labelStyle(.iconOnly).buttonStyle(.plain).foregroundStyle(.secondary).padding(18)
            }
    }
}

#Preview { Essai() }
