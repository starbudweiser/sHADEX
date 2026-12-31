import SwiftUI

/// Ombre d'atterrissage (sHADEX)
/// Pendant un glisser, l'ombre quitte l'objet et se cale dans la case où il va tomber ; au lâcher, il rejoint son ombre.
struct OmbreDAtterrissage<Donnee: Identifiable, Carte: View, Case: View>: View {
    var elements: [Donnee]
    /// La case occupée par chaque élément, numérotée de gauche à droite puis de haut en bas.
    @Binding var places: [Donnee.ID: Int]
    var cases = 6
    var colonnes = 3
    var taille = CGSize(width: 138, height: 100)
    var espacement: CGFloat = 16
    var arrondi: CGFloat = 11
    var hauteur: Double = 1 // sx:hauteur
    var flou: Double = 14 // sx:flou
    var densite: Double = 0.75 // sx:densite
    var duree: Double = 0.32 // sx:duree/1000
    @ViewBuilder var carte: (Donnee) -> Carte
    @ViewBuilder var emplacement: () -> Case

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var prise: Prise<Donnee.ID>?
    @State private var bouge = false
    @FocusState private var vise: Donnee.ID?

    var body: some View {
        TimelineView(.animation(paused: !bouge)) { temps in
            ZStack {
                ForEach(0..<cases, id: \.self) { emplacement().frame(width: taille.width, height: taille.height).position(centre($0)) }
                if let o = prise {
                    RoundedRectangle(cornerRadius: arrondi)
                        .fill(theme == .dark ? .black : Color(red: 0.24, green: 0.165, blue: 0.047))
                        .frame(width: taille.width, height: taille.height)
                        .scaleEffect(1 - 0.03 * o.h).blur(radius: 0.6 + flou * o.h * o.h)
                        .opacity(densite * (1 - 0.22 * o.h) * min(1, o.h * 6))
                        .position(o.ombre).zIndex(3).allowsHitTesting(false)
                }
                ForEach(elements) { objet($0) }
            }
            .onChange(of: temps.date) { avant, apres in
                let dt = apres.timeIntervalSince(avant)
                avancer(dt > 0.1 ? 1 / 60 : dt)
            }
        }
        .frame(width: centre(colonnes - 1).x + taille.width / 2, height: centre(cases - 1).y + taille.height / 2)
        .coordinateSpace(.named("shadex.plateau"))
    }

    private func objet(_ element: Donnee) -> some View {
        let id = element.id, o = prise.flatMap { $0.id == id ? $0 : nil }
        return carte(element)
            .frame(width: taille.width, height: taille.height)
            .overlay { if vise == id { RoundedRectangle(cornerRadius: arrondi).stroke(.primary, lineWidth: 2).padding(-4) } }
            .scaleEffect(1 + 0.09 * (o?.h ?? 0) * hauteur)
            .rotationEffect(.degrees(o?.incline ?? 0))
            .position(o?.p ?? centre(places[id] ?? 0))
            .zIndex(o == nil ? 2 : 5)
            .gesture(DragGesture(minimumDistance: 0, coordinateSpace: .named("shadex.plateau")).onChanged { g in
                if prise?.id != id || prise?.main == nil { prendre(id) }
                guard let appui = prise?.appui ?? prise.map({ CGPoint(x: $0.p.x + jet.x * $0.h - g.startLocation.x, y: $0.p.y + jet.y * $0.h - g.startLocation.y) }) else { return }
                // on tient l'objet par le point du sol qu'il surplombe
                prise?.appui = appui
                prise?.main = CGPoint(x: g.location.x + appui.x, y: g.location.y + appui.y)
                bouge = true
            }.onEnded { _ in lacher() })
            .focusable(interactions: .activate).focused($vise, equals: id).focusEffectDisabled()
            .onKeyPress { clavier($0.key, id) }
            .accessibilityAddTraits(.isButton)
            .accessibilityAdjustableAction { sens in // VoiceOver : case libre suivante ou précédente
                let ici = places[id] ?? 0, libres = (0..<cases).filter { libre($0, id) && $0 != ici }
                if let but = sens == .increment ? libres.first(where: { $0 > ici }) : libres.last(where: { $0 < ici }) { places[id] = but }
            }
    }

    private func centre(_ k: Int) -> CGPoint {
        CGPoint(x: Double(k % colonnes) * (taille.width + espacement) + taille.width / 2, y: Double(k / colonnes) * (taille.height + espacement) + taille.height / 2)
    }
    private func libre(_ k: Int, _ id: Donnee.ID) -> Bool { !elements.contains { places[$0.id] == k && $0.id != id } }
    /// Décalage de l'ombre d'un objet levé : la lumière vient d'en haut à gauche.
    private var jet: CGPoint { CGPoint(x: taille.width * 0.42 * hauteur, y: taille.height * 0.74 * hauteur) }

    private func prendre(_ id: Donnee.ID) {
        if prise?.id == id { prise?.chute = nil; return }
        if prise != nil { ranger() }
        let k = places[id] ?? 0
        prise = Prise(id: id, origine: k, cible: k, p: centre(k), ombre: centre(k))
    }
    private func lacher() {
        guard let o = prise else { return }
        if calme { return ranger() }
        prise?.main = nil
        prise?.appui = nil
        prise?.chute = (0, o.p, o.h, o.incline)
        bouge = true
    }
    /// L'objet change réellement de case.
    private func ranger() {
        if let o = prise { places[o.id] = o.cible }
        prise = nil
        bouge = false
    }

    /// Espace prend ou pose, les flèches changent de case, Échap rend l'objet à sa place.
    private func clavier(_ touche: KeyEquivalent, _ id: Donnee.ID) -> KeyPress.Result {
        let tenu = prise?.id == id && prise?.chute == nil
        let sens: [KeyEquivalent: (Double, Double)] = [.leftArrow: (-1, 0), .rightArrow: (1, 0), .upArrow: (0, -1), .downArrow: (0, 1)]
        if touche == .space || touche == .return {
            if tenu { lacher() } else { prendre(id); survoler(prise?.cible ?? 0) }
        } else if touche == .escape, let o = prise { prise?.cible = o.origine; lacher() }
        else if tenu, let s = sens[touche], let o = prise {
            let ici = centre(o.cible)
            let notes = (0..<cases).filter { libre($0, id) }.map { k -> (Int, Double, Double) in
                let dx = centre(k).x - ici.x, dy = centre(k).y - ici.y
                return (k, dx * s.0 + dy * s.1, abs(dx * s.1 + dy * s.0))
            }
            if let mieux = notes.filter({ $0.1 > 1 }).min(by: { $0.1 + $0.2 * 2 < $1.1 + $1.2 * 2 }) { survoler(mieux.0) }
        } else { return .ignored }
        return .handled
    }
    private func survoler(_ k: Int) {
        prise?.cible = k
        prise?.main = centre(k)
        prise?.impose = 0.8
        bouge = true
    }

    private func avancer(_ dt: Double) {
        guard var o = prise else { bouge = false; return }
        var actif = false
        if var c = o.chute {
            c.t += dt
            let a = min(1, c.t / duree), e = a * a * (3 - 2 * a), m = centre(o.cible)
            if a == 1 { return ranger() }
            o.p = CGPoint(x: c.de.x + (m.x - c.de.x) * e, y: c.de.y + (m.y - c.de.y) * e)
            (o.h, o.incline, o.chute, actif) = (c.h * (1 - e), c.incline * (1 - e), c, true)
        } else if let main = o.main {
            let but = CGPoint(x: main.x - jet.x * (o.impose ?? o.h), y: main.y - jet.y * (o.impose ?? o.h)), q = 1 - exp(-dt / 0.045), x0 = o.p.x
            o.p = CGPoint(x: o.p.x + (but.x - o.p.x) * q, y: o.p.y + (but.y - o.p.y) * q)
            let sol = CGPoint(x: o.p.x + jet.x * o.h, y: o.p.y + jet.y * o.h)
            func loin(_ k: Int) -> Double { hypot(centre(k).x - sol.x, centre(k).y - sol.y) }
            if o.impose == nil { // la case tenue garde un peu l'ombre
                o.cible = (0..<cases).filter { libre($0, o.id) }.min { loin($0) - ($0 == o.cible ? taille.width * 0.1 : 0) < loin($1) - ($1 == o.cible ? taille.width * 0.1 : 0) } ?? o.cible
            }
            let hv = o.impose ?? 0.5 + 0.45 * min(1, loin(o.cible) / (taille.width * 0.9)) // plus près de l'aplomb, plus bas
            o.h += (hv - o.h) * (1 - exp(-dt / 0.09))
            let penche = min(max((o.p.x - x0) / dt / (taille.width * 6), -1), 1) * 3.2
            o.incline += (penche - o.incline) * (1 - exp(-dt / 0.1))
            actif = hypot(but.x - o.p.x, but.y - o.p.y) > 0.1 || abs(hv - o.h) > 0.002 || abs(o.incline) > 0.02
        }
        // l'ombre rejoint sa case comme un aimant : vive, un soupçon d'élan
        let m = centre(o.cible)
        for _ in 0..<4 {
            o.elan.dx += ((m.x - o.ombre.x) * 420 - o.elan.dx * 33) * dt / 4
            o.elan.dy += ((m.y - o.ombre.y) * 420 - o.elan.dy * 33) * dt / 4
            o.ombre.x += o.elan.dx * dt / 4
            o.ombre.y += o.elan.dy * dt / 4
        }
        if calme { o.ombre = m; o.elan = .zero }
        prise = o
        bouge = actif || hypot(m.x - o.ombre.x, m.y - o.ombre.y) > 0.1 || hypot(o.elan.dx, o.elan.dy) > 1
    }
}

/// L'objet en main : sa place, sa hauteur de 0 à 1, son inclinaison, et l'ombre avec son élan.
private struct Prise<ID: Hashable> {
    var id: ID, origine: Int, cible: Int
    var p: CGPoint, h = 0.0, incline = 0.0
    var ombre: CGPoint, elan = CGVector.zero
    var main: CGPoint?, appui: CGPoint?, impose: Double?
    var chute: (t: Double, de: CGPoint, h: Double, incline: Double)?
}

// MARK: - Essai

private struct EssaiCarte: Identifiable { let id: Int, largeur: CGFloat }

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var places = [0: 0, 1: 1, 2: 3, 3: 4]
    private let cartes = [EssaiCarte(id: 0, largeur: 62), EssaiCarte(id: 1, largeur: 48), EssaiCarte(id: 2, largeur: 54), EssaiCarte(id: 3, largeur: 0)]

    var body: some View {
        OmbreDAtterrissage(elements: cartes, places: $places) { c in
            Group {
                if c.largeur == 0 {
                    EssaiPaysage().clipShape(.rect(cornerRadius: 8)).padding(3.6).background(teinte(0xE4DCCB, 0xFFFAF0), in: .rect(cornerRadius: 11))
                } else {
                    VStack(alignment: .leading, spacing: 8) {
                        Capsule().frame(width: c.largeur * 1.08, height: 7.6).opacity(0.62)
                        Capsule().frame(width: c.largeur * 0.65, height: 7.6).opacity(0.32)
                    }
                    .foregroundStyle(teinte(0xE4DCCB, 0x2B2619))
                    .padding(15).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottomLeading)
                    .background(teinte(0x6F6C69, 0xF7F1E3), in: .rect(cornerRadius: 11))
                }
            }
            .compositingGroup()
            .shadow(color: teinte(0x000000, 0x50370F).opacity(0.42), radius: 2.2, x: 1.2, y: 2)
            .accessibilityLabel(c.largeur == 0 ? "Photo" : "Carte \(c.id + 1)")
        } emplacement: {
            RoundedRectangle(cornerRadius: 11)
                .fill(teinte(0x3C3C42, 0xD9CCAF).shadow(.inner(color: teinte(0x000000, 0x50370F).opacity(0.3), radius: 2.4, x: 1, y: 1.4)))
        }
        .padding(18)
        .background {
            RoundedRectangle(cornerRadius: 22).fill(teinte(0x4C4B50, 0xE1D6BD))
                .shadow(color: teinte(0x000000, 0x50370F).opacity(0.32), radius: 14, y: 12)
        }
        .offset(y: 26)
    }

    private func teinte(_ sombre: Int, _ clair: Int) -> Color {
        let v = theme == .dark ? sombre : clair
        return Color(red: Double(v >> 16 & 255) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255)
    }
}

/// Un paysage dessiné, pour ne dépendre d'aucune image.
private struct EssaiPaysage: View {
    var body: some View {
        Canvas { dessin, t in
            let ciel = Gradient(colors: [Color(red: 0.42, green: 0.45, blue: 0.5), Color(red: 0.88, green: 0.66, blue: 0.52)])
            dessin.fill(Path(CGRect(origin: .zero, size: t)), with: .linearGradient(ciel, startPoint: .zero, endPoint: .init(x: 0, y: t.height * 0.6)))
            for (k, (base, ampleur, v)) in [(0.58, 0.3, 0.42), (0.66, 0.16, 0.27), (0.78, 0.1, 0.13)].enumerated() {
                var crete = Path()
                crete.move(to: .init(x: 0, y: t.height))
                for i in 0...90 {
                    let x = Double(i) / 90, p = Double(k)
                    let y = base - ampleur * (0.6 * abs(sin(x * 4.2 + p * 2.3)) + 0.3 * abs(sin(x * 11.3 + p)) + 0.1 * sin(x * 41 + p))
                    crete.addLine(to: .init(x: x * t.width, y: y * t.height))
                }
                crete.addLine(to: .init(x: t.width, y: t.height))
                dessin.fill(crete, with: .color(Color(red: v * 0.95, green: v, blue: v * 1.02)))
            }
        }
    }
}

#Preview { Essai() }
