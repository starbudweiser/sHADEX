import SwiftUI

/// Mots qui coulent (sHADEX)
/// Quand la largeur change, chaque mot glisse vers sa nouvelle ligne ; cliquer un mot en fait le repère, relié par un fil à son ancienne place.
struct MotsQuiCoulent: View {
    var texte: String
    var repere: Int? // rang du mot repère au départ
    var marge: CGFloat = 30 // distance du texte au bord droit du panneau qui le contient
    var garderTrace = false // la case de départ reste affichée après le geste
    var duree: Double = 0.32 // sx:duree/1000
    var teinte: Double = 0.35 // sx:teinte
    var trace = true // sx:trace

    @State private var ruban = RubanMots()
    @State private var choisi: Int?
    @State private var anime = false
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let mots = texte.split(whereSeparator: \.isWhitespace).map(String.init), r = choisi ?? repere, sombre = theme == .dark
        mots.indices.reduce(Text(verbatim: "")) { suite, i in
            // le fond teinté du repère demande un peu de place : ses voisins s'écartent
            let blanc = Text(verbatim: i == 0 ? "" : " ").kerning(i == r || i - 1 == r ? 4.5 : 0)
            return suite + blanc + Text(verbatim: mots[i]).customAttribute(RangMot(rang: i))
        }
        .textRenderer(TexteMuet()) // le vrai paragraphe donne la mise en page, le ruban le dessine
        .frame(maxWidth: .infinity, alignment: .leading)
        .contentShape(Rectangle())
        .onTapGesture { p in if let m = ruban.mot(en: p) { ruban.origine = nil; choisi = m } }
        .overlayPreferenceValue(Text.LayoutKey.self) { textes in
            GeometryReader { g in
                TimelineView(.animation(paused: !anime)) { temps in
                    Canvas { ctx, _ in
                        guard let t = textes.first else { return }
                        ctx.translateBy(x: g[t.origin].x + debord.leading, y: g[t.origin].y + debord.top)
                        let encore = ruban.dessiner(t.layout, RenduRuban(
                            date: temps.date, repere: r, largeur: g.size.width, duree: duree, teinte: teinte * (sombre ? 1 : 1.5), marge: marge, trace: trace, garder: garderTrace, calme: calme,
                            fil: sombre ? Color(red: 0.984, green: 0.749, blue: 0.141) : Color(red: 0.851, green: 0.467, blue: 0.024)), &ctx)
                        if encore != anime { Task { anime = encore } }
                    }
                }
                .padding(EdgeInsets(top: -debord.top, leading: -debord.leading, bottom: -debord.bottom, trailing: -debord.trailing))
            }
            .allowsHitTesting(false)
        }
    }

    private let debord = EdgeInsets(top: 30, leading: 20, bottom: 30, trailing: 400) // la trace vit hors du texte
}

private struct RangMot: TextAttribute { var rang: Int }
private struct TexteMuet: TextRenderer { func draw(layout: Text.Layout, in ctx: inout GraphicsContext) {} }
private struct RenduRuban {
    var date: Date, repere: Int?, largeur: CGFloat, duree: Double, teinte: Double, marge: CGFloat, trace: Bool, garder: Bool, calme: Bool, fil: Color
}

/// Les lignes coulent comme un ruban : les mots glissent le long de leur ligne ; celui qui déborde s'efface au bout,
/// puis revient sur la suivante une fois sa place dégagée. Aucun mot n'en recouvre un autre, à aucun instant.
@MainActor private final class RubanMots {
    enum Etat { case la, sort, cache }
    struct Mot { var l = CGRect.zero, x: CGFloat = 0, y: CGFloat = 0, v: CGFloat = 0, o: CGFloat = 1, sens: CGFloat = 1, etat = Etat.la }
    var mots: [Mot] = []
    var origine: CGRect?
    private(set) var voile: CGFloat = 0
    private(set) var trajet: (de: CGRect, k: CGFloat, o: CGFloat)?
    private var largeur: CGFloat = 0, espace: CGFloat = 5, em: CGFloat = 16, avant: Date?, bouge = Date.distantPast, repos: CGFloat = 0

    func mot(en p: CGPoint) -> Int? { mots.firstIndex { $0.l.insetBy(dx: -3, dy: -3).contains(p) } }

    /// reçoit la mise en page courante, avance d'un pas ; vrai tant que quelque chose bouge
    private func avancer(_ places: [CGRect], _ r: RenduRuban) -> Bool {
        let (date, repere, duree, l) = (r.date, r.repere, r.duree, r.largeur)
        let dt = CGFloat(min(0.034, max(0, avant.map { date.timeIntervalSince($0) } ?? 0)))
        avant = date
        em = (places.first?.height ?? 19) / 1.19
        espace = zip(places, places.dropFirst()).filter { $0.minY == $1.minY }.map { $1.minX - $0.maxX }.min() ?? espace
        guard places.count == mots.count, !r.calme else {
            mots = places.map { Mot(l: $0, x: $0.minX, y: $0.minY) }
            largeur = l; voile = 0; trajet = nil
            return false
        }
        if abs(l - largeur) > 0.01 { largeur = l; bouge = date }
        for i in mots.indices {
            mots[i].l = places[i]
            if abs(places[i].minY - mots[i].y) > 2 {
                if mots[i].etat == .la {
                    mots[i].etat = .sort
                    if i == repere {
                        let de = CGRect(x: mots[i].x, y: mots[i].y, width: places[i].width, height: places[i].height)
                        if origine == nil || voile <= 0 { origine = de }
                        voile = 2.2
                        trajet = r.trace ? (de, 0, 1) : nil
                    }
                }
                mots[i].sens = places[i].minY > mots[i].y ? 1 : -1 // vers le bas il sort par la droite, vers le haut par la gauche
            } else if mots[i].etat == .sort { mots[i].etat = .la }
        }
        let w = 4.6 / duree, f = exp(-w * dt)
        for i in mots.indices {
            switch mots[i].etat {
            case .sort:
                mots[i].o -= dt / (duree * 0.28)
                mots[i].x += mots[i].sens * 55 * dt
                if mots[i].o <= 0.04 { mots[i].o = 0; mots[i].etat = .cache }
            case .la:
                let e = mots[i].x - mots[i].l.minX, u = mots[i].v + w * e
                mots[i].x = mots[i].l.minX + (e + u * dt) * f
                mots[i].v = (mots[i].v - w * u * dt) * f
                if abs(mots[i].x - mots[i].l.minX) < 0.1, abs(mots[i].v) < 6 { mots[i].x = mots[i].l.minX; mots[i].v = 0 }
                mots[i].o = min(1, mots[i].o + dt / (duree * 0.5))
            case .cache: break
            }
        }
        let ecart = { (a: Int, b: Int) in self.espace - 0.1 + (a == repere || b == repere ? self.em * 0.2 : 0) }
        var lignes = Dictionary(grouping: mots.indices.filter { mots[$0].etat != .cache }) { Int(mots[$0].y.rounded()) }
        for ligne in lignes.values { degager(ligne, ecart) }
        // un mot caché revient dès que ses voisins lui laissent la place, au plus près de la sienne
        repos = mots.contains { $0.etat == .sort || ($0.etat == .la && $0.x != $0.l.minX) } ? 0 : repos + dt
        for i in mots.indices where mots[i].etat == .cache {
            if i == repere, let t = trajet, t.k < 0.9 { continue }
            let m = mots[i], y = Int(m.l.minY.rounded())
            var ligne = lignes[y] ?? []
            let n = ligne.firstIndex { $0 > i } ?? ligne.count
            let gauche = n > 0 ? mots[ligne[n - 1]].x + mots[ligne[n - 1]].l.width + ecart(ligne[n - 1], i) : -em * 0.45
            let droite = n < ligne.count ? mots[ligne[n]].x - m.l.width - ecart(i, ligne[n]) : largeur - m.l.width + em * 0.45
            if gauche > droite, repos < 0.25 { continue }
            mots[i].x = gauche > droite ? m.l.minX : min(droite, max(gauche, m.l.minX - m.sens * em * 0.45))
            mots[i].y = m.l.minY; mots[i].v = 0; mots[i].o = 0.05; mots[i].etat = .la
            ligne.insert(i, at: n)
            lignes[y] = ligne
        }
        if var t = trajet {
            t.k += dt / (duree * 0.9)
            if let repere, mots[repere].etat == .la { t.o -= dt / 0.2 }
            trajet = t.o > 0 ? t : nil
        }
        if voile > 0, !r.garder, date.timeIntervalSince(bouge) > 0.25 { voile = max(0, voile - dt / 0.7) }
        return trajet != nil || (voile > 0 && !r.garder) || mots.contains { $0.etat != .la || $0.x != $0.l.minX || $0.o < 1 }
    }

    /// dessine les mots à leur place du moment et la trace du repère ; vrai tant que quelque chose bouge
    func dessiner(_ layout: Text.Layout, _ r: RenduRuban, _ ctx: inout GraphicsContext) -> Bool {
        var bouts: [(Int, Text.Layout.Run)] = []
        for ligne in layout { for b in ligne { if let m = b[RangMot.self] { bouts.append((m.rang, b)) } } }
        let encore = avancer(bouts.map(\.1.typographicBounds.rect), r)
        for (i, bout) in bouts where i < mots.count && mots[i].o > 0 {
            let m = mots[i]
            var c = ctx
            c.opacity = m.o
            c.translateBy(x: m.x - m.l.minX, y: m.y - m.l.minY)
            if i == r.repere { c.fill(Path(roundedRect: m.l.insetBy(dx: -4, dy: 0), cornerRadius: 5), with: .color(Color(red: 0.984, green: 0.749, blue: 0.141).opacity(r.teinte))) }
            c.draw(bout)
        }
        guard r.trace, let repere = r.repere, repere < mots.count else { return encore }
        let but = mots[repere].l, bord = r.largeur + r.marge
        // le trajet : un fil fin dans l'interligne et la marge, effacé dès que le mot est arrivé
        if let t = trajet {
            let demi = ((layout.count > 1 ? layout[1].typographicBounds.rect.minY - layout[0].typographicBounds.rect.minY : but.height * 1.4) / 2) * (but.midY >= t.de.midY ? 1 : -1)
            let (ya, yb, x) = (t.de.midY + demi, but.midY - demi, max(t.de.midX, r.largeur + min(11, r.marge * 0.4)))
            let points = abs(ya - yb) < 2 ? [CGPoint(x: t.de.midX, y: ya), CGPoint(x: but.midX, y: yb)] : [CGPoint(x: t.de.midX, y: ya), CGPoint(x: x, y: ya), CGPoint(x: x, y: yb), CGPoint(x: but.midX, y: yb)]
            let k = min(1, max(0, t.k))
            ctx.stroke(coudes(points).trimmedPath(from: 0, to: k * k * (3 - 2 * k)), with: .color(r.fil.opacity(0.42 * t.o)), style: StrokeStyle(lineWidth: 1, lineCap: .round))
        }
        // la case de départ ne se montre que là où il n'y a plus de texte ni de bord à recouvrir
        guard voile > 0, let o = origine, abs(but.minY - o.minY) > 2 else { return encore }
        let place = o.insetBy(dx: -5, dy: 1), voile = min(1, voile)
        guard place.minX >= bord + 5 || place.maxX <= bord - 14, !mots.contains(where: { $0.l.intersects(place) }) else { return encore }
        ctx.stroke(Path(roundedRect: place, cornerRadius: 4), with: .color(r.fil.opacity(0.7 * voile)), style: StrokeStyle(lineWidth: 1, dash: [3, 3]))
        // court raccord, hors du panneau : il descend à la hauteur de la ligne où le mot est parti
        let bas: CGFloat = but.midY > o.minY ? 1 : -1, de = bas > 0 ? o.maxY + 3 : o.minY - 3, bout = max(bord + 9, o.midX - 16)
        guard bout <= o.midX - 6, (but.midY - de) * bas >= 6 else { return encore }
        ctx.stroke(coudes([CGPoint(x: o.midX, y: de), CGPoint(x: o.midX, y: but.midY), CGPoint(x: bout, y: but.midY)]), with: .color(r.fil.opacity(0.55 * voile)), lineWidth: 1)
        return encore
    }

    private func coudes(_ p: [CGPoint]) -> Path {
        Path { t in
            t.move(to: p[0])
            for (a, (b, c)) in zip(p, zip(p.dropFirst(), p.dropFirst(2))) {
                t.addArc(tangent1End: b, tangent2End: c, radius: min(7, hypot(b.x - a.x, b.y - a.y) / 2, hypot(c.x - b.x, c.y - b.y) / 2))
            }
            t.addLine(to: p[p.count - 1])
        }
    }

    /// aucun mot n'en touche un autre : ceux qui glissent attendent que la voie soit libre
    private func degager(_ ligne: [Int], _ ecart: (Int, Int) -> CGFloat) {
        for (m, s) in zip(ligne, ligne.dropFirst()).reversed() where mots[m].etat == .la {
            let max = mots[s].x - ecart(m, s) - mots[m].l.width
            if mots[m].x > max { mots[m].x = max; mots[m].v = Swift.min(0, mots[m].v) }
        }
        for (k, m) in ligne.enumerated() where mots[m].etat == .la {
            let min = k > 0 ? mots[ligne[k - 1]].x + mots[ligne[k - 1]].l.width + ecart(ligne[k - 1], m) : -em * 0.45
            if mots[m].x < min { mots[m].x = min; mots[m].v = Swift.max(0, mots[m].v) }
        }
        // place impossible (deux changements coup sur coup) : le mot qui sortait disparaît tout de suite
        for (p, m) in zip(ligne, ligne.dropFirst()) where mots[p].x + mots[p].l.width > mots[m].x + 0.5 {
            if let s = [p, m].first(where: { mots[$0].etat == .sort }) { mots[s].o = 0; mots[s].etat = .cache }
        }
    }
}

// MARK: - Essai

struct Essai: View {
    private let texte = "Le train longe la côte pendant une heure, puis s'enfonce dans les collines. À chaque virage, la mer réapparaît un instant entre les pins. Les voyageurs lèvent les yeux de leur livre et retrouvent leur ligne sans la chercher."
    @State private var largeur: CGFloat = 474
    @State private var garder = true
    @State private var saisie: CGFloat? // largeur au début du glisser
    @State private var depart: Date?
    @FocusState private var poignee: Bool
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        TimelineView(.animation(paused: depart == nil)) { temps in
            panneau(depart.map { scenario(temps.date.timeIntervalSince($0)) } ?? largeur)
        }
        .frame(width: 474, alignment: .leading)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay(alignment: .bottomTrailing) {
            Button("Rejouer", systemImage: "arrow.counterclockwise", action: jouer)
                .labelStyle(.iconOnly).buttonStyle(.plain).foregroundStyle(.secondary).padding(18)
        }
        .onAppear(perform: jouer)
        .task(id: depart) {
            guard depart != nil else { return }
            try? await Task.sleep(for: .seconds(2.5))
            if !Task.isCancelled { largeur = scenario(3); depart = nil }
        }
    }

    private func panneau(_ largeur: CGFloat) -> some View {
        let sombre = theme == .dark, forme = RoundedRectangle(cornerRadius: 16)
        return MotsQuiCoulent(texte: texte, repere: 25, marge: 31, garderTrace: garder)
            .font(.system(size: 17)).lineSpacing(7.3)
            .foregroundStyle(sombre ? Color(red: 0.894, green: 0.863, blue: 0.796) : Color(red: 0.169, green: 0.149, blue: 0.098))
            .padding(EdgeInsets(top: 25, leading: 29, bottom: 0, trailing: 31))
            .frame(width: largeur, height: 282, alignment: .topLeading)
            .background(sombre ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: forme)
            .overlay { forme.strokeBorder(.primary.opacity(0.1)).allowsHitTesting(false) }
            .overlay(alignment: .trailing) {
                Capsule().fill(poignee || saisie != nil ? Color(red: 0.984, green: 0.749, blue: 0.141) : .secondary)
                    .frame(width: 5, height: 50)
                    .frame(width: 24, height: 282).contentShape(Rectangle())
                    .offset(x: 12)
                    .gesture(DragGesture(minimumDistance: 0, coordinateSpace: .global)
                        .onChanged { g in
                            let d = saisie ?? largeur
                            saisie = d; poignee = true
                            tirer(d + g.translation.width)
                        }
                        .onEnded { _ in saisie = nil })
                    .focusable().focused($poignee).focusEffectDisabled()
                    .onKeyPress(keys: [.leftArrow, .rightArrow]) { t in tirer(largeur + (t.key == .leftArrow ? -18 : 18)); return .handled }
                    .accessibilityLabel("Largeur du panneau")
                    .accessibilityAdjustableAction { tirer(largeur + ($0 == .increment ? 18 : -18)) }
            }
    }

    private func tirer(_ l: CGFloat) {
        depart = nil; garder = false
        largeur = min(474, max(292, l))
    }

    private func jouer() {
        garder = true
        if calme { largeur = scenario(3) } else { depart = .now }
    }

    /// un seul geste : de la pleine largeur à la largeur de repos
    private func scenario(_ t: Double) -> CGFloat {
        let x = min(1, max(0, (t - 0.4) / 2.1))
        return 474 - 162 * x * x * (3 - 2 * x)
    }
}

#Preview { Essai() }
