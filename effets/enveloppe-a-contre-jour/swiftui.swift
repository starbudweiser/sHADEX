import SwiftUI

/// Enveloppe à contre-jour (sHADEX)
/// Le curseur est une lampe derrière une enveloppe fermée : on devine les documents à travers le papier, sans l'ouvrir.
///
/// Les documents sont des vues ordinaires, sur fond clair : feuille, encre et photo deviennent des épaisseurs à traverser.
/// Le deuxième, le quatrième… sont plus loin du papier : leur silhouette est plus floue et se décale davantage.
struct EnveloppeAContreJour<Documents: View>: View {
    var arrondi: CGFloat = 9
    /// Sans valeur, un kraft clair adapté au thème.
    var papier: Color?
    /// Place de la lampe quand le curseur est ailleurs ; sans valeur, elle s'éteint.
    var accueil: UnitPoint?
    var libelle = "Enveloppe fermée"
    var halo: Double = 0.7 // sx:halo
    var finesse: Double = 0.65 // sx:finesse
    var flou: Double = 2.5 // sx:flou
    var suivi: Double = 0.08 // sx:suivi
    @ViewBuilder var documents: () -> Documents

    @Environment(\.colorScheme) private var theme
    @Environment(\.displayScale) private var echelle
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var lampe = Lampe()
    @State private var but = Lampe()
    @State private var bouge = false
    @State private var taille = CGSize(width: 1, height: 1)
    @FocusState private var vise: Bool

    var body: some View {
        TimelineView(.animation(paused: !bouge)) { temps in
            ZStack {
                Color.black
                Group(subviews: documents()) { vues in
                    ForEach(Array(vues.enumerated()), id: \.element.id) { rang, document in
                        document
                            .colorEffect(ShaderLibrary.shadexDensite(.float(rang.isMultiple(of: 2) ? 0 : 1)))
                            .blendMode(.plusLighter) // les épaisseurs s'ajoutent
                    }
                }
            }
            .compositingGroup()
            .layerEffect(ShaderLibrary.shadexEnveloppe(
                .float2(taille), .float(1 / echelle), .float3(lampe.x, lampe.y, lampe.z), .float(halo), .float(flou), .float(finesse),
                .float(theme == .dark ? 0 : 1), .color(teinte)), maxSampleOffset: CGSize(width: taille.width * 0.05 + flou * 2, height: taille.height * 0.05 + flou * 2))
            .onChange(of: temps.date) { avant, apres in
                let dt = apres.timeIntervalSince(avant)
                avancer(dt > 0.1 ? 1 / 60 : dt)
            }
        }
        .clipShape(.rect(cornerRadius: arrondi))
        .shadow(color: .black.opacity(theme == .dark ? 0.55 : 0.28), radius: 16, y: 13)
        .onGeometryChange(for: CGSize.self) { $0.size } action: { taille = $0 }
        .contentShape(.rect)
        .onContinuousHover { if case .active(let p) = $0 { eclairer(p.x / taille.width, p.y / taille.height) } else { partir() } }
        .gesture(DragGesture(minimumDistance: 4).onChanged { eclairer($0.location.x / taille.width, $0.location.y / taille.height) }.onEnded { _ in partir() })
        .overlay { if vise { RoundedRectangle(cornerRadius: arrondi).stroke(.primary, lineWidth: 2).padding(-5) } }
        .focusable(interactions: .activate).focused($vise).focusEffectDisabled()
        .onKeyPress(keys: [.leftArrow, .rightArrow, .upArrow, .downArrow]) { touche in
            let dx = touche.key == .leftArrow ? -0.09 : touche.key == .rightArrow ? 0.09 : 0, dy = touche.key == .upArrow ? -0.14 : touche.key == .downArrow ? 0.14 : 0
            eclairer(min(max(but.x + dx, 0), 1), min(max(but.y + dy, 0), 1))
            return .handled
        }
        .onChange(of: vise) { if vise { eclairer(0.5, 0.5) } else { partir() } }
        .onAppear { if let accueil { lampe = Lampe(x: accueil.x, y: accueil.y, z: 1); but = lampe } }
        .accessibilityElement()
        .accessibilityLabel(libelle)
        .accessibilityAddTraits(.isImage)
    }

    private var teinte: Color { papier ?? (theme == .dark ? Color(red: 0.95, green: 0.8, blue: 0.655) : Color(red: 0.9, green: 0.775, blue: 0.625)) }

    private func eclairer(_ x: Double, _ y: Double) {
        if lampe.z < 0.05 { (lampe.x, lampe.y) = (x, y) } // la lampe s'allume sous le curseur, elle n'arrive pas de loin
        viser(Lampe(x: x, y: y, z: 1))
    }
    private func partir() { viser(accueil.map { Lampe(x: $0.x, y: $0.y, z: 1) } ?? Lampe(x: but.x, y: but.y, z: 0)) }
    private func viser(_ l: Lampe) {
        but = l
        if calme { lampe = l } else { bouge = true }
    }
    private func avancer(_ dt: Double) {
        let q = suivi > 0 ? 1 - exp(-dt / suivi) : 1, qz = 1 - exp(-dt / (but.z > lampe.z ? 0.09 : 0.14))
        lampe = Lampe(x: lampe.x + (but.x - lampe.x) * q, y: lampe.y + (but.y - lampe.y) * q, z: lampe.z + (but.z - lampe.z) * qz)
        bouge = hypot(but.x - lampe.x, but.y - lampe.y) > 0.0008 || abs(but.z - lampe.z) > 0.004
        if !bouge { lampe = but }
    }
}

/// Place de la lampe, de 0 à 1, et intensité.
private struct Lampe { var x = 0.5, y = 0.5, z = 0.0 }

// MARK: - Essai

struct Essai: View {
    var body: some View {
        EnveloppeAContreJour(accueil: UnitPoint(x: 0.6, y: 0.56)) {
            EssaiLettre().frame(width: 248, height: 240).rotationEffect(.degrees(-2.5)).position(x: 154, y: 144)
            EssaiPaysage().padding(9).background(.white).frame(width: 180, height: 132).rotationEffect(.degrees(6)).position(x: 326, y: 110)
        }
        .frame(width: 450, height: 292)
    }
}

private struct EssaiLettre: View {
    var body: some View {
        GeometryReader { g in
            VStack(alignment: .leading, spacing: 0) {
                ForEach(Array([34, 0, 88, 94, 80, 91, 62, 0, 86, 90, 48].enumerated()), id: \.offset) { i, l in
                    if i > 0 { Spacer(minLength: 0) }
                    Rectangle().fill(Color(white: 0.34)).frame(width: (g.size.width - 48) * CGFloat(l) / 100, height: 7.6)
                }
            }
            .padding(.horizontal, 24).padding(.vertical, 22)
        }
        .background(.white)
    }
}

/// Un paysage dessiné, pour ne dépendre d'aucune image.
private struct EssaiPaysage: View {
    var body: some View {
        Canvas { dessin, t in
            let ciel = Gradient(colors: [Color(white: 0.5), Color(white: 0.85)])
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
                dessin.fill(crete, with: .color(Color(white: v)))
            }
        }
    }
}

#Preview { Essai() }
