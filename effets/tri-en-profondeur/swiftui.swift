import SwiftUI

/// Tri en profondeur (sHADEX)
/// Pendant un tri, les lignes qui montent passent devant et à droite, celles qui descendent passent derrière et à gauche.
struct TriEnProfondeur<Donnee: Identifiable, Ligne: View>: View {
    /// Les lignes, dans l'ordre voulu : changer cet ordre lance le mouvement.
    var elements: [Donnee]
    var hauteur: CGFloat = 38
    var espacement: CGFloat = 6
    var arrondi: CGFloat = 10
    var duree: Double = 0.7 // sx:duree
    var relief: Double = 1 // sx:relief
    var couloir: Double = 0.4 // sx:couloir
    var decalage: Double = 0.06 // sx:decalage
    @ViewBuilder var ligne: (Donnee) -> Ligne

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var vols: [Donnee.ID: Vol] = [:]
    @State private var depart: Date?

    var body: some View {
        TimelineView(.animation(paused: depart == nil)) { temps in
            let t = depart.map { max(0, temps.date.timeIntervalSince($0)) } ?? 0
            VStack(spacing: espacement) {
                ForEach(Array(elements.enumerated()), id: \.element.id) { rang, element in
                    let vol = vols[element.id]
                    let y = vol?.place(t, duree) ?? Double(rang)
                    ligne(element)
                        .frame(maxWidth: .infinity)
                        .frame(height: hauteur)
                        .modifier(profondeur(vol?.profondeur(t, duree) ?? 0))
                        .offset(y: (y - Double(rang)) * (hauteur + espacement))
                        .zIndex(vol.map { $0.sens * (10 + $0.saut) } ?? 0)
                }
            }
        }
        .onChange(of: elements.map(\.id)) { avant, apres in decoller(avant, apres) }
        .task(id: depart) {
            guard depart != nil else { return }
            try? await Task.sleep(for: .seconds(duree + Double(elements.count) * decalage + 0.05))
            if !Task.isCancelled { depart = nil; vols = [:] }
        }
    }

    /// Prépare le trajet de chaque ligne ; un tri interrompu repart de l'endroit où elle se trouve.
    private func decoller(_ avant: [Donnee.ID], _ apres: [Donnee.ID]) {
        guard !calme else { depart = nil; vols = [:]; return }
        let t = depart.map { Date.now.timeIntervalSince($0) } ?? 0
        var suivants: [Donnee.ID: Vol] = [:]
        for (rang, id) in apres.enumerated() {
            let de = vols[id]?.place(t, duree) ?? Double(avant.firstIndex(of: id) ?? rang)
            var vol = Vol(de: de, a: Double(rang), reste: vols[id]?.profondeur(t, duree) ?? 0)
            // la première place se remplit d'abord : les départs s'échelonnent selon l'arrivée
            vol.retard = vol.saut > 0 ? Double(rang) * decalage : 0
            suivants[id] = vol
        }
        vols = suivants
        depart = .now
    }

    private func profondeur(_ d: Double) -> Profondeur {
        Profondeur(d: d * relief, x: d * couloir * hauteur, arrondi: arrondi, sombre: theme == .dark)
    }
}

/// Le trajet d'une ligne, en rangs. Profondeur : 1 devant et à droite, -1 derrière et à gauche.
private struct Vol {
    var de: Double, a: Double, reste: Double, retard = 0.0
    var saut: Double { abs(a - de) }
    var sens: Double { saut < 0.01 ? 0 : (de > a ? 1 : -1) }

    func place(_ t: Double, _ duree: Double) -> Double {
        let p = borner((t - retard) / duree)
        return de + (a - de) * (p < 0.5 ? 4 * p * p * p : 1 - pow(-2 * p + 2, 3) / 2)
    }

    /// La ligne se déboîte d'abord, roule dans son couloir, puis se rabat à sa place.
    func profondeur(_ t: Double, _ duree: Double) -> Double {
        let p = borner((t - retard) / duree)
        let trajet = passe(0, 0.24, p) * (1 - passe(0.7, 1, p)) * min(1, 0.6 + saut * 0.14)
        let suite = sens != 0 && reste * sens > 0
        let garde = abs(reste) * (1 - borner((suite ? t - retard - duree * 0.24 : t) / 0.2))
        return suite ? sens * max(trajet, garde) : sens * trajet + (reste < 0 ? -garde : garde)
    }
}

private struct Profondeur: ViewModifier {
    var d: Double, x: Double, arrondi: CGFloat, sombre: Bool

    func body(content: Content) -> some View {
        let forme = RoundedRectangle(cornerRadius: arrondi)
        content
            .overlay {
                // devant : plus près de la lumière ; derrière : fondu dans l'arrière-plan
                if d > 0 { forme.fill(.white.opacity(0.045 * min(1.2, d))) }
                if d < 0 { forme.fill(.background).opacity(0.3 * min(1.2, -d)) }
            }
            .background {
                if d > 0 {
                    forme.fill(sombre ? .black.opacity(0.75) : Color(red: 0.27, green: 0.19, blue: 0.05).opacity(0.55))
                        .padding(8).blur(radius: 13).offset(y: 14)
                        .opacity(borner(d))
                }
            }
            .scaleEffect(1 + (d > 0 ? 0.03 : 0.036) * d)
            .offset(x: x)
    }
}

private func borner(_ a: Double) -> Double { max(0, min(1, a)) }
private func passe(_ a: Double, _ b: Double, _ x: Double) -> Double {
    let t = borner((x - a) / (b - a))
    return t * t * (3 - 2 * t)
}

// MARK: - Essai

private struct EssaiLigne: Identifiable {
    let id: String, valeur: Int, sombre: Int, clair: Int
    static let toutes = [
        EssaiLigne(id: "A", valeur: 52, sombre: 0xC08A5A, clair: 0xB27843), EssaiLigne(id: "B", valeur: 71, sombre: 0xA9A07A, clair: 0x8D8455),
        EssaiLigne(id: "C", valeur: 27, sombre: 0x9B7F8C, clair: 0x8A6879), EssaiLigne(id: "D", valeur: 84, sombre: 0xD09A4E, clair: 0xBD7F2B),
        EssaiLigne(id: "E", valeur: 15, sombre: 0x8C8A84, clair: 0x7D786C), EssaiLigne(id: "F", valeur: 63, sombre: 0x93A283, clair: 0x74855F),
        EssaiLigne(id: "G", valeur: 38, sombre: 0xB3746A, clair: 0xA45A4E),
    ]
}

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var parValeur = false
    @State private var croissant = true

    var body: some View {
        VStack(spacing: 9) {
            HStack {
                entete("A-Z", valeur: false)
                Spacer()
                entete("0-9", valeur: true)
            }
            .padding(.horizontal, 6)
            TriEnProfondeur(elements: triees) { ligne in
                let couleur = teinte(ligne.sombre, ligne.clair)
                HStack(spacing: 17) {
                    Text(ligne.id).font(.system(size: 16, weight: .bold)).foregroundStyle(couleur).frame(width: 18, alignment: .leading)
                    Capsule().fill(.primary.opacity(0.08)).frame(height: 13)
                        .overlay(alignment: .leading) {
                            GeometryReader { g in Capsule().fill(couleur).frame(width: g.size.width * Double(ligne.valeur) / 100) }
                        }
                    Text("\(ligne.valeur)").font(.system(size: 16, weight: .semibold)).monospacedDigit().frame(width: 24, alignment: .trailing)
                }
                .padding(.horizontal, 19)
                .frame(maxHeight: .infinity)
                .background(teinte(0x232327, 0xF7F1E3), in: .rect(cornerRadius: 10))
                .overlay(RoundedRectangle(cornerRadius: 10).strokeBorder(teinte(0x303035, 0xD6C9AB)))
            }
            .backgroundStyle(teinte(0x131316, 0xECE3D0))
        }
        .frame(width: 454)
    }

    private var triees: [EssaiLigne] {
        EssaiLigne.toutes.sorted { a, b in (parValeur ? a.valeur < b.valeur : a.id < b.id) == croissant }
    }

    private func entete(_ titre: String, valeur: Bool) -> some View {
        let actif = parValeur == valeur
        return Button {
            // un critère nouveau part du plus utile : alphabétique, ou la plus grande valeur
            croissant = actif ? !croissant : !valeur
            parValeur = valeur
        } label: {
            HStack(spacing: 4) {
                Text(titre).font(.system(size: 14, weight: .semibold)).foregroundStyle(actif ? .primary : .secondary)
                Image(systemName: "chevron.down").font(.system(size: 10, weight: .bold))
                    .foregroundStyle(teinte(0xFBBF24, 0xD97706))
                    .rotationEffect(.degrees(croissant ? 180 : 0)).opacity(actif ? 1 : 0)
                    .animation(.easeInOut(duration: 0.3), value: croissant)
            }
            .padding(.horizontal, 10).contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(actif ? .isSelected : [])
    }

    private func teinte(_ sombre: Int, _ clair: Int) -> Color {
        let v = theme == .dark ? sombre : clair
        return Color(red: Double(v >> 16 & 255) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255)
    }
}

#Preview { Essai() }
