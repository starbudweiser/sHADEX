import SwiftUI

/// Encre qui sèche (sHADEX)
/// Le texte qui vient d'être écrit reste chaud et dense, puis sèche en quelques secondes : modifier `texte` suffit.
struct EncreQuiSeche: View {
    @Binding var texte: String
    var modifiable = false // accepte la saisie au clavier
    var figes = 0 // derniers mots montrés humides tant que rien ne s'écrit
    var encre: Color = .primary // couleur du texte sec
    var fraiche: Color? // teinte de l'encre fraîche ; par défaut, un ambre selon le thème
    var sechage: Double = 2.6 // sx:sechage
    var force: Double = 1 // sx:force
    var densite: Double = 0.6 // sx:densite

    @State private var mots: [MotEncre] = []
    @State private var actif = false
    @State private var gel: Date?
    @State private var selection: TextSelection?
    @FocusState private var saisie: Bool
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        TimelineView(.animation(paused: !actif)) { temps in
            mots.indices.reduce(Text(verbatim: "\u{200B}")) { suite, i in
                suite + Text(verbatim: mots[i].texte).customAttribute(PoseEncre(rang: i, pose: mots[i].pose))
            }
            .foregroundStyle(.white) // teinté au dessin
            .textRenderer(RenduEncre(date: gel ?? temps.date, sechage: sechage, force: force, densite: densite, encre: encre, fraiche: teinte, curseur: saisie, calme: calme))
        }
        .accessibilityHidden(modifiable)
        .overlay { if modifiable { champ } }
        .onAppear(perform: ouvrir)
        .onChange(of: texte) { ecrire() }
        .task(id: mots.map(\.pose).max()) { await secher() }
    }

    private var teinte: Color { fraiche ?? (theme == .dark ? Color(red: 0.984, green: 0.749, blue: 0.141) : Color(red: 0.671, green: 0.388, blue: 0.026)) }

    /// champ transparent : il laisse au système les accents, la dictée et le clavier
    private var champ: some View {
        TextField("", text: $texte, selection: $selection, axis: .vertical)
            .textFieldStyle(.plain).foregroundStyle(.clear).tint(.clear)
            .focused($saisie)
            .allowsHitTesting(false)
            .frame(maxHeight: .infinity, alignment: .top).clipped()
            .contentShape(Rectangle())
            .onTapGesture { saisie = true }
            .onChange(of: saisie) { if saisie { selection = TextSelection(insertionPoint: texte.endIndex) } }
    }

    private func ouvrir() {
        let decoupe = MotEncre.decouper(texte), t = Date.now
        mots = decoupe.enumerated().map { i, m in
            let h = pow(min(1, Double(i - decoupe.count + figes + 1) / Double(max(1, figes))), 1.15)
            return MotEncre(texte: m, pose: i < decoupe.count - figes || calme ? .distantPast : t - max(0.3, (1 - pow(h, 1 / 1.35)) * sechage))
        }
        gel = figes > 0 ? t : nil
    }

    /// ne pose que les mots qui changent : un seul (frappe) tout de suite, plusieurs l'un après l'autre
    private func ecrire() {
        let neufs = MotEncre.decouper(texte), t = Date.now
        if let g = gel { // les mots figés reprennent leur séchage là où ils en étaient
            for i in mots.indices where mots[i].pose > .distantPast { mots[i].pose += t.timeIntervalSince(g) }
            gel = nil
        }
        let debut = zip(neufs, mots).prefix { $0 == $1.texte }.count
        let fin = zip(neufs.dropFirst(debut).reversed(), mots.dropFirst(debut).reversed()).prefix { $0 == $1.texte }.count
        var instant = t
        let milieu = neufs[debut..<(neufs.count - fin)].enumerated().map { i, m in
            let ancien = debut + i < mots.count - fin ? mots[debut + i] : nil
            if calme { return MotEncre(texte: m, pose: .distantPast) }
            if let ancien, ancien.texte.hasPrefix(m) { return MotEncre(texte: m, pose: ancien.pose) } // effacement
            if neufs.count - fin - debut == 1 { return MotEncre(texte: m, pose: t - 0.12) }
            instant += 0.034 + Double(m.count) * 0.015
            defer { if let d = m.last, ",;:.".contains(d) { instant += 0.09 } }
            return MotEncre(texte: m, pose: instant)
        }
        mots = mots.prefix(debut) + milieu + mots.suffix(fin)
    }

    /// le dessin ne tourne que tant qu'un mot est humide
    private func secher() async {
        guard gel == nil, let fin = mots.map(\.pose).max(), fin + sechage > .now else { actif = false; return }
        actif = true
        try? await Task.sleep(for: .seconds(fin.timeIntervalSinceNow + sechage + 0.05))
        if !Task.isCancelled { actif = false }
    }
}

private struct MotEncre {
    var texte: String
    var pose: Date // instant d'écriture

    /// chaque morceau est un mot précédé de ses blancs
    static func decouper(_ s: String) -> [String] {
        var mots: [String] = []
        for c in s {
            if let d = mots.last?.last, d.isWhitespace || !c.isWhitespace { mots[mots.count - 1].append(c) } else { mots.append(String(c)) }
        }
        return mots
    }
}

private struct PoseEncre: TextAttribute { var rang: Int; var pose: Date }

private struct RenduEncre: TextRenderer {
    var date: Date, sechage: Double, force: Double, densite: Double, encre: Color, fraiche: Color, curseur: Bool, calme: Bool

    func draw(layout: Text.Layout, in ctx: inout GraphicsContext) {
        var plume: (bout: CGRect, age: Double)?
        for ligne in layout {
            for morceau in ligne {
                let age = morceau[PoseEncre.self].map { date.timeIntervalSince($0.pose) } ?? 0
                if age < 0 { plume = plume.map { ($0.bout, 0) }; continue } // pas encore écrit
                let boite = morceau.typographicBounds.rect, em = boite.height / 1.19
                plume = (boite, age)
                // séchage continu dès la pose, plus lent sur la fin : le front suit la plume
                let h = pow(max(0, 1 - age / sechage), 1.35), trait = h * densite * 0.017 * em
                var c = ctx
                c.opacity = min(1, age / 0.11)
                if h > 0.001 { c.addFilter(.shadow(color: fraiche.opacity(h * force * 0.26), radius: h * 0.16 * em)) }
                c.addFilter(.colorMultiply(encre.mix(with: fraiche, by: h * force)))
                // le trait s'épaissit autour des lettres, jamais par la graisse : aucune ligne ne bouge
                c.drawLayer { couche in
                    couche.draw(morceau)
                    for d in trait > 0.01 ? [-trait, trait] : [] {
                        var copie = couche
                        copie.opacity = h
                        copie.translateBy(x: d, y: d * 0.6)
                        copie.draw(morceau)
                    }
                }
            }
        }
        if let plume, !calme, curseur || plume.age < 0.26 {
            let b = plume.bout
            ctx.fill(Path(CGRect(x: b.maxX + 1, y: b.minY, width: 2, height: b.height)), with: .color(fraiche))
        }
    }
}

// MARK: - Essai

struct Essai: View {
    private static let debut = "La réunion de lundi passe à mardi, dix heures. Camille apporte les maquettes, Samir les chiffres du trimestre."
    private static let suite = " Prévoyez vingt minutes de plus : nous choisirons ensemble la version finale."
    @State private var texte = debut + suite
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let sombre = theme == .dark
        EncreQuiSeche(texte: $texte, modifiable: true, figes: 12, encre: sombre ? Color(red: 0.894, green: 0.863, blue: 0.796) : Color(red: 0.169, green: 0.149, blue: 0.098))
            .font(.system(size: 18)).lineSpacing(6.5)
            .frame(maxWidth: .infinity, minHeight: 140, alignment: .topLeading)
            .padding(.horizontal, 34).padding(.vertical, 30)
            .background(sombre ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 16))
            .overlay { RoundedRectangle(cornerRadius: 16).strokeBorder(.primary.opacity(0.1)) }
            .frame(width: 448)
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            .overlay(alignment: .bottomTrailing) {
                Button("Rejouer", systemImage: "arrow.counterclockwise") {
                    texte = Self.debut
                    Task { try? await Task.sleep(for: .seconds(0.12)); texte = Self.debut + Self.suite }
                }
                .labelStyle(.iconOnly).buttonStyle(.plain).foregroundStyle(.secondary).padding(18)
            }
    }
}

#Preview { Essai() }
