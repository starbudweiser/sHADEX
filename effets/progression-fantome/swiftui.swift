import SwiftUI

/// Progression fantôme (sHADEX)
/// La barre court contre elle-même : une silhouette montre où en était la même tâche la dernière fois, l'écart est coté en secondes.
struct ProgressionFantome: View {
    /// avancement réel, de 0 à 1, et temps écoulé en secondes
    var avancement: Double
    var temps: Double
    /// la course précédente, telle que `CourseMesuree.noter` l'a relevée
    var fantome: CourseMesuree
    var titre = "Progression"
    /// hauteur de la barre ; la cote et l'écart prennent autant de place au-dessus
    var hauteur: CGFloat = 74
    var presence: Double = 0.7 // sx:presence
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141) // sx:couleur

    @Environment(\.colorScheme) private var theme
    @State private var largeTexte = 0.0

    var body: some View {
        // écart en secondes : le temps qu'avait pris le fantôme pour atteindre le même point
        let p = min(1, max(0, avancement)), f = fantome.avancement(a: temps), ecart = p <= 0 ? 0 : Int((temps - fantome.instant(de: p)).rounded())
        let texte = (ecart < 0 ? "\u{2212}" : ecart > 0 ? "+" : "") + "\(abs(ecart))\u{a0}s"
        GeometryReader { g in
            let L = g.size.width, a = L * min(p, f), b = L * max(p, f)
            ZStack(alignment: .bottomLeading) {
                Color.clear
                barre(L, p, f)
                cote.frame(width: max(0, b - a), height: hauteur * 0.13)
                    .opacity(min(1, (b - a) / (L * 0.03))).offset(x: a, y: -hauteur * 1.16)
                Text(texte)
                    .font(.system(size: hauteur * 0.62, weight: .bold)).tracking(-hauteur * 0.012).monospacedDigit()
                    .animation(.easeInOut(duration: 0.3)) { $0.foregroundStyle(ecart < 0 ? AnyShapeStyle(encre) : AnyShapeStyle(.secondary)) }
                    .fixedSize()
                    .onGeometryChange(for: Double.self) { $0.size.width } action: { largeTexte = $0 }
                    .offset(x: max(0, min(L - largeTexte, (a + b - largeTexte) / 2)), y: -hauteur * 1.28)
            }
        }
        .frame(height: hauteur * 2.03)
        .accessibilityElement()
        .accessibilityLabel(titre)
        .accessibilityValue("\(Int((p * 100).rounded())) %, \(texte)")
    }

    private var ton: Color { theme == .dark ? couleur : couleur.mix(with: Color(red: 0.816, green: 0.376, blue: 0), by: 0.26, in: .device) }
    private var encre: Color { theme == .dark ? ton : ton.mix(with: Color(red: 0.42, green: 0.184, blue: 0), by: 0.38, in: .device) }
    private var forme: RoundedRectangle { RoundedRectangle(cornerRadius: hauteur * 0.3, style: .circular) }

    /// chaque forme fait toute la largeur et glisse depuis la gauche, découpée par la piste
    private func barre(_ L: Double, _ p: Double, _ f: Double) -> some View {
        ZStack {
            theme == .dark ? Color(red: 0.173, green: 0.173, blue: 0.192) : Color(red: 0.882, green: 0.839, blue: 0.741)
            forme.fill(.primary.opacity(0.13)).opacity(presence).offset(x: L * (f - 1))
            bord(.primary).offset(x: L * (f - 1))
            ZStack {
                ton
                LinearGradient(stops: [.init(color: .white.opacity(0.09), location: 0), .init(color: .clear, location: 0.5), .init(color: Color(red: 0.353, green: 0.157, blue: 0).opacity(0.08), location: 1)], startPoint: .top, endPoint: .bottom)
                // la silhouette recouverte par la barre pleine : assombrie, son bord aussi
                forme.fill(Color(red: 0.431, green: 0.133, blue: 0).opacity(0.3)).opacity(presence).offset(x: L * (f - p))
                bord(Color(red: 0.361, green: 0.149, blue: 0)).offset(x: L * (f - p))
            }
            .clipShape(forme).offset(x: L * (p - 1))
        }
        .frame(height: hauteur).clipShape(forme)
    }

    /// seul le bout droit de la silhouette est cerné
    private func bord(_ c: some ShapeStyle) -> some View {
        let r = hauteur * 0.3
        return forme.strokeBorder(c, lineWidth: hauteur * 0.03 + 0.7).opacity(presence)
            .mask(alignment: .trailing) { LinearGradient(colors: [.clear, .black], startPoint: .leading, endPoint: UnitPoint(x: 0.3, y: 0.5)).frame(width: r) }
    }

    /// accolade entre les deux fronts
    private var cote: some View {
        GeometryReader { g in
            let l = g.size.width, h = g.size.height, r = min(3, l / 2)
            Path { p in
                p.move(to: CGPoint(x: 0, y: h))
                p.addArc(tangent1End: .zero, tangent2End: CGPoint(x: l, y: 0), radius: r)
                p.addArc(tangent1End: CGPoint(x: l, y: 0), tangent2End: CGPoint(x: l, y: h), radius: r)
                p.addLine(to: CGPoint(x: l, y: h))
            }
            .stroke(.secondary, lineWidth: hauteur * 0.012 + 0.6)
        }
    }
}

/// Une course relevée au fil de la tâche ; finie, elle devient le fantôme de la suivante.
struct CourseMesuree: Equatable {
    /// (secondes, avancement)
    private(set) var points: [SIMD2<Double>] = [.zero]

    init(_ points: [(Double, Double)] = [(0, 0)]) { self.points = points.map { SIMD2($0.0, $0.1) } }

    var fin: Double { points.last?.x ?? 0 }

    /// à appeler à chaque avancement de la vraie tâche
    mutating func noter(_ avancement: Double, a secondes: Double) {
        guard let d = points.last, secondes > d.x, avancement > d.y else { return }
        points.append(SIMD2(secondes, min(1, avancement)))
    }

    /// avancement au temps t, sur la courbe monotone qui passe par les mesures
    func avancement(a t: Double) -> Double {
        guard let i = points.indices.dropLast().first(where: { points[$0 + 1].x >= t }) else { return points.last?.y ?? 0 }
        guard t > points[i].x else { return points[i].y }
        func pente(_ i: Int) -> Double { let d = points[i + 1] - points[i]; return d.y / max(1e-6, d.x) }
        func tangente(_ i: Int) -> Double {
            if i == 0 { return pente(0) }
            if i == points.count - 1 { return pente(i - 1) }
            let a = pente(i - 1), b = pente(i)
            return a * b <= 0 ? 0 : 2 * a * b / (a + b)
        }
        let p = points[i], q = points[i + 1], h = q.x - p.x, u = (t - p.x) / h, v = 1 - u
        return p.y * (1 + 2 * u) * v * v + h * tangente(i) * u * v * v + q.y * u * u * (3 - 2 * u) - h * tangente(i + 1) * u * u * v
    }

    /// temps auquel un avancement a été atteint
    func instant(de p: Double) -> Double {
        var a = 0.0, b = fin
        for _ in 0..<26 { let m = (a + b) / 2; if avancement(a: m) < p { a = m } else { b = m } }
        return (a + b) / 2
    }
}

// MARK: - Essai

struct Essai: View {
    /// la démonstration accélère le temps : une tâche de 48 s se joue en quelques secondes
    var duree: Double = 3 // sx:duree

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var numero = 1
    @State private var temps = 31.0
    @State private var avant: Date?
    @State private var anime = false
    private let courses = [
        CourseMesuree([(0, 0), (6, 0.21), (12, 0.38), (18, 0.5), (24, 0.6), (32, 0.71), (40, 0.86), (48, 1)]),
        CourseMesuree([(0, 0), (6, 0.09), (12, 0.22), (18, 0.4), (24, 0.63), (30, 0.8), (36, 0.92), (42, 1)]),
        CourseMesuree([(0, 0), (5, 0.17), (11, 0.27), (18, 0.36), (25, 0.62), (32, 0.88), (38, 1)]),
        CourseMesuree([(0, 0), (7, 0.13), (14, 0.34), (21, 0.58), (28, 0.68), (36, 0.8), (45, 1)]),
    ]

    var body: some View {
        let course = courses[numero], fantome = courses[(numero + 3) % 4]
        VStack(spacing: 22) {
            HStack(spacing: 14) {
                Circle().fill(.secondary).opacity(0.6).frame(width: 16, height: 16)
                Capsule().fill(.primary.opacity(0.7)).frame(width: 150, height: 12)
                Spacer()
                Capsule().fill(.secondary).opacity(0.5).frame(width: 62, height: 8)
            }
            TimelineView(.animation(paused: !anime)) { instant in
                ProgressionFantome(avancement: course.avancement(a: temps), temps: temps, fantome: fantome)
                    .onChange(of: instant.date) { _, date in
                        guard anime else { return }
                        let t = min(course.fin, temps + (avant.map { min(0.034, date.timeIntervalSince($0)) } ?? 1 / 60) * 48 / duree)
                        (avant, temps, anime) = (date, t, t < course.fin)
                    }
            }
        }
        .padding(30).frame(width: 474)
        .background(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: RoundedRectangle(cornerRadius: 28))
        .overlay { RoundedRectangle(cornerRadius: 28).strokeBorder(.primary.opacity(0.1)) }
        .contentShape(Rectangle())
        .onTapGesture {
            // une nouvelle course se mesure à la précédente
            if temps >= course.fin { numero = (numero + 1) % 4 }
            (temps, avant, anime) = calme ? (courses[numero].fin, nil, false) : (0, nil, true)
        }
        .accessibilityAddTraits(.isButton)
    }
}

#Preview { Essai() }
