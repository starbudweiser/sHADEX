import SwiftUI

/// Braise sur le bouton principal (sHADEX)
/// Un reflet traverse le bouton au survol ; au clic, il s'allume et lâche une gerbe d'étincelles qui retombent et s'éteignent.
struct BoutonBraise: PrimitiveButtonStyle {
    var nombre = 46 // sx:nombre
    var vie: Double = 1.075 // sx:vie/1000
    var elan: Double = 1 // sx:elan
    var gravite: Double = 0.13 // sx:gravite
    var reflet = true // sx:reflet
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141)
    var rayon: Double = 14

    func makeBody(configuration: Configuration) -> some View { Foyer(style: self, configuration: configuration) }
}

extension PrimitiveButtonStyle where Self == BoutonBraise {
    /// Le libellé, marges comprises, donne la taille du bouton ; le style fournit le fond.
    static var braise: BoutonBraise { BoutonBraise() }
}

private struct Foyer: View {
    var style: BoutonBraise, configuration: PrimitiveButtonStyleConfiguration

    @State private var clics = 0
    @State private var gerbes: [Gerbe] = []
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        Button(role: configuration.role) {
            clics += 1
            if !calme, style.nombre > 0 { gerbes.append(Gerbe(style.nombre)) }
            configuration.trigger()
        } label: { configuration.label }
            .buttonStyle(SurfaceBraise(style: style, clics: clics))
            .overlay { if !gerbes.isEmpty { VolEtincelles(gerbes: gerbes, style: style) } }
            // la gerbe disparaît avec sa dernière étincelle : plus rien ne tourne
            .task(id: gerbes.last?.id) {
                guard !gerbes.isEmpty, (try? await Task.sleep(for: .seconds(style.vie * 1.4))) != nil else { return }
                gerbes = []
            }
    }
}

private struct SurfaceBraise: ButtonStyle {
    var style: BoutonBraise, clics: Int

    func makeBody(configuration: Configuration) -> some View { Surface(style: style, clics: clics, configuration: configuration) }
}

/// Le bouton lui-même : fond, reflet au survol, lueur au clic.
private struct Surface: View {
    var style: BoutonBraise, clics: Int, configuration: ButtonStyleConfiguration

    @State private var passage = -1.2
    @Environment(\.isEnabled) private var actif
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let appui = configuration.isPressed
        let forme = RoundedRectangle(cornerRadius: style.rayon)
        configuration.label
            .background { GeometryReader { bande($0.size) }.background(style.couleur) }
            .overlay {
                GeometryReader { lueur($0.size) }
                    .keyframeAnimator(initialValue: 0.0, trigger: clics) { $0.opacity($1) } keyframes: { _ in
                        LinearKeyframe(0.85, duration: 0.105, timingCurve: .easeOut)
                        LinearKeyframe(0, duration: 0.595, timingCurve: .easeOut)
                    }
                    .allowsHitTesting(false)
            }
            .clipShape(forme)
            .contentShape(forme)
            .opacity(actif ? 1 : 0.45)
            .scaleEffect(appui ? 0.96 : 1)
            .animation(calme ? nil : appui ? .easeOut(duration: 0.08) : .timingCurve(0.2, 1.5, 0.4, 1, duration: 0.35), value: appui)
            .onHover { dedans in
                passage = -1.2
                guard dedans, style.reflet, actif, !calme else { return }
                withAnimation(.timingCurve(0.3, 0.1, 0.2, 1, duration: 0.95)) { passage = 1.2 }
            }
    }

    /// Le reflet : une bande inclinée à 105 degrés qui passe derrière le libellé.
    private func bande(_ t: CGSize) -> some View {
        let creme = Color(red: 1, green: 0.98, blue: 0.922)
        let l = t.width + 4, h = t.height + 4, portee = (l * 0.966 + h * 0.259) / 2
        return LinearGradient(stops: [
            .init(color: creme.opacity(0), location: 0.3), .init(color: creme.opacity(0.55), location: 0.48),
            .init(color: creme.opacity(0.1), location: 0.56), .init(color: creme.opacity(0), location: 0.7),
        ], startPoint: UnitPoint(x: 0.5 - 0.966 * portee / l, y: 0.5 - 0.259 * portee / h), endPoint: UnitPoint(x: 0.5 + 0.966 * portee / l, y: 0.5 + 0.259 * portee / h))
        .frame(width: l, height: h)
        .offset(x: passage * l - 2, y: -2)
    }

    private func lueur(_ t: CGSize) -> some View {
        let chaud = Color(red: 1, green: 0.941, blue: 0.784)
        return EllipticalGradient(stops: [.init(color: chaud.opacity(0.9), location: 0), .init(color: chaud.opacity(0), location: 0.7)], startRadiusFraction: 0, endRadiusFraction: 0.5)
            .frame(width: t.width * 1.2, height: t.height * 2.4)
            .position(x: t.width / 2, y: t.height)
    }
}

private struct Gerbe: Identifiable {
    struct Etincelle {
        var x = Double.random(in: 0...1), y = Double.random(in: 0.3...0.8) // départ, dans le bouton
        var vx = -Double.random(in: 0.6...5.8) * (Double.random(in: 0...1) < 0.82 ? 1 : -0.35), vy = Double.random(in: -2.6...0.8)
        var vie = Double.random(in: 0.6...1.4), rayon = Double.random(in: 0.7...2.4)
        var phase = Double.random(in: 0...6.28), chaleur = Double.random(in: 0.6...1)
    }
    let id = UUID(), depart = Date.now
    let etincelles: [Etincelle]

    init(_ nombre: Int) { etincelles = (0..<nombre).map { _ in Etincelle() } }
}

private struct VolEtincelles: View {
    var gerbes: [Gerbe], style: BoutonBraise
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let clair = theme == .light
        TimelineView(.animation) { temps in
            Canvas { c, t in
                // sur un fond clair, la lumière ajoutée ne se verrait pas : braises plus sombres, peintes
                c.blendMode = clair ? .normal : .plusLighter
                for gerbe in gerbes {
                    let ecoule = temps.date.timeIntervalSince(gerbe.depart)
                    for e in gerbe.etincelles { tracer(e, ecoule, c, t, clair) }
                }
            }
        }
        .padding(-marge)
        .allowsHitTesting(false)
        .accessibilityHidden(true)
    }

    /// Place laissée autour du bouton pour le vol.
    private var marge: Double {
        let n = style.vie * 84, freine = 65.7 * (1 - pow(0.985, n))
        return min(max(5.8 * style.elan * freine, 0.8 * style.elan * freine + style.gravite * 66.7 * (n - freine)) + 20, 800)
    }

    private func tracer(_ e: Gerbe.Etincelle, _ ecoule: Double, _ c: GraphicsContext, _ t: CGSize, _ clair: Bool) {
        let age = ecoule / (style.vie * e.vie)
        guard age >= 0, age < 1 else { return }
        // n : images de 1/60 s ; vitesse freinée de 1,5 % par image, plus la pesanteur et un léger flottement
        let n = ecoule * 60, reste = pow(0.985, n), freine = 65.7 * (1 - reste)
        let vx0 = e.vx * style.elan + 0.225 * cos(e.phase), vy0 = e.vy * style.elan
        let vx = vx0 * reste - 0.225 * cos(0.133 * n + e.phase), vy = vy0 * reste + style.gravite * 66.7 * (1 - reste)
        let x = marge + 4 + e.x * (t.width - 2 * marge - 8) + vx0 * freine - 1.69 * (sin(0.133 * n + e.phase) - sin(e.phase))
        let y = marge + e.y * (t.height - 2 * marge) + vy0 * freine + style.gravite * 66.7 * (n - freine)

        let fondu = pow(1 - age, 1.4), chaud = e.chaleur * (1 - age * 0.8)
        let teinte = clair
            ? Color(red: 210 / 255, green: (70 + 70 * chaud) / 255, blue: 10 / 255)
            : Color(red: 1, green: (110 + 140 * chaud) / 255, blue: (20 + 170 * max(0, chaud - 0.6)) / 255)
        let centre = CGPoint(x: x, y: y), r = e.rayon * 5
        c.fill(Path(ellipseIn: CGRect(x: x - r, y: y - r, width: 2 * r, height: 2 * r)), with: .radialGradient(
            Gradient(colors: [teinte.opacity((clair ? 0.18 : 0.32) * fondu), teinte.opacity(0)]), center: centre, startRadius: 0, endRadius: r))
        c.stroke(Path { $0.move(to: CGPoint(x: x - vx * 3.2, y: y - vy * 3.2)); $0.addLine(to: centre) },
                 with: .color(teinte.opacity(0.95 * fondu)), style: StrokeStyle(lineWidth: e.rayon * 1.1, lineCap: .round))
    }
}

// MARK: - Essai

struct Essai: View {
    var body: some View {
        Button {} label: {
            Text("LANCER").font(.system(size: 23, weight: .bold)).foregroundStyle(Color(white: 0.1))
                .padding(.horizontal, 56).padding(.vertical, 20)
        }
        .buttonStyle(.braise)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

#Preview { Essai() }
