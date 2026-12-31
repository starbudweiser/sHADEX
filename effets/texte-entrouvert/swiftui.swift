import SwiftUI

/// Texte entrouvert (sHADEX)
/// Un clic sur un mot fend la page sous sa ligne : la note s'ouvre dans le creux, sans qu'aucun retour à la ligne ne change.
struct TexteEntrouvert<Note: View>: View {
    var morceaux: [MorceauEntrouvert]
    @Binding var ouvert: Int? // rang du mot dont la note est ouverte
    var marges = EdgeInsets(top: 27, leading: 32, bottom: 27, trailing: 32) // du texte au bord de la page
    @ViewBuilder var note: (Int) -> Note
    var duree: Double = 0.46 // sx:duree/1000
    var profondeur: Double = 0.65 // sx:profondeur
    var air: Double = 20 // sx:air

    @State private var montre: Int? // le creux reste dessiné pendant qu'il se referme
    @State private var creux = 0.0
    @State private var encre = 0.0
    @State private var ergot = 0.0
    @State private var hauteur: CGFloat = 0
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        var rang = -1
        morceaux.reduce(Text(verbatim: "")) { suite, m in
            guard m.annote else { return suite + Text(verbatim: m.texte) }
            rang += 1
            // espaces insécables : le mot annoté ne se coupe pas en fin de ligne
            return suite + Text(verbatim: m.texte.replacingOccurrences(of: " ", with: "\u{A0}")).foregroundStyle(.white).customAttribute(MotEntrouvert(rang: rang, texte: m.texte))
        }
        .textRenderer(TexteEfface()) // le vrai paragraphe donne la mise en page, la feuille fendue le dessine
        .fixedSize(horizontal: false, vertical: true)
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(marges)
        .overlayPreferenceValue(Text.LayoutKey.self) { textes in
            GeometryReader { g in
                if let t = textes.first {
                    FeuilleFendue(layout: t.layout, origine: g[t.origin], largeur: g.size.width, montre: montre, actif: ouvert, hauteur: hauteur, profondeur: profondeur,
                                  creux: creux, encre: encre, ergot: ergot, basculer: { i in ouvert = ouvert == i ? nil : i }) {
                        if let montre {
                            note(montre)
                                .fixedSize(horizontal: false, vertical: true)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .padding(.vertical, air).padding(.leading, marges.leading).padding(.trailing, marges.trailing)
                                .onGeometryChange(for: CGFloat.self, of: \.size.height) { hauteur = $0 + 14 }
                        }
                    }
                }
            }
        }
        .padding(.bottom, hauteur * creux)
        .onChange(of: ouvert, initial: true) { avant, _ in basculer(net: calme || (avant == ouvert && ouvert != nil)) }
        .onKeyPress(.escape) { guard ouvert != nil else { return .ignored }; ouvert = nil; return .handled }
    }

    private func basculer(net: Bool) {
        guard let ouvert else {
            let d = duree * 0.62
            withAnimation(net ? nil : .timingCurve(0.5, 0, 0.3, 1, duration: d)) { creux = 0 } completion: { if self.ouvert == nil { montre = nil } }
            withAnimation(net ? nil : .linear(duration: d * 0.7)) { encre = 0 }
            withAnimation(net ? nil : .linear(duration: d * 0.45).delay(d * 0.55)) { ergot = 0 }
            return
        }
        if montre != ouvert { creux = 0; encre = 0; ergot = 0; montre = ouvert } // un autre mot : le creux repart de zéro
        Task {
            withAnimation(net ? nil : .timingCurve(0.22, 0.9, 0.28, 1, duration: duree)) { creux = 1 }
            // la note est posée au fond : elle monte à peine pendant que la feuille se retire
            withAnimation(net ? nil : .easeOut(duration: duree * 0.8).delay(duree * 0.16)) { encre = 1 }
            withAnimation(net ? nil : .easeOut(duration: duree * 0.45)) { ergot = 1 }
        }
    }
}

/// du texte courant ("…") ou un mot qui porte une note (.mot("…"))
struct MorceauEntrouvert: ExpressibleByStringLiteral {
    var texte: String, annote = false
    init(stringLiteral s: String) { texte = s }
    static func mot(_ s: String) -> Self { var m = Self(stringLiteral: s); m.annote = true; return m }
}

private struct MotEntrouvert: TextAttribute { var rang: Int; var texte: String }
private struct TexteEfface: TextRenderer { func draw(layout: Text.Layout, in ctx: inout GraphicsContext) {} }

/// la page coupée à la fin de la ligne du mot : la feuille du dessous descend et découvre le fond
private struct FeuilleFendue<Note: View>: View, Animatable {
    var layout: Text.Layout, origine: CGPoint, largeur: CGFloat, montre: Int?, actif: Int?, hauteur: CGFloat, profondeur: Double
    var creux: Double, encre: Double, ergot: Double
    var basculer: (Int) -> Void
    @ViewBuilder var note: Note
    @Environment(\.colorScheme) private var theme

    nonisolated var animatableData: AnimatablePair<Double, AnimatablePair<Double, Double>> {
        get { AnimatablePair(creux, AnimatablePair(encre, ergot)) }
        set { creux = newValue.first; encre = newValue.second.first; ergot = newValue.second.second }
    }

    private struct Repere { var rang: Int, texte: String, ligne: Int, cadre: CGRect }
    private var mots: [Repere] {
        layout.enumerated().flatMap { l, ligne in
            ligne.compactMap { b in b[MotEntrouvert.self].map { Repere(rang: $0.rang, texte: $0.texte, ligne: l, cadre: b.typographicBounds.rect.offsetBy(dx: origine.x, dy: origine.y)) } }
        }
    }
    /// milieu de l'interligne sous une ligne
    private func dessous(_ l: Int) -> CGFloat {
        let bas = layout[l].typographicBounds.rect.maxY
        return origine.y + (l + 1 < layout.count ? (bas + layout[l + 1].typographicBounds.rect.minY) / 2 : bas + 4)
    }

    var body: some View {
        let sombre = theme == .dark, mot = mots.last { $0.rang == montre }, coupe = mot.map { dessous($0.ligne) } ?? 0, descente = hauteur * creux
        let vif = sombre ? Color(red: 0.984, green: 0.749, blue: 0.141) : Color(red: 0.463, green: 0.294, blue: 0.024)
        let trait = sombre ? vif : Color(red: 0.851, green: 0.467, blue: 0.024)
        ZStack(alignment: .topLeading) {
            if let mot { fond(sombre, au: mot.cadre.midX).frame(height: max(0, descente - 14)).opacity(descente > 14 ? 1 : 0).offset(y: coupe + 7) }
            Canvas { ctx, _ in
                for (l, ligne) in layout.enumerated() {
                    var c = ctx
                    c.translateBy(x: origine.x, y: origine.y + (mot.map { l > $0.ligne } ?? false ? descente : 0))
                    for bout in ligne {
                        guard let m = bout[MotEntrouvert.self] else { c.draw(bout); continue }
                        let k = m.rang == montre ? (m.rang == actif ? ergot : 0) : 0, b = bout.typographicBounds
                        var d = c
                        d.addFilter(.colorMultiply((sombre ? Color(red: 0.953, green: 0.918, blue: 0.847) : Color(red: 0.11, green: 0.094, blue: 0.055)).mix(with: vif, by: k)))
                        d.draw(bout)
                        let y = b.origin.y + b.rect.height * 0.23
                        c.stroke(Path { $0.move(to: CGPoint(x: b.rect.minX + 1, y: y)); $0.addLine(to: CGPoint(x: b.rect.maxX - 1, y: y)) }, with: .color(trait),
                                 style: m.rang == actif ? StrokeStyle(lineWidth: 2) : StrokeStyle(lineWidth: 2, lineCap: .round, dash: [0.01, 4]))
                    }
                }
            }
            .frame(height: layout.last.map { origine.y + $0.typographicBounds.rect.maxY + descente + 8 } ?? 0)
            .allowsHitTesting(false)
            ForEach(mots.indices, id: \.self) { i in
                let m = mots[i]
                Button { basculer(m.rang) } label: { Color.clear.contentShape(Rectangle()) }
                    .buttonStyle(.plain)
                    .accessibilityLabel(m.texte).accessibilityValue(m.rang == actif ? "note ouverte" : "note fermée")
                    .frame(width: m.cadre.width + 6, height: m.cadre.height + 6)
                    .offset(x: m.cadre.minX - 3, y: m.cadre.minY - 3 + (mot.map { m.ligne > $0.ligne } ?? false ? descente : 0))
            }
        }
    }

    private func fond(_ sombre: Bool, au x: CGFloat) -> some View {
        let sol = sombre ? Color(red: 0.072, green: 0.072, blue: 0.082) : Color(red: 0.848, green: 0.798, blue: 0.678)
        let ombre = sombre ? Color.black.opacity(0.7) : Color(red: 0.275, green: 0.204, blue: 0.063).opacity(0.42)
        return sol
            .overlay(alignment: .top) { note.opacity(encre).offset(y: -7 * (1 - encre)) }
            .overlay(alignment: .top) {
                LinearGradient(stops: [.init(color: ombre, location: 0), .init(color: ombre.opacity(0.24), location: 0.4), .init(color: .clear, location: 1)], startPoint: .top, endPoint: .bottom)
                    .frame(height: profondeur * 34).allowsHitTesting(false)
            }
            .overlay(alignment: .bottom) {
                LinearGradient(colors: [.clear, ombre.opacity(0.34)], startPoint: .top, endPoint: .bottom).frame(height: profondeur * 14).allowsHitTesting(false)
            }
            .clipped()
            .overlay(alignment: .bottom) { Color.white.opacity(sombre ? 0.17 : 0.95).frame(height: 1).offset(y: 1) }
            .overlay(alignment: .topLeading) { // l'ergot relie le mot au creux
                Ergot().fill(sol).overlay { Ergot().fill(ombre) }
                .frame(width: 22, height: 9)
                .scaleEffect(y: ergot, anchor: .bottom)
                .offset(x: x - 11, y: -8.5)
            }
    }
}

private struct Ergot: Shape {
    func path(in r: CGRect) -> Path {
        Path { p in
            p.move(to: CGPoint(x: 0, y: 9))
            p.addCurve(to: CGPoint(x: 11, y: 0), control1: CGPoint(x: 5, y: 9), control2: CGPoint(x: 8, y: 0))
            p.addCurve(to: CGPoint(x: 22, y: 9), control1: CGPoint(x: 14, y: 0), control2: CGPoint(x: 17, y: 9))
        }
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var ouvert: Int? = 0
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let sombre = theme == .dark, forme = RoundedRectangle(cornerRadius: 16)
        TexteEntrouvert(morceaux: [
            "Dans un site profond, on se perd vite. Le ", .mot("fil d'Ariane"),
            " montre où l'on se trouve : il part de l'accueil et descend jusqu'à la page affichée. Chaque étape est un lien, on remonte d'un clic. Sur un petit écran, on ne garde que la dernière étape, avec une flèche de retour. Il ne remplace pas le menu, il le complète. Placez-le en haut de page, toujours au même endroit : on finit par le lire sans le regarder.",
        ], ouvert: $ouvert) { _ in
            Text("Dans le mythe grec, Ariane donne à Thésée une pelote de fil pour qu'il retrouve la sortie du labyrinthe.")
                .font(.system(size: 15.5)).lineSpacing(4.5)
        }
        .font(.system(size: 17)).lineSpacing(6.6)
        .foregroundStyle(sombre ? Color(red: 0.894, green: 0.863, blue: 0.796) : Color(red: 0.169, green: 0.149, blue: 0.098))
        .frame(width: 436, height: 310, alignment: .top)
        .mask { LinearGradient(stops: [.init(color: .black, location: 0.8), .init(color: .clear, location: 0.96)], startPoint: .top, endPoint: .bottom) }
        .background(sombre ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89))
        .clipShape(forme)
        .overlay { forme.strokeBorder(.primary.opacity(0.1)).allowsHitTesting(false) }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay(alignment: .bottomTrailing) {
            Button("Rejouer", systemImage: "arrow.counterclockwise") {
                ouvert = nil // referme, laisse voir la phrase entière, puis rouvre
                Task { try? await Task.sleep(for: .seconds(0.7)); ouvert = 0 }
            }
            .labelStyle(.iconOnly).buttonStyle(.plain).foregroundStyle(.secondary).padding(18)
        }
    }
}

#Preview { Essai() }
