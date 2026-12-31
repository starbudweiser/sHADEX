import SwiftUI

/// Texte concentré (sHADEX)
/// `concentration` va de 0 (tout le texte) à 1 (l'essentiel) : les passages secondaires s'effacent, les autres se rapprochent.
// Le texte se compose dans la place que lui donne son parent (`.frame`) ; `duree` ne concerne que le rejeu de l'essai.
struct TexteConcentre: View {
    /// niveau : 3 toujours là, 2 utile, 1 détail. Un passage qui commence par une ponctuation se colle au mot précédent.
    struct Passage { var texte: String; var niveau: Int }

    var passages: [Passage]
    var concentration: Double
    var interligne: CGFloat = 1.26
    var grossir: Double = 1.45 // sx:grossir

    @State private var mesure = MesureConcentre()
    @State private var zone = CGSize.zero
    @State private var places: [Int: PlaceConcentre] = [:]
    @State private var passes: [Int: Int] = [:] // un mot qui change de place en fondu change d'identité
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let mots = decoupe
        ZStack(alignment: .topLeading) {
            Color.clear
            ForEach(mots.filter { places[$0.id] != nil }, id: \.id) { m in
                let p = places[m.id]!
                Text(m.texte).fixedSize()
                    .textRenderer(MotGrossi(echelle: p.k))
                    .opacity(pale(m.niveau))
                    .offset(x: p.x, y: p.y)
                    .transition(.asymmetric(
                        insertion: .opacity.animation(.easeOut(duration: 0.22).delay(0.36)),
                        removal: .opacity.animation(.linear(duration: 0.12))))
                    .id("\(m.id).\(passes[m.id] ?? 0)")
            }
        }
        .background(alignment: .topLeading) { regle(mots) }
        .onGeometryChange(for: CGSize.self, of: \.size) { zone = $0; disposer(net: true) }
        .onChange(of: mesure) { disposer(net: true) }
        .onChange(of: grossir) { disposer(net: true) }
        .onChange(of: etape(concentration)) { disposer(net: calme) }
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(mots.filter { concentration < seuil($0.niveau) }.reduce("") { $0 + ($1.colle || $0.isEmpty ? "" : " ") + $1.texte })
    }

    /// position du curseur où chaque niveau disparaît
    private func seuil(_ niveau: Int) -> Double { niveau <= 1 ? 0.36 : niveau == 2 ? 0.72 : 2 }
    private func etape(_ c: Double) -> Int { c < 0.36 ? 0 : c < 0.72 ? 1 : 2 }

    /// le prochain passage à partir pâlit avant de s'effacer
    private func pale(_ niveau: Int) -> Double {
        guard niveau < 3 else { return 1 }
        let a = min(1, max(0, 1 - (seuil(niveau) - concentration) / 0.3))
        return 1 - 0.68 * a * a * (3 - 2 * a)
    }

    private var decoupe: [MotConcentre] {
        var mots: [MotConcentre] = []
        for p in passages {
            for mot in p.texte.split(whereSeparator: \.isWhitespace) {
                let signe = mot.prefix { ",.;:!?…".contains($0) }
                for bout in [signe, mot.dropFirst(signe.count)] where !bout.isEmpty {
                    mots.append(MotConcentre(id: mots.count, texte: String(bout), niveau: p.niveau, colle: bout == signe && !signe.isEmpty))
                }
            }
        }
        return mots
    }

    /// tous les mots, un par ligne et invisibles, pour connaître leur largeur dans la police reçue
    private func regle(_ mots: [MotConcentre]) -> some View {
        Text(verbatim: (mots.map(\.texte) + ["a a", "aa"]).joined(separator: "\n"))
            .fixedSize().hidden().frame(width: 0, height: 0, alignment: .topLeading)
            .overlayPreferenceValue(Text.LayoutKey.self) { v in
                let l = v.first?.layout.map(\.typographicBounds.rect) ?? []
                Color.clear.onChange(of: l, initial: true) {
                    guard l.count > 2 else { return }
                    mesure = MesureConcentre(largeurs: l.dropLast(2).map(\.width), blanc: l[l.count - 2].width - l[l.count - 1].width, hauteur: l[0].height)
                }
            }
    }

    /// place des mots présents au grossissement k, et hauteur du bloc
    private func composer(_ mots: [MotConcentre], _ k: CGFloat) -> (places: [Int: PlaceConcentre], hauteur: CGFloat) {
        let h = mesure.hauteur * interligne * k
        var x: CGFloat = 0, y: CGFloat = 0, groupe: [Int] = [], sortie: [Int: PlaceConcentre] = [:]
        for m in mots where concentration < seuil(m.niveau) {
            let l = mesure.largeurs[m.id] * k
            if !groupe.isEmpty, !m.colle {
                x += mesure.blanc * k; groupe = []
                if x + l > zone.width { x = 0; y += h }
            } else if let tete = groupe.first, x + l > zone.width, sortie[tete]!.x > 0 {
                x = 0; y += h // la ponctuation emmène son mot à la ligne
                for g in groupe { sortie[g] = PlaceConcentre(x: x, y: y, k: k); x += mesure.largeurs[g] * k }
            }
            sortie[m.id] = PlaceConcentre(x: x, y: y, k: k)
            groupe.append(m.id)
            x += l
        }
        return (sortie, y + h)
    }

    /// nouvelle mise en page : le texte grossit à mesure qu'il se vide, sans dépasser sa zone
    private func disposer(net: Bool) {
        let mots = decoupe
        guard zone.width > 0, mesure.largeurs.count == mots.count else { return }
        let poids = { (garde: (MotConcentre) -> Bool) in mots.filter(garde).reduce(0.0) { $0 + mesure.largeurs[$1.id] } }
        let enleve = poids { concentration >= seuil($0.niveau) } / max(1, poids { $0.niveau < 3 })
        var k = 1 + (grossir - 1) * pow(enleve, 1.5), c = composer(mots, k)
        while c.hauteur > zone.height + 1, k > 1 { k = max(1, k - 0.03); c = composer(mots, k) }
        let marge = max(0, (zone.height - c.hauteur) / 2)
        let neuves = c.places.mapValues { PlaceConcentre(x: $0.x, y: $0.y + marge, k: $0.k) }
        guard !net else { places = neuves; return }

        // les mots qui restent voisins, sur la même ligne avant et après, bougent d'un bloc
        var blocs: [[Int]] = [], ouvert = false
        for m in mots {
            guard let v = neuves[m.id], let a = places[m.id] else { ouvert = false; continue }
            if ouvert, let d = blocs.last?.last, abs(places[d]!.y - a.y) < 2, abs(neuves[d]!.y - v.y) < 2 { blocs[blocs.count - 1].append(m.id) } else { blocs.append([m.id]) }
            ouvert = true
        }
        // un bloc qui en croiserait un autre en chemin change de place en fondu ; les autres glissent
        func boite(_ b: [Int], _ t: CGFloat) -> CGRect {
            let (d, f) = (places[b[0]]!.vers(neuves[b[0]]!, t), places[b.last!]!.vers(neuves[b.last!]!, t))
            return CGRect(x: d.x, y: d.y, width: f.x + mesure.largeurs[b.last!] * f.k - d.x, height: mesure.hauteur * interligne * d.k)
        }
        func croise(_ a: [Int], _ b: [Int]) -> Bool {
            [0.12, 0.25, 0.4, 0.55, 0.7, 0.85].contains { t in
                let (A, B) = (boite(a, t), boite(b, t))
                return A.minX < B.maxX - 1 && B.minX < A.maxX - 1 && abs(A.minY - B.minY) < A.height * 0.6
            }
        }
        var libres: [[Int]] = []
        for b in blocs.sorted(by: { abs(neuves[$0[0]]!.x - places[$0[0]]!.x) < abs(neuves[$1[0]]!.x - places[$1[0]]!.x) }) {
            if libres.contains(where: { croise(b, $0) }) { for i in b { passes[i, default: 0] += 1 } } else { libres.append(b) }
        }
        // les partants s'effacent, les autres glissent, puis ceux qui changent de place reviennent
        withAnimation(.spring(response: 0.45, dampingFraction: 1).delay(0.1)) { places = neuves }
    }
}

private struct MotConcentre { var id: Int; var texte: String; var niveau: Int; var colle: Bool }
private struct MesureConcentre: Equatable { var largeurs: [CGFloat] = []; var blanc: CGFloat = 5; var hauteur: CGFloat = 0 }
private struct PlaceConcentre: Equatable {
    var x: CGFloat, y: CGFloat, k: CGFloat
    func vers(_ b: Self, _ t: CGFloat) -> Self { Self(x: x + (b.x - x) * t, y: y + (b.y - y) * t, k: k + (b.k - k) * t) }
}

/// agrandit le mot au dessin : les lettres restent nettes à toutes les tailles
private struct MotGrossi: TextRenderer {
    var echelle: CGFloat
    var animatableData: CGFloat { get { echelle } set { echelle = newValue } }
    func sizeThatFits(proposal: ProposedViewSize, text: TextProxy) -> CGSize {
        let s = text.sizeThatFits(proposal)
        return CGSize(width: s.width * echelle, height: s.height * echelle)
    }
    func draw(layout: Text.Layout, in ctx: inout GraphicsContext) {
        ctx.scaleBy(x: echelle, y: echelle)
        for ligne in layout { ctx.draw(ligne) }
    }
}

// MARK: - Essai

struct Essai: View {
    private let passages: [TexteConcentre.Passage] = [
        .init(texte: "L'équipe", niveau: 3), .init(texte: "chargée des inscriptions", niveau: 2),
        .init(texte: ", après trois semaines d'essais auprès de deux cents personnes,", niveau: 1),
        .init(texte: "a choisi la version courte", niveau: 3), .init(texte: "du formulaire, qui se remplit en une minute", niveau: 2),
        .init(texte: "au lieu de quatre", niveau: 1), .init(texte: ",", niveau: 2), .init(texte: "et la mettra en ligne jeudi", niveau: 3),
        .init(texte: "matin", niveau: 2), .init(texte: "pour tous les clients européens", niveau: 1), .init(texte: ".", niveau: 3),
    ]
    var duree: Double = 1.5 // sx:duree
    @State private var concentration = 0.26
    @State private var depart: Date?
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let sombre = theme == .dark
        TimelineView(.animation(paused: depart == nil)) { temps in
            let c = depart.map { scenario(temps.date.timeIntervalSince($0) / duree) } ?? concentration
            VStack(spacing: 16) {
                TexteConcentre(passages: passages, concentration: c)
                    .font(.system(size: 17.5)).frame(height: 180)
                HStack(spacing: 12) {
                    Image(systemName: "text.alignleft")
                    Slider(value: Binding(get: { c }, set: { depart = nil; concentration = $0 })) { Text("Concentration") }
                        .labelsHidden().tint(sombre ? Color(red: 0.984, green: 0.749, blue: 0.141) : Color(red: 0.851, green: 0.467, blue: 0.024))
                    Image(systemName: "minus")
                }
                .foregroundStyle(.secondary)
            }
        }
        .padding(.horizontal, 30).padding(.top, 26).padding(.bottom, 18)
        .foregroundStyle(sombre ? Color(red: 0.95, green: 0.92, blue: 0.85) : Color(red: 0.11, green: 0.09, blue: 0.05))
        .background(sombre ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 16))
        .overlay { RoundedRectangle(cornerRadius: 16).strokeBorder(.primary.opacity(0.1)) }
        .frame(width: 458)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay(alignment: .bottomTrailing) {
            Button("Rejouer", systemImage: "arrow.counterclockwise") { if calme { concentration = 1 } else { depart = .now } }
                .labelStyle(.iconOnly).buttonStyle(.plain).foregroundStyle(.secondary).padding(18)
        }
        .task(id: depart) {
            guard depart != nil else { return }
            try? await Task.sleep(for: .seconds(duree * 2.1))
            if !Task.isCancelled { concentration = 0.26; depart = nil }
        }
    }

    /// deux paliers, le temps de lire, puis retour
    private func scenario(_ x: Double) -> Double {
        let lisser = { (a: Double) in let b = min(1, max(0, a)); return b * b * (3 - 2 * b) }
        if x < 0.62 { return 0.54 * lisser(x / 0.36) }
        return x < 1.6 ? 0.54 + 0.46 * lisser((x - 0.62) / 0.38) : 1 - 0.74 * lisser((x - 1.6) / 0.5)
    }
}

#Preview { Essai() }
