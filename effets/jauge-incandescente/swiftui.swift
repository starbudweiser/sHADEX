import SwiftUI

/// Jauge incandescente (sHADEX)
/// Un quota proche de sa limite chauffe comme un barreau de métal et éclaire ce qui l'entoure.
// La même `ChaleurJauge` relie la jauge aux éléments voisins, marqués avec `.eclaire(par:gain:)`.
struct JaugeIncandescente: View {
    @Binding var valeur: Double // 0 à 1
    var chaleur: ChaleurJauge
    var hauteur: CGFloat = 56
    var seuil: Double = 0.55 // sx:seuil
    var refroidissement: Double = 1.3 // sx:refroidissement
    var lueur: Double = 1 // sx:lueur

    @State private var actif = false
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let clair = theme == .light
        Capsule()
            .fill((clair ? Color(red: 0.863, green: 0.812, blue: 0.698) : Color(red: 0.047, green: 0.047, blue: 0.055))
                .shadow(.inner(color: clair ? Color(red: 0.31, green: 0.23, blue: 0.08).opacity(0.3) : .black.opacity(0.45), radius: 1.5, y: 1.5)))
            .eclaire(par: chaleur, gain: 0.9)
            .overlay(alignment: .leading) {
                GeometryReader { g in
                    let l = hauteur + (g.size.width - hauteur) * chaleur.valeur, global = g.frame(in: .global) // le bout reste toujours rond
                    barreau(l, g.size.width, clair).frame(width: l)
                        .onChange(of: CGPoint(x: global.minX + l - hauteur / 2, y: global.midY), initial: true) { chaleur.foyer = $1 }
                        .onChange(of: g.size.width, initial: true) { chaleur.portee = $1 * 0.75 }
                }
            }
            .frame(height: hauteur)
            .background { TimelineView(.animation(paused: !actif)) { t in Color.clear.onChange(of: t.date) { avancer(t.date) } } }
            .contentShape(Capsule())
            .overlay { GeometryReader { g in
                Color.clear.contentShape(Capsule())
                    .gesture(DragGesture(minimumDistance: 0).onChanged { valeur = min(1, max(0, ($0.location.x - hauteur / 2) / (g.size.width - hauteur))) })
            } }
            .focusable()
            .onKeyPress(keys: [.leftArrow, .downArrow, .rightArrow, .upArrow]) { t in
                valeur = min(1, max(0, valeur + (t.key == .leftArrow || t.key == .downArrow ? -0.02 : 0.02)))
                return .handled
            }
            .accessibilityRepresentation { Slider(value: $valeur) { Text("Jauge") } }
            .onAppear { chaleur.poser(valeur, seuil); chaleur.lueur = lueur }
            .onChange(of: valeur) { if calme { chaleur.poser(valeur, seuil) } else { actif = true } }
            .onChange(of: seuil) { actif = true }
            .onChange(of: lueur) { chaleur.lueur = lueur }
    }

    private func avancer(_ date: Date) {
        if !chaleur.avancer(date, vers: valeur, seuil: seuil, refroidissement: refroidissement) { actif = false }
    }

    /// la température décroît du bout vers la base ; elle porte plus loin quand la chaleur a eu le temps de remonter
    private func barreau(_ l: CGFloat, _ piste: CGFloat, _ clair: Bool) -> some View {
        let metal = clair ? SIMD3(150.0, 143, 130) : SIMD3(112.0, 110, 112), longueur = piste * (0.1 + 0.26 * chaleur.diffuse)
        let arrets = (0...14).map { i in
            let s = pow(Double(i) / 14, 1.6) * l, t = chaleur.temperature * exp(-max(0, s - hauteur * 0.3) / longueur), e = ChaleurJauge.doux((t - 0.07) / 0.4)
            return Gradient.Stop(color: ChaleurJauge.couleur(metal + (ChaleurJauge.teinte(t) - metal) * e), location: s / l)
        }
        let mat = ChaleurJauge.doux((chaleur.temperature - 0.35) / 0.6) // un métal qui rayonne perd ses ombres
        return Capsule().fill(LinearGradient(stops: arrets, startPoint: .trailing, endPoint: .leading))
            .overlay {
                Capsule().fill(LinearGradient(stops: [
                    .init(color: .white.opacity(0.26 - 0.08 * mat), location: 0), .init(color: .white.opacity(0.05), location: 0.3),
                    .init(color: .black.opacity(0.02), location: 0.56), .init(color: .black.opacity(0.34 - 0.16 * mat), location: 1)], startPoint: .top, endPoint: .bottom))
            }
            .overlay { Capsule().strokeBorder(LinearGradient(colors: [.white.opacity(0.22), .clear], startPoint: .top, endPoint: UnitPoint(x: 0.5, y: 0.3)), lineWidth: 1) }
            .overlay { Capsule().stroke(.black.opacity(0.35), lineWidth: 0.5) }
    }
}

/// Température du barreau : il rougit vite, refroidit lentement, et la chaleur remonte vers la base.
@MainActor @Observable final class ChaleurJauge {
    fileprivate(set) var valeur = 0.0 // affichée : elle rejoint la vraie en douceur
    fileprivate(set) var temperature = 0.0
    fileprivate(set) var diffuse = 0.0
    fileprivate var foyer = CGPoint.zero // le bout du barreau, à l'écran
    fileprivate var portee: CGFloat = 300
    fileprivate var lueur = 1.0
    @ObservationIgnored private var avant: Date?

    fileprivate func poser(_ v: Double, _ seuil: Double) { valeur = v; temperature = Self.chaud(v, seuil); diffuse = temperature; avant = nil }

    fileprivate func avancer(_ date: Date, vers but: Double, seuil: Double, refroidissement: Double) -> Bool {
        let dt = min(0.05, max(0, avant.map { date.timeIntervalSince($0) } ?? 0))
        avant = date
        valeur += (but - valeur) * (1 - exp(-dt / 0.07))
        let veut = Self.chaud(valeur, seuil)
        temperature += (veut - temperature) * (1 - exp(-dt / (veut > temperature ? 0.22 : refroidissement * 0.55)))
        diffuse += (temperature - diffuse) * (1 - exp(-dt / (temperature > diffuse ? 0.6 : refroidissement * 0.7)))
        if abs(but - valeur) < 0.0008, abs(veut - temperature) < 0.004, abs(temperature - diffuse) < 0.012 { poser(but, seuil); return false }
        return true
    }

    fileprivate static func doux(_ x: Double) -> Double { let t = min(1, max(0, x)); return t * t * (3 - 2 * t) }
    private static func chaud(_ v: Double, _ seuil: Double) -> Double { doux((v - seuil) / max(0.01, 1 - seuil)) * 0.97 }
    /// couleurs d'un métal selon sa température (0 : froid, 1 : jaune pâle)
    fileprivate static func teinte(_ t: Double) -> SIMD3<Double> {
        let tons: [(Double, SIMD3<Double>)] = [(0, [74, 20, 12]), (0.22, [92, 20, 10]), (0.42, [150, 32, 12]), (0.6, [212, 66, 18]), (0.78, [246, 128, 34]), (0.92, [255, 184, 78]), (1, [255, 224, 158])]
        let i = max(1, tons.firstIndex { $0.0 >= t } ?? tons.count - 1), (a, b) = (tons[i - 1], tons[i])
        return a.1 + (b.1 - a.1) * min(1, max(0, (t - a.0) / (b.0 - a.0)))
    }
    fileprivate static func couleur(_ c: SIMD3<Double>) -> Color { Color(red: c.x / 255, green: c.y / 255, blue: c.z / 255) }
}

extension View {
    /// pose sur l'élément la part de lumière qui lui revient, à sa place exacte par rapport au bout du barreau
    func eclaire(par chaleur: ChaleurJauge, gain: Double = 1) -> some View { modifier(Eclaire(chaleur: chaleur, gain: gain)) }
}

private struct Eclaire: ViewModifier {
    var chaleur: ChaleurJauge, gain: Double
    @Environment(\.colorScheme) private var theme

    func body(content: Content) -> some View {
        content.overlay {
            GeometryReader { g in
                let f = g.frame(in: .global), a = pow(chaleur.temperature, 1.5) * chaleur.lueur * gain * (theme == .dark ? 0.85 : 0.95)
                let c = ChaleurJauge.couleur(ChaleurJauge.teinte(min(1, chaleur.temperature * 0.9 + 0.06)))
                RadialGradient(stops: [(1.0, 0.0), (0.52, 0.16), (0.24, 0.34), (0.08, 0.6), (0, 1)].map { .init(color: c.opacity(min(1, a * $0.0)), location: $0.1) },
                               center: UnitPoint(x: (chaleur.foyer.x - f.minX) / max(1, f.width), y: (chaleur.foyer.y - f.minY) / max(1, f.height)), startRadius: 0, endRadius: chaleur.portee)
            }
            .mask { content }
            .allowsHitTesting(false).accessibilityHidden(true)
        }
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var valeur = 0.88
    @State private var chaleur = ChaleurJauge()
    @State private var depart: Date?
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let sombre = theme == .dark
        VStack {
            HStack(alignment: .top) {
                VStack(alignment: .leading, spacing: 13) {
                    ForEach([93.0, 141, 118], id: \.self) { l in
                        Capsule().fill(sombre ? Color(red: 0.251, green: 0.251, blue: 0.275) : Color(red: 0.827, green: 0.773, blue: 0.643)).frame(width: l, height: 10).eclaire(par: chaleur, gain: 0.95)
                    }
                }
                .padding(.top, 10)
                Spacer()
                Text(chaleur.valeur, format: .percent.precision(.fractionLength(0)))
                    .font(.system(size: 70, weight: .semibold)).monospacedDigit().tracking(-1.4)
                    .foregroundStyle(sombre ? Color(red: 0.894, green: 0.863, blue: 0.796) : Color(red: 0.169, green: 0.149, blue: 0.098))
                    .fixedSize().eclaire(par: chaleur, gain: 1.5)
            }
            Spacer()
            JaugeIncandescente(valeur: Binding(get: { valeur }, set: { depart = nil; valeur = $0 }), chaleur: chaleur)
        }
        .padding(38)
        .frame(width: 439, height: 261)
        .background {
            RoundedRectangle(cornerRadius: 27).fill(sombre ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89)).eclaire(par: chaleur, gain: sombre ? 0.8 : 0.62)
        }
        .overlay { RoundedRectangle(cornerRadius: 27).strokeBorder(.primary.opacity(0.1)).allowsHitTesting(false) }
        .background { TimelineView(.animation(paused: depart == nil)) { t in Color.clear.onChange(of: t.date) { jouer(t.date) } } }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay(alignment: .bottomTrailing) {
            Button("Rejouer", systemImage: "arrow.counterclockwise") { if !calme { depart = .now } }
                .labelStyle(.iconOnly).buttonStyle(.plain).foregroundStyle(.secondary).padding(18)
        }
    }

    /// la jauge se vide et refroidit, puis remonte jusqu'à la limite
    private func jouer(_ date: Date) {
        guard let depart else { return }
        let etapes = [(0.0, 0.88), (0.5, 0.4), (1.05, 0.4), (1.95, 0.96), (2.15, 0.96), (2.6, 0.88)], x = max(0, date.timeIntervalSince(depart))
        guard let i = etapes.firstIndex(where: { $0.0 > x }) else { valeur = 0.88; self.depart = nil; return }
        let (a, b) = (etapes[i - 1], etapes[i]), t = (x - a.0) / (b.0 - a.0)
        valeur = a.1 + (b.1 - a.1) * t * t * (3 - 2 * t)
    }
}

#Preview { Essai() }
