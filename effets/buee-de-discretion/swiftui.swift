import SwiftUI

/// Buée de discrétion (sHADEX)
/// Le contenu est derrière une vitre embuée : on l'essuie du curseur ou du doigt pour lire, puis elle se reforme par les bords.
// À joindre au projet : swiftui.metal.
struct BueeDiscretion: ViewModifier {
    var fond: Color // fond opaque du contenu
    var lettre: CGFloat = 28 // taille des plus grandes lettres à rendre illisibles
    var essuyages = 0 // changer cette valeur essuie la vitre d'un geste
    var hauteurGeste = 0.3 // où passe ce geste, de 0 (haut) à 1 (bas)
    var buee: Double = 0.7 // sx:buee
    var largeur: Double = 37 // sx:largeur
    var retour: Double = 1.8 // sx:retour
    var filets = true // sx:filets

    @State private var vitre = VitreEmbuee()
    @State private var masque: CGImage?
    @State private var gouttes: [FiletEau] = []
    @State private var actif = false
    @State private var dedans: CGPoint?
    @State private var attente: Task<Void, Never>?
    @State private var dernierFilet: Date?
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    func body(content: Content) -> some View {
        let clair = theme == .light
        content
            .background(fond)
            .overlay {
                TimelineView(.animation(paused: !actif)) { temps in
                    // au repos la vitre est opaque et ne contient qu'une copie trop floue pour être lue
                    content.background(fond).drawingGroup()
                        .layerEffect(ShaderLibrary.shadexBuee(
                            .boundingRect, .float(lettre * 0.3), .float(buee * (clair ? 0.86 : 0.8)), .float(clair ? 1 : 0), goutte(0), goutte(1),
                            .image(Image(decorative: masque ?? VitreEmbuee.vierge, scale: 1))), maxSampleOffset: CGSize(width: lettre, height: lettre))
                        .onChange(of: temps.date) { avancer(temps.date) }
                }
                .allowsHitTesting(false).accessibilityHidden(true)
            }
            .onGeometryChange(for: CGSize.self, of: \.size) { vitre.mesurer($0); masque = nil }
            .contentShape(Rectangle())
            .onContinuousHover { phase in if case .active(let p) = phase { passer(p) } else { sortir() } }
            .simultaneousGesture(DragGesture(minimumDistance: 0).onChanged { passer($0.location) }.onEnded { _ in sortir() })
            .onChange(of: essuyages) { geste() }
            .accessibilityAction(named: "Essuyer la buée", geste)
    }

    private func goutte(_ i: Int) -> Shader.Argument {
        i < gouttes.count ? .float4(gouttes[i].x, gouttes[i].y, gouttes[i].rayon, gouttes[i].opacite) : .float4(0, 0, 1, 0)
    }

    private func passer(_ p: CGPoint) {
        let avant = dedans ?? p
        dedans = p
        vitre.scene = nil
        vitre.couvre = false
        vitre.essuyer(avant, p, largeur)
        if calme { masque = vitre.image() } else {
            if hypot(p.x - avant.x, p.y - avant.y) > 1.5, Date.now.timeIntervalSince(dernierFilet ?? .distantPast) > 0.7 {
                if dernierFilet != nil { couler(p.x, p.y + largeur * 0.8) }
                dernierFilet = .now
            }
            actif = true
        }
        recouvrir(2.5)
    }
    private func sortir() { dedans = nil; dernierFilet = nil; recouvrir(0.25) }

    /// la buée revient dès que le curseur part, ou s'il ne bouge plus
    private func recouvrir(_ delai: Double) {
        attente?.cancel()
        attente = Task {
            try? await Task.sleep(for: .seconds(delai))
            guard !Task.isCancelled else { return }
            if calme { vitre.vider(); masque = nil } else { vitre.couvre = true; actif = true }
        }
    }

    /// un filet part du bas de la trace et descend par à-coups
    private func couler(_ x: CGFloat, _ y: CGFloat) {
        guard filets, gouttes.count < 2 else { return }
        let H = vitre.taille.height
        gouttes.append(FiletEau(x: x, y: y, x0: x, y0: y, fin: min(H - 8, y + H * .random(in: 0.22...0.42)), rayon: min(3.6, max(2, H / 60)), t: .random(in: 0...6)))
    }

    private func geste() {
        let (L, H) = (vitre.taille.width, vitre.taille.height), y = H * hauteurGeste
        attente?.cancel()
        vitre.vider(); gouttes = []; vitre.couvre = false
        guard !calme else {
            vitre.essuyer(CGPoint(x: L * 0.05, y: y), CGPoint(x: L * 0.79, y: y), largeur)
            masque = vitre.image()
            return recouvrir(2.5)
        }
        vitre.scene = .now
        actif = true
    }

    private func avancer(_ date: Date) {
        let dt = min(0.04, max(0, date.timeIntervalSince(vitre.avant ?? date)))
        vitre.avant = date
        let (L, H) = (vitre.taille.width, vitre.taille.height)
        var encore = false
        if let depart = vitre.scene {
            // un seul geste de la main, en léger arc, de gauche à droite
            let x = date.timeIntervalSince(depart), y = H * hauteurGeste
            let main = { (x: Double) in
                let a = min(1, max(0, (x - 0.12) / 0.7)), k = a * a * (3 - 2 * a)
                return CGPoint(x: L * (0.05 + 0.74 * k), y: y - sin(k * .pi) * H * 0.035 + H * 0.02 * k)
            }
            if x < 0.82 { vitre.essuyer(main(x - dt), main(x), largeur) }
            if x > 0.5, x - dt <= 0.5 { couler(L * 0.27, y + largeur * 0.8) }
            if x > 0.85, x - dt <= 0.85 { couler(L * 0.61, y + largeur * 0.78) }
            if x > 1.35 { vitre.couvre = true; vitre.scene = nil }
            encore = true
        }
        for i in gouttes.indices {
            // la goutte hésite, puis glisse : l'adhérence varie le long de la vitre
            var f = gouttes[i]
            f.t += dt
            let v = f.y < f.fin ? H * (0.10 + 0.42 * max(0, sin(f.t * 5.2) * 0.6 + 0.4)) : 0, avant = CGPoint(x: f.x, y: f.y)
            f.v += (v - f.v) * (1 - exp(-dt / 0.07))
            f.y += f.v * dt
            f.x = f.x0 + sin((f.y - f.y0) * 0.09 + f.x0) * 1.3
            f.opacite = f.y < f.fin ? min(1, f.opacite + dt / 0.15) : f.opacite - dt / (retour * 0.35)
            if f.v > 1 { vitre.essuyer(avant, CGPoint(x: f.x, y: f.y), f.rayon * 0.95, force: 0.95) }
            gouttes[i] = f
            encore = true
        }
        gouttes.removeAll { $0.opacite <= 0 && $0.y >= $0.fin }
        if vitre.couvre { if vitre.recouvrir(dt / retour) { encore = true } else { vitre.couvre = false } }
        masque = vitre.image()
        if !encore { actif = false; vitre.avant = nil }
    }
}

extension View {
    func bueeDiscretion(fond: Color, lettre: CGFloat = 28, essuyages: Int = 0) -> some View {
        modifier(BueeDiscretion(fond: fond, lettre: lettre, essuyages: essuyages))
    }
}

private struct FiletEau { var x, y, x0, y0, fin, rayon: CGFloat; var opacite = 0.0, v = 0.0, t: Double }

/// la trace essuyée : une petite grille, une case tous les 2,5 points
@MainActor private final class VitreEmbuee {
    static let vierge = image([0, 0, 0, 0], 2, 2)
    var taille = CGSize(width: 1, height: 1), scene: Date?, avant: Date?, couvre = false
    private var n = 2, m = 2, cases = [Float](repeating: 0, count: 4)

    func mesurer(_ s: CGSize) { taille = s; n = max(16, Int(s.width / 2.5)); m = max(12, Int(s.height / 2.5)); vider() }
    func vider() { cases = [Float](repeating: 0, count: n * m) }
    func image() -> CGImage { Self.image(cases.map { UInt8(min(1, $0) * 255) }, n, m) }

    private static func image(_ octets: [UInt8], _ n: Int, _ m: Int) -> CGImage {
        CGImage(width: n, height: m, bitsPerComponent: 8, bitsPerPixel: 8, bytesPerRow: n, space: CGColorSpace(name: CGColorSpace.linearGray)!, bitmapInfo: [], provider: CGDataProvider(data: Data(octets) as CFData)!, decode: nil, shouldInterpolate: true, intent: .defaultIntent)!
    }

    /// essuie un trait de a à b ; la buée est repoussée en une fois, à bord doux
    func essuyer(_ a: CGPoint, _ b: CGPoint, _ R: Double, force: Double = 1.3) {
        let kx = Double(n) / taille.width, ky = Double(m) / taille.height, dx = b.x - a.x, dy = b.y - a.y, l2 = max(1e-6, dx * dx + dy * dy)
        let (x0, x1) = (max(0, Int((min(a.x, b.x) - R * 1.3) * kx)), min(n - 1, Int((max(a.x, b.x) + R * 1.3) * kx) + 1))
        let (y0, y1) = (max(0, Int((min(a.y, b.y) - R * 1.3) * ky)), min(m - 1, Int((max(a.y, b.y) + R * 1.3) * ky) + 1))
        guard x0 <= x1, y0 <= y1 else { return }
        for y in y0...y1 {
            for x in x0...x1 {
                let px = (Double(x) + 0.5) / kx - a.x, py = (Double(y) + 0.5) / ky - a.y, t = min(1, max(0, (px * dx + py * dy) / l2))
                let q = min(1, max(0, (hypot(px - t * dx, py - t * dy) / R - 0.62) / 0.62))
                cases[y * n + x] = max(cases[y * n + x], Float(force * (1 - q * q * (3 - 2 * q))))
            }
        }
    }

    /// la buée revient par les bords : plus une case a de voisines embuées, plus vite elle se couvre
    func recouvrir(_ pas: Double) -> Bool {
        let c = cases
        var reste = false
        for y in 0..<m {
            for x in 0..<n where c[y * n + x] > 0 {
                let i = y * n + x, v = c[i]
                let voisines = c[x > 1 ? i - 2 : i] + c[x < n - 2 ? i + 2 : i] + c[y > 1 ? i - 2 * n : i] + c[y < m - 2 ? i + 2 * n : i]
                let k = min(1.3, voisines / 4), w = v + (k - v) * 0.12 - Float(pas) * (0.55 + 2.1 * (1.3 - k))
                cases[i] = w > 0.01 ? w : 0
                if w > 0.01 { reste = true }
            }
        }
        return reste
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var essuyages = 0
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let sombre = theme == .dark, texte = sombre ? Color(red: 0.95, green: 0.92, blue: 0.85) : Color(red: 0.11, green: 0.09, blue: 0.05)
        VStack(alignment: .leading, spacing: 12) {
            Text("Compte courant").font(.system(size: 15.5, weight: .semibold)).foregroundStyle(.secondary).padding(.horizontal, 9)
            VStack(alignment: .leading, spacing: 9) {
                Text("4 286,50 €").font(.system(size: 47, weight: .semibold)).monospacedDigit().padding(.bottom, 6)
                HStack { Text("Loyer"); Spacer(); Text("−820,00 €").monospacedDigit() }
                HStack { Text("Salaire"); Spacer(); Text("+2 340,00 €").monospacedDigit() }
            }
            .font(.system(size: 17)).foregroundStyle(texte)
            .padding(EdgeInsets(top: 22, leading: 25, bottom: 24, trailing: 25))
            .bueeDiscretion(fond: sombre ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89), lettre: 47, essuyages: essuyages)
            .clipShape(.rect(cornerRadius: 13))
            .overlay { RoundedRectangle(cornerRadius: 13).strokeBorder(.primary.opacity(0.1)).allowsHitTesting(false) }
        }
        .padding(EdgeInsets(top: 20, leading: 16, bottom: 16, trailing: 16))
        .background(sombre ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 22))
        .overlay { RoundedRectangle(cornerRadius: 22).strokeBorder(.primary.opacity(0.1)).allowsHitTesting(false) }
        .frame(width: 407)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay(alignment: .bottomTrailing) {
            Button("Rejouer", systemImage: "arrow.counterclockwise") { essuyages += 1 }
                .labelStyle(.iconOnly).buttonStyle(.plain).foregroundStyle(.secondary).padding(18)
        }
    }
}

#Preview { Essai() }
