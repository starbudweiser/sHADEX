import SwiftUI

/// Fil de l'agent (sHADEX)
/// Un fil lumineux suit ce que l'agent lit et modifie : il va d'un bloc à l'autre et laisse une couture là où il a changé quelque chose.
///
///     FilDeLAgent(parcours: ["titre", "etat"], depart: envois) {
///         Titre().blocDeLAgent("titre")
///         Etat().blocDeLAgent("etat") { EtatModifie() }
///     }
struct FilDeLAgent<Contenu: View>: View {
    /// identifiants des blocs dans l'ordre de passage ; changer `depart` relance le parcours entier
    var parcours: [String]
    var depart: Int
    var duree: Double = 2.4 // sx:duree
    var trainee: Double = 0.55 // sx:trainee
    var point: Double = 8 // sx:point
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141) // sx:couleur
    var fini: () -> Void = {}
    @ViewBuilder var contenu: () -> Contenu

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var largeur = 1.0
    @State private var blocs: [String: Bloc] = [:]
    @State private var route: Route?
    @State private var t = 0.0
    @State private var dernier: Bout?
    @State private var avant: Date?
    @State private var anime = false

    var body: some View {
        TimelineView(.animation(paused: !anime)) { instant in
            let vus = Array(blocs.values), route = route, t = t
            contenu()
                .environment(\.agent, Agent(blocs: $blocs, toucher: toucher))
                .overlay { Canvas { g, _ in dessiner(&g, vus, route, t) }.padding(-40).allowsHitTesting(false).accessibilityHidden(true) }
                .onChange(of: instant.date) { _, date in avancer(date) }
        }
        .coordinateSpace(.named("agent"))
        .onGeometryChange(for: Double.self) { $0.size.width } action: { largeur = $0 }
        .onChange(of: depart) {
            for id in blocs.keys { blocs[id]?.remettre() }
            (route, dernier) = (nil, nil)
            Task { envoyer(parcours, depuis: nil) }
        }
    }

    private var unite: Double { largeur / 460 }

    // MARK: dessin

    private func dessiner(_ g: inout GraphicsContext, _ blocs: [Bloc], _ route: Route?, _ t: Double) {
        g.translateBy(x: 40, y: 40)
        let sombre = theme == .dark, u = unite
        let ton = sombre ? couleur : couleur.mix(with: Color(red: 0.69, green: 0.29, blue: 0), by: 0.4, in: .device)
        let coeur = sombre ? couleur.mix(with: Color(red: 1, green: 0.965, blue: 0.863), by: 0.6, in: .device) : couleur.mix(with: Color(red: 0.639, green: 0.235, blue: 0), by: 0.26, in: .device)
        for b in blocs {
            if b.lu > 0 {
                g.stroke(Path(roundedRect: b.cadre.insetBy(dx: -2.5, dy: -2.5), cornerRadius: b.coin + 2.5), with: .color(ton.opacity(0.85 * b.lu)),
                         style: StrokeStyle(lineWidth: 1.5, lineCap: .round, dash: [1.2, max(3.6, 6 * u)]))
            }
            guard b.modifiable, b.cousu > 0.01 else { continue }
            // les points gardent leur pas : la longueur totale tombe juste sur un nombre entier de points
            let marge = b.marge(u), bord = marge + b.coin * 0.35, plein = b.cadre.width - 2 * bord, pas = point * 1.7
            let n = max(2, ((plein + pas - point) / pas).rounded()), ajuste = (plein - point) / (n - 1), y = b.cadre.maxY - marge
            let x0 = b.sens > 0 ? b.cadre.minX + bord : b.cadre.maxX - bord, x1 = x0 + b.sens * plein * b.cousu
            let fil = StrokeStyle(lineWidth: max(1.6, 2.6 * u), lineCap: .round, dash: [point, ajuste - point])
            func couture(_ y: Double) -> Path { Path { $0.move(to: CGPoint(x: x0, y: y)); $0.addLine(to: CGPoint(x: x1, y: y)) } }
            g.stroke(couture(y + 1), with: .color(sombre ? .black.opacity(0.3) : Color(red: 0.42, green: 0.227, blue: 0).opacity(0.18)), style: fil)
            g.stroke(couture(y), with: .color(sombre ? ton : ton.mix(with: Color(red: 0.478, green: 0.173, blue: 0), by: 0.26, in: .device)), style: fil)
        }
        guard let route else { return }
        // passé la fin du parcours, le fil se résorbe
        let d = route.distance(min(1, t)), L = trainee * largeur * 1.3, reste = doux((t - 1) / 0.2), q = max(0, d - L * min(1, d / L)), a = q + (d - q) * reste
        let force = 1 - borner((t - 1.1) / 0.1)
        guard d - a > 0.5, force > 0.01 else { return }
        for i in 0..<12 {
            let k = 1 - Double(i) / 12
            g.stroke(route.troncon(d - (d - a) * k, d), with: .color(ton.opacity(0.2 * force)), style: StrokeStyle(lineWidth: max(1.3, 2.4 * u), lineCap: .round, lineJoin: .round))
        }
        g.stroke(route.troncon(d - (d - a) * 0.16, d), with: .color(coeur.opacity(0.9 * force)), style: StrokeStyle(lineWidth: max(1.3, 1.8 * u), lineCap: .round, lineJoin: .round))
        let tete = route.point(d)
        for (r, o, c) in [(15, 0.16, ton), (8.5, 0.3, ton), (4.2, 1, coeur)] {
            let r = r * max(0.55, u)
            g.fill(Path(ellipseIn: CGRect(x: tete.x - r, y: tete.y - r, width: 2 * r, height: 2 * r)), with: .color(c.opacity(o * force)))
        }
    }

    // MARK: mouvement

    private func envoyer(_ suite: [String], depuis: Bout?) {
        let r = Route(suite.compactMap { id in blocs[id].map { (id, $0) } }, depuis: depuis, unite: unite)
        guard r.long > 0 else { return }
        t = 0
        route = r
        if calme { return finir() }
        if !anime { avant = nil; anime = true }
    }

    /// un parcours interrompu est mené à son terme sans animation
    private func finir() {
        guard let r = route else { return }
        for e in r.etapes { if e.mod { blocs[e.id]?.cousu = 1; blocs[e.id]?.sens = e.sens }; blocs[e.id]?.lu = 0 }
        dernier = r.fin
        route = nil
    }

    /// cliquer un bloc cousu le découd et rend l'ancien contenu ; cliquer un autre y envoie le fil
    private func toucher(_ id: String) {
        finir()
        guard let b = blocs[id], !b.defait else { return }
        if b.modifiable, b.cousu >= 1 {
            if calme { blocs[id]?.remettre() } else { blocs[id]?.defait = true; if !anime { avant = nil; anime = true } }
        } else {
            var de = dernier ?? Bout(x: -8 * unite, y: b.cadre.minY - 10 * unite, sens: 1)
            de.sens = b.cadre.midX < de.x ? -1 : 1
            envoyer([id], depuis: de)
        }
    }

    private func avancer(_ date: Date) {
        guard anime else { return }
        let dt = avant.map { min(0.034, date.timeIntervalSince($0)) } ?? 1 / 60
        avant = date
        var suite = blocs, vivant = false
        for (id, b) in suite where b.defait {
            suite[id]!.cousu = max(0, b.cousu - dt / 0.35)
            if suite[id]!.cousu > 0 { vivant = true } else { suite[id]!.defait = false }
        }
        if let r = route {
            let total = r.etapes.count == parcours.count ? duree : max(0.6, duree * r.long / (largeur * 4)), u = t + dt / total, d = r.distance(min(1, u))
            for e in r.etapes {
                guard var b = suite[e.id] else { continue }
                if e.mod { b.cousu = max(b.cousu, borner((d - e.de) / max(1e-6, e.a - e.de))); b.sens = e.sens }
                let vise: Double = !e.mod && d > e.de - 14 * unite && d < e.a + 10 * unite && u < 1.02 ? 1 : 0
                b.lu += (vise - b.lu) * (1 - exp(-dt / (vise > 0 ? 0.07 : 0.22)))
                if vise == 0, b.lu < 0.01 { b.lu = 0 }
                if b.lu > 0 { vivant = true }
                suite[e.id] = b
            }
            t = u
            if u < 1.22 { vivant = true } else if !vivant { dernier = r.fin; route = nil; fini() }
        }
        blocs = suite
        anime = vivant
    }
}

extension View {
    /// un bloc que l'agent ne fait que lire
    func blocDeLAgent(_ id: String, coin: CGFloat = 14) -> some View { modifier(BlocDeLAgent<EmptyView>(id: id, coin: coin, apres: nil)) }

    /// un bloc que l'agent modifie : `apres` remplace la vue derrière le fil
    func blocDeLAgent(_ id: String, coin: CGFloat = 14, @ViewBuilder apres: () -> some View) -> some View { modifier(BlocDeLAgent(id: id, coin: coin, apres: apres())) }
}

private func borner(_ x: Double) -> Double { min(1, max(0, x)) }
private func doux(_ x: Double) -> Double { let u = borner(x); return u * u * (3 - 2 * u) }

/// `cousu` : part de la couture faite ; `sens` : direction du fil ; `lu` : intensité du pointillé
private struct Bloc: Equatable {
    var cadre = CGRect.zero, coin = 0.0, modifiable = false, cousu = 0.0, sens = 1.0, lu = 0.0, defait = false
    func marge(_ u: Double) -> Double { max(3.5, 8 * u) }
    mutating func remettre() { (cousu, lu, sens, defait) = (0, 0, 1, false) }
}
private struct Bout { var x: Double, y: Double, sens: Double }

private struct Agent { var blocs: Binding<[String: Bloc]> = .constant([:]); var toucher: @MainActor (String) -> Void = { _ in } }
private extension EnvironmentValues { @Entry var agent = Agent() }

private struct BlocDeLAgent<Apres: View>: ViewModifier {
    var id: String, coin: CGFloat, apres: Apres?
    @Environment(\.agent) private var agent

    func body(content: Content) -> some View {
        let b = agent.blocs.wrappedValue[id] ?? Bloc(), q = -0.12 + 1.24 * b.cousu
        content
            .overlay {
                if let apres, b.cousu > 0 {
                    // le nouveau contenu apparaît derrière le fil, avec un bord fondu
                    let de = b.sens > 0 ? q - 0.1 : 1.1 - q, vers = b.sens > 0 ? q + 0.1 : 0.9 - q
                    apres.mask { if b.cousu >= 1 { Rectangle() } else { LinearGradient(colors: [.black, .clear], startPoint: UnitPoint(x: de, y: 0), endPoint: UnitPoint(x: vers, y: 0)) } }
                }
            }
            .contentShape(Rectangle())
            .onTapGesture { agent.toucher(id) }
            .accessibilityElement(children: .combine).accessibilityAddTraits(.isButton)
            .accessibilityAction { agent.toucher(id) }
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .named("agent")) } action: { cadre in
                agent.blocs.wrappedValue[id, default: Bloc()].cadre = cadre
                agent.blocs.wrappedValue[id]?.coin = coin
                agent.blocs.wrappedValue[id]?.modifiable = apres != nil
            }
    }
}

/// Le trajet : segments droits le long des blocs, raccordés par des courbes tangentes.
private struct Route {
    struct Etape { var id: String, mod: Bool, de: Double, a: Double, sens: Double }
    var points: [(CGPoint, Double)] = [], etapes: [Etape] = [], long = 0.0, temps: [Double] = [0, 1], fin = Bout(x: 0, y: 0, sens: 1)

    init(_ suite: [(String, Bloc)], depuis: Bout?, unite: Double) {
        var p = depuis
        for (id, b) in suite {
            let mod = b.modifiable && b.cousu == 0, c = b.cadre, dx = p.map { c.midX - $0.x } ?? 1
            let s: Double = p != nil && abs(dx) < c.width * 0.3 ? -p!.sens : dx < 0 ? -1 : 1
            // une modification longe le bas du bloc, une lecture le traverse à mi-hauteur
            let y = mod ? c.maxY - b.marge(unite) : c.midY, bord = mod ? b.marge(unite) + b.coin * 0.35 : c.width * 0.14
            let x0 = s > 0 ? c.minX + bord : c.maxX - bord, x1 = s > 0 ? c.maxX - bord : c.minX + bord
            if let p {
                let k = s != p.sens ? min(abs(y - p.y) * 0.46, 78 * unite) : hypot(x0 - p.x, y - p.y) * 0.45
                for i in 1...26 {
                    let u = Double(i) / 26, v = 1 - u, a = v * v * v, c = 3 * v * v * u, e = 3 * v * u * u, f = u * u * u
                    ajouter(a * p.x + c * (p.x + p.sens * k) + e * (x0 - s * k) + f * x0, (a + c) * p.y + (e + f) * y)
                }
            } else { ajouter(x0, y) }
            let de = long
            for i in 1...10 { ajouter(x0 + (x1 - x0) * Double(i) / 10, y) }
            etapes.append(Etape(id: id, mod: mod, de: de, a: long, sens: s))
            p = Bout(x: x1, y: y, sens: s)
        }
        fin = p ?? fin
        // le fil ralentit sur les blocs : table temps -> distance
        temps = [0]
        for i in 1...240 {
            let d = (Double(i) - 0.5) / 240 * long, m = 26 * unite
            let allure = etapes.map { e in 1 - (e.mod ? 0.62 : 0.5) * doux(min(borner((d - e.de + m) / (2 * m)), borner((e.a + m - d) / (2 * m)))) }.min() ?? 1
            temps.append(temps[i - 1] + 1 / allure)
        }
        let total = temps[240]
        temps = temps.map { $0 / total }
    }

    private mutating func ajouter(_ x: Double, _ y: Double) {
        let q = CGPoint(x: x, y: y)
        if let (p, _) = points.last { let d = hypot(x - p.x, y - p.y); if d < 0.01 { return }; long += d }
        points.append((q, long))
    }
    func distance(_ u: Double) -> Double {
        let b = min(240, max(1, temps.firstIndex { $0 > u } ?? 240)), a = b - 1
        return (Double(a) + (u - temps[a]) / max(1e-9, temps[b] - temps[a])) / 240 * long
    }
    func point(_ d: Double) -> CGPoint {
        let b = min(points.count - 1, max(1, points.firstIndex { $0.1 > d } ?? points.count - 1)), (p, l) = points[b - 1], (q, m) = points[b], k = borner((d - l) / max(1e-9, m - l))
        return CGPoint(x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k)
    }
    func troncon(_ a: Double, _ b: Double) -> Path {
        Path { p in if b - a > 0.05 { p.addLines([point(a)] + points.filter { $0.1 > a && $0.1 < b }.map(\.0) + [point(b)]) } }
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var depart = 0

    var body: some View {
        FilDeLAgent(parcours: ["titre", "etat", "texte", "image", "barres", "pied"], depart: depart) {
            VStack(spacing: 16) {
                HStack(spacing: 16) {
                    bloc { Capsule().fill(.primary.opacity(0.7)).frame(width: 118, height: 12).frame(maxWidth: .infinity, alignment: .leading) }.blocDeLAgent("titre")
                    bloc { etat(false) }.frame(width: 118).blocDeLAgent("etat") { bloc(true) { etat(true) } }
                }
                .frame(height: 56)
                HStack(spacing: 16) {
                    bloc { Image(systemName: "photo").font(.system(size: 34)).opacity(0.6) }.frame(width: 132)
                        .blocDeLAgent("image") { EssaiDecor().clipShape(RoundedRectangle(cornerRadius: 14)) }
                    bloc { VStack(alignment: .leading, spacing: 11) { ForEach([198.0, 216, 140], id: \.self) { Capsule().opacity(0.45).frame(width: $0, height: 8) } }.frame(maxWidth: .infinity, alignment: .leading) }
                        .blocDeLAgent("texte")
                }
                HStack(spacing: 16) {
                    bloc { barres([0.34, 0.52, 0.28, 0.44, 0.38, 0.56, 0.3]).opacity(0.5) }.blocDeLAgent("barres") { bloc(true) { barres([0.46, 0.58, 0.52, 0.74, 0.68, 0.92, 1]) } }
                    bloc { Capsule().opacity(0.45).frame(width: 41, height: 8).frame(maxWidth: .infinity, alignment: .leading) }.frame(width: 118).blocDeLAgent("pied")
                }
                .frame(height: 68)
            }
            .padding(22)
        }
        .frame(width: 460, height: 304)
        .background(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: RoundedRectangle(cornerRadius: 28))
        .overlay { RoundedRectangle(cornerRadius: 28).strokeBorder(.primary.opacity(0.1)).allowsHitTesting(false) }
        .task { depart += 1 }
    }

    private var ambre: Color { theme == .dark ? Color(red: 0.984, green: 0.749, blue: 0.141) : Color(red: 0.867, green: 0.565, blue: 0.086) }

    private func etat(_ apres: Bool) -> some View {
        HStack(spacing: 11) { Circle().opacity(apres ? 1 : 0.6).frame(width: 17, height: 17); Capsule().fill(Color.primary.opacity(apres ? 0.65 : 0.3)).frame(width: 34, height: 8) }
            .frame(maxWidth: .infinity, alignment: .leading).padding(.bottom, 8)
    }
    private func barres(_ h: [Double]) -> some View {
        HStack(alignment: .bottom, spacing: 17) { ForEach(h, id: \.self) { RoundedRectangle(cornerRadius: 4).frame(width: 14, height: 40 * $0) } }.frame(height: 40, alignment: .bottom).padding(.bottom, 8)
    }
    private func bloc(_ apres: Bool = false, @ViewBuilder _ contenu: () -> some View) -> some View {
        let fond = theme == .dark ? Color(red: 0.173, green: 0.173, blue: 0.192) : Color(red: 0.882, green: 0.839, blue: 0.741)
        return contenu().foregroundStyle(apres ? AnyShapeStyle(ambre) : AnyShapeStyle(.secondary))
            .padding(.horizontal, 22).frame(maxWidth: .infinity, maxHeight: .infinity)
            .background(apres ? fond.mix(with: Color(red: 0.93, green: 0.57, blue: 0.13), by: 0.14, in: .device) : fond, in: RoundedRectangle(cornerRadius: 14))
    }
}

/// décor dessiné : une colline au couchant
private struct EssaiDecor: View {
    var body: some View {
        Color.clear.overlay { ZStack {
            LinearGradient(colors: [Color(red: 0.42, green: 0.34, blue: 0.36), Color(red: 0.91, green: 0.66, blue: 0.4)], startPoint: .top, endPoint: .bottom)
            Circle().fill(Color(red: 1, green: 0.87, blue: 0.62)).frame(width: 24).offset(x: 24, y: -4)
            Ellipse().fill(Color(red: 0.45, green: 0.29, blue: 0.24)).frame(width: 180, height: 90).offset(x: -42, y: 48)
            Ellipse().fill(Color(red: 0.27, green: 0.18, blue: 0.17)).frame(width: 190, height: 80).offset(x: 46, y: 62)
        } }
        .clipped()
    }
}

#Preview { Essai() }
