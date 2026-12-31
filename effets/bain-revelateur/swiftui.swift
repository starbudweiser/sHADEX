import SwiftUI

/// Bain révélateur (sHADEX)
/// Une image se charge comme un tirage photo : les ombres montent, puis les tons, puis les détails et la couleur.
struct BainRevelateur<Photo: View>: View {
    /// L'avancement réel du chargement, de 0 à 1. Un retour en arrière commence un nouveau tirage.
    var avancement: Double
    /// Bord de papier autour de l'image.
    var marge: CGFloat = 15
    var nappes: Double = 0.6 // sx:nappes
    var onde: Double = 0.5 // sx:onde
    var papier = Color(red: 0.937, green: 0.89, blue: 0.788) // sx:papier
    /// L'image, qui remplit son cadre : `Image("photo").resizable().scaledToFill()`, ou toute autre vue.
    @ViewBuilder var photo: () -> Photo

    @Environment(\.displayScale) private var echelle
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var montre: Double? // avancement montré, qui rattrape le vrai
    @State private var agitation = 0.0
    @State private var phase = 2.2
    @State private var bouge = false
    @State private var taille = CGSize(width: 1, height: 1)

    var body: some View {
        let p = montre ?? avancement
        TimelineView(.animation(paused: !bouge)) { temps in
            Color.clear
                .overlay { photo() }
                .clipped()
                .padding(marge)
                .layerEffect(ShaderLibrary.shadexBain(
                    .float2(taille), .float(marge), .float(calme ? (avancement * 3).rounded() / 3 : p), .float(calme ? 0 : agitation * onde), .float(phase),
                    .float(calme ? 0 : nappes), .float(1 / echelle), .color(papier)), maxSampleOffset: CGSize(width: taille.width * 0.05, height: taille.width * 0.05))
                .onChange(of: temps.date) { avant, apres in
                    let dt = apres.timeIntervalSince(avant)
                    avancer(dt > 0.1 ? 1 / 60 : dt)
                }
        }
        .onGeometryChange(for: CGSize.self) { $0.size } action: { taille = $0 }
        .onAppear { agitation = avancement < 1 ? 0.7 : 0 }
        .onChange(of: avancement) { avant, apres in
            guard !calme else { return }
            if apres < avant { montre = apres; agitation = 1 } else if montre == nil { montre = avant }
            bouge = true
        }
    }

    private func avancer(_ dt: Double) {
        var p = montre ?? avancement
        p += (avancement - p) * (1 - exp(-dt / 0.11)) // la chimie a de l'inertie : pas de saccade même si le réseau en a
        if abs(avancement - p) < 0.0015 { p = avancement }
        montre = p
        let enCours = p < avancement, vise = enCours ? 1 : p >= 1 ? 0 : 0.7
        agitation += (vise - agitation) * (1 - exp(-dt / (vise > agitation ? 0.25 : 0.4)))
        phase += dt * (enCours ? 1 : min(max((agitation - vise) * 2, 0), 1)) // l'eau se calme, puis s'immobilise
        bouge = enCours || abs(vise - agitation) > 0.004
        if !bouge { agitation = vise }
    }
}

// MARK: - Essai

struct Essai: View {
    var duree: Double = 2.5 // sx:duree/1000
    @State private var avancement = 0.6
    @State private var tirage = 0

    var body: some View {
        Button { tirage += 1 } label: {
            BainRevelateur(avancement: avancement) { EssaiPaysage(variante: tirage) }
                .frame(width: 430, height: 292)
                .clipShape(.rect(cornerRadius: 3))
                .shadow(color: .black.opacity(0.4), radius: 16, y: 13)
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Nouveau tirage")
        .task(id: tirage) {
            // un chargement simulé, irrégulier comme un vrai
            guard tirage > 0 else { return }
            let depart = Date.now
            avancement = 0
            while avancement < 1, !Task.isCancelled {
                let a = min(1, Date.now.timeIntervalSince(depart) / duree)
                avancement = a == 1 ? 1 : max(avancement, a + 0.035 * sin(a * 19) * (1 - a))
                try? await Task.sleep(for: .milliseconds(30))
            }
        }
    }
}

/// Un paysage dessiné, pour ne dépendre d'aucune image : brume, crêtes, sapins et lac.
private struct EssaiPaysage: View {
    var variante = 0

    var body: some View {
        Canvas { dessin, t in
            var graine = 77 + variante * 131
            func hasard() -> Double { graine = graine * 16807 % 2_147_483_647; return Double(graine) / 2_147_483_647 }
            func teinte(_ r: Double, _ v: Double, _ b: Double) -> Color { Color(red: r, green: v, blue: b) }
            let l = t.width, h = t.height, rive = h * 0.78, soleil = CGPoint(x: l * (0.68 - 0.3 * Double(variante % 2)), y: h * 0.3)
            dessin.fill(Path(CGRect(origin: .zero, size: t)), with: .linearGradient(Gradient(colors: [teinte(0.45, 0.5, 0.52), teinte(0.83, 0.7, 0.56), teinte(0.95, 0.82, 0.62)]), startPoint: .zero, endPoint: .init(x: 0, y: h * 0.6)))
            dessin.fill(Path(CGRect(origin: .zero, size: t)), with: .radialGradient(Gradient(colors: [teinte(1, 0.95, 0.8), teinte(1, 0.92, 0.74).opacity(0.45), teinte(1, 0.9, 0.7).opacity(0.12), teinte(1, 0.9, 0.7).opacity(0)]), center: soleil, startRadius: h * 0.04, endRadius: h * 0.75))
            for k in 0..<4 { // des crêtes de plus en plus proches
                let q = Double(k) / 3, p = hasard() * 6, base = 0.5 + 0.09 * Double(k), ampleur = 0.26 - 0.055 * Double(k)
                var crete = Path()
                crete.move(to: .init(x: 0, y: h))
                for i in 0...160 {
                    let x = Double(i) / 160
                    let y = base - ampleur * (0.62 * abs(sin(x * 3.7 + p)) + 0.26 * abs(sin(x * 9.1 + p * 2)) + 0.09 * abs(sin(x * 27 + p * 3)) + 0.03 * hasard())
                    crete.addLine(to: .init(x: x * l, y: y * h))
                }
                crete.addLine(to: .init(x: l, y: h))
                let haut = teinte(0.6 - 0.42 * q, 0.55 - 0.35 * q, 0.5 - 0.36 * q), bas = teinte(0.8 - 0.55 * q, 0.69 - 0.44 * q, 0.56 - 0.38 * q)
                dessin.fill(crete, with: .linearGradient(Gradient(colors: [haut, bas]), startPoint: .init(x: 0, y: h * (base - ampleur)), endPoint: .init(x: 0, y: h * (base + 0.12))))
            }
            for i in 0..<70 { // les sapins de la rive
                let x = l * (Double(i) + hasard()) / 70, haut = h * (0.05 + 0.13 * hasard() * (0.5 + abs(x / l - 0.5) * 1.4)), v = 0.07 + 0.07 * hasard()
                for e in 0..<4 {
                    let y = rive - haut * (1 - Double(e) * 0.22), d = haut * (0.09 + 0.055 * Double(e))
                    dessin.fill(Path { $0.addLines([.init(x: x, y: y), .init(x: x + d, y: y + haut * 0.36), .init(x: x - d, y: y + haut * 0.36)]) }, with: .color(teinte(v * 0.9, v * 1.15, v * 0.8)))
                }
            }
            let lac = CGRect(x: 0, y: rive, width: l, height: h - rive)
            dessin.fill(Path(lac), with: .linearGradient(Gradient(colors: [teinte(0.13, 0.14, 0.11), teinte(0.5, 0.44, 0.36), teinte(0.3, 0.29, 0.26)]), startPoint: .init(x: 0, y: rive), endPoint: .init(x: 0, y: h)))
            for _ in 0..<90 { // rides et reflets
                let y = rive + (h - rive) * hasard(), large = l * (0.02 + 0.08 * hasard()), x = soleil.x + (hasard() - 0.5) * l * (hasard() < 0.6 ? 0.22 : 1.4)
                dessin.fill(Path(ellipseIn: CGRect(x: x - large / 2, y: y, width: large, height: h * 0.004)), with: .color(teinte(1, 0.88, 0.66).opacity(0.1 + 0.4 * hasard())))
            }
        }
    }
}

#Preview { Essai() }
