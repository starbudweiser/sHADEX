import SwiftUI

/// Aurore boréale (sHADEX)
/// Une aurore se lève derrière le titre d'une page puis reste immobile ; elle ondule un peu quand le curseur passe.
struct Aurore: ViewModifier {
    var intensite: Double = 0.58 // sx:intensite
    var levee: Double = 5.2 // sx:levee/1000
    var hauteur: Double = 160 // sx:hauteur
    var definition: Double = 0.55 // sx:definition
    var curseur = true // sx:curseur
    var couleurA = Color(red: 0.361, green: 0.922, blue: 0.620) // sx:couleurA
    var couleurB = Color(red: 0.200, green: 0.702, blue: 0.780) // sx:couleurB
    var couleurC = Color(red: 0.980, green: 0.600, blue: 0.251) // sx:couleurC

    @State private var depart = Date.now
    @State private var souris = SuiviAurore()
    @State private var fin = Date.now // au-delà, l'image est figée et plus rien ne se calcule
    @State private var anime = false
    @State private var largeur = 1.0
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        content
            .background(alignment: .top) {
                TimelineView(.animation(paused: !anime)) { temps in ciel(a: anime ? temps.date : fin) }
                    .frame(height: hauteur)
                    .allowsHitTesting(false)
                    .accessibilityHidden(true)
            }
            .contentShape(Rectangle())
            .onGeometryChange(for: Double.self) { $0.size.width } action: { largeur = max($0, 1) }
            .onContinuousHover { phase in
                guard curseur, !calme else { return }
                if case .active(let p) = phase {
                    suivre(CGPoint(x: min(max(p.x / largeur, 0), 1), y: min(max(1 - p.y / hauteur, 0), 1)))
                } else {
                    suivre(CGPoint(x: 0.5, y: 0.5))
                }
            }
            .onAppear {
                depart = .now
                fin = calme ? .now : .now + levee
            }
            .task(id: fin) {
                anime = fin > .now
                try? await Task.sleep(for: .seconds(max(fin.timeIntervalSinceNow, 0)))
                if !Task.isCancelled { anime = false }
            }
    }

    private func suivre(_ cible: CGPoint) {
        souris = souris.vers(cible, a: .now)
        fin = max(fin, .now + SuiviAurore.duree)
    }

    private func ciel(a date: Date) -> some View {
        let p = calme || levee == 0 ? 1 : min(max(date.timeIntervalSince(depart) / levee, 0), 1)
        let suivi = souris.etat(a: date)
        return GeometryReader { geo in
            // calculé en petit, puis agrandi : la lumière est douce, l'œil n'y perd rien
            let petit = CGSize(width: max(geo.size.width * definition, 1), height: max(geo.size.height * definition, 1))
            Rectangle()
                .frame(width: petit.width, height: petit.height)
                .colorEffect(ShaderLibrary.shadexAurore(
                    .float2(petit), .float(11 + (1 - pow(1 - p, 3)) * 7 + suivi.derive), .float2(suivi.point),
                    .float(min(1, p / 0.3)), .float(intensite), .color(couleurA), .color(couleurB), .color(couleurC)))
                .drawingGroup()
                .scaleEffect(1 / definition, anchor: .topLeading)
        }
        .mask(LinearGradient(stops: [
            .init(color: .clear, location: 0), .init(color: .black, location: 0.35), .init(color: .black, location: 0.5), .init(color: .clear, location: 1),
        ], startPoint: .top, endPoint: .bottom))
    }
}

/// Le curseur suivi avec un retard ; chaque déplacement fait aussi avancer un peu le temps de l'aurore.
private struct SuiviAurore {
    static let duree = 1.2
    var origine = CGPoint(x: 0.5, y: 0.5), cible = CGPoint(x: 0.5, y: 0.5)
    var instant = Date.now, derive = 0.0

    func etat(a date: Date) -> (point: CGPoint, derive: Double) {
        let part = 1 - exp(-5.66 * max(date.timeIntervalSince(instant), 0)) // 9 % du reste à chaque image
        let dx = (cible.x - origine.x) * part, dy = (cible.y - origine.y) * part
        return (CGPoint(x: origine.x + dx, y: origine.y + dy), derive + (abs(dx) + abs(dy)) * 1.6)
    }

    func vers(_ nouvelle: CGPoint, a date: Date) -> SuiviAurore {
        let ici = etat(a: date)
        return SuiviAurore(origine: ici.point, cible: nouvelle, instant: date, derive: ici.derive)
    }
}

extension View {
    /// Sur l'en-tête : l'aurore passe derrière lui, depuis le haut. Pensée pour un fond sombre.
    func aurore() -> some View { modifier(Aurore()) }
}

// MARK: - Essai

struct Essai: View {
    var body: some View {
        Text("Bonsoir")
            .font(.system(size: 40, weight: .bold))
            .padding(32)
            .frame(maxWidth: .infinity, alignment: .leading)
            .frame(height: 220, alignment: .bottomLeading)
            .aurore()
            .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

#Preview { Essai() }
