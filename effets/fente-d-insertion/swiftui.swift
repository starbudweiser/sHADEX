import SwiftUI

/// Fente d'insertion (sHADEX)
/// Entre deux lignes, une fente s'entrouvre et laisse passer de la lumière ; au clic, la ligne neuve en sort.
struct FenteDInsertion<Donnee: Identifiable, Ligne: View>: View {
    var elements: [Donnee]
    var espacement: CGFloat = 5.6
    var arrondi: CGFloat = 12
    /// Reçoit la place de la nouvelle ligne : à l'appli de l'ajouter à `elements`.
    var inserer: (Int) -> Void
    var ecart: Double = 18 // sx:ecart
    var zone: Double = 14 // sx:zone
    var lumiere: Double = 0.9 // sx:lumiere
    var duree: Double = 0.52 // sx:duree/1000
    var accent = Color(red: 0.984, green: 0.749, blue: 0.141)
    @ViewBuilder var ligne: (Donnee) -> Ligne

    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var fentes: [Donnee.ID: Fente] = [:] // l'interstice au-dessus de chaque ligne
    @State private var hauteurs: [Donnee.ID: CGFloat] = [:]
    @State private var visee: Donnee.ID?
    @State private var neuve: Naissance?
    @State private var bouge = false

    var body: some View {
        TimelineView(.animation(paused: !bouge)) { temps in
            VStack(spacing: 0) {
                ForEach(Array(elements.enumerated()), id: \.element.id) { i, element in
                    let id = element.id
                    if i > 0 {
                        Button { inserer(i) } label: {
                            LumiereDeFente(fente: fentes[id] ?? Fente(), ecart: ecart, lumiere: lumiere, accent: accent)
                                .contentShape(Rectangle().inset(by: -zone / 3))
                        }
                        .buttonStyle(.plain)
                        .frame(height: interstice(i))
                        .zIndex(2)
                        .accessibilityLabel("Insérer ici")
                    }
                    let vue = ligne(element).onGeometryChange(for: CGFloat.self) { $0.size.height } action: { hauteurs[id] = $0 }
                    if let n = neuve, n.id == id {
                        let vu = n.visible(hauteurs[id] ?? 0, espacement, ecart)
                        // la ligne neuve n'est visible que dans l'espace déjà ouvert, encore chaude de la fente
                        vue.fixedSize(horizontal: false, vertical: true)
                            .overlay { TeinteFente(accent: accent).tiede.opacity(n.chaleur).allowsHitTesting(false) }
                            .frame(height: vu).clipShape(.rect(cornerRadius: min(vu / 2, arrondi)))
                    } else { vue }
                }
            }
            .padding(.vertical, -debord / 2) // l'ouverture ne change pas la hauteur de la liste
            .onChange(of: temps.date) { avant, apres in
                let dt = apres.timeIntervalSince(avant)
                avancer(dt > 0.1 ? 1 / 60 : dt)
            }
        }
        .onContinuousHover { if case .active(let p) = $0 { viser(cible(p.y)) } else { viser(nil) } }
        .onChange(of: elements.map(\.id)) { naitre($0, $1) }
    }

    /// Hauteur de l'interstice au-dessus de la ligne `i` ; la fente s'arrête au bord visible de la ligne qui sort.
    private func interstice(_ i: Int) -> CGFloat {
        if let n = neuve, elements[i].id == n.id || elements[i - 1].id == n.id {
            let h = hauteurs[n.id] ?? 0
            return (n.espace(h, espacement, ecart) - n.visible(h, espacement, ecart)) / 2
        }
        return espacement + max(-espacement, (fentes[elements[i].id]?.o ?? 0) * ecart)
    }
    private var debord: CGFloat { fentes.values.reduce(0) { $0 + $1.o * ecart } + (neuve.map { $0.ouverture * ecart * (1 - $0.q) } ?? 0) }

    /// L'interstice le plus proche du curseur, s'il en est assez près.
    private func cible(_ y: CGFloat) -> Donnee.ID? {
        guard neuve == nil else { return nil }
        var bas = 0.0, mieux: (Donnee.ID, Double)?
        for (i, e) in elements.enumerated() {
            let d = abs(y - (bas - espacement / 2))
            if i > 0, d < zone + (e.id == visee ? ecart / 2 : 0), d < mieux?.1 ?? .infinity { mieux = (e.id, d) }
            bas += (hauteurs[e.id] ?? 0) + espacement
        }
        return mieux?.0
    }
    private func viser(_ id: Donnee.ID?) {
        guard id != visee else { return }
        visee = id
        if calme { fentes = id.map { [$0: Fente(l: 1)] } ?? [:] } else { bouge = true } // sans mouvement, la fente s'éclaire seulement
    }

    private func naitre(_ avant: [Donnee.ID], _ apres: [Donnee.ID]) {
        let ajoutees = apres.filter { !avant.contains($0) }
        defer { visee = nil }
        guard !calme, ajoutees.count == 1, let k = apres.firstIndex(of: ajoutees[0]), k > 0, k < apres.count - 1 else {
            fentes = [:]
            neuve = nil
            return
        }
        // la ligne sort de l'interstice qui était au-dessus de sa suivante
        let source = fentes[apres[k + 1]] ?? Fente()
        neuve = Naissance(id: apres[k], ouverture: source.o)
        fentes = [apres[k]: Fente(l: max(source.l, 0.9)), apres[k + 1]: Fente(l: max(source.l, 0.9))]
        bouge = true
    }

    private func avancer(_ dt: Double) {
        var actif = false
        if let n = neuve, hauteurs[n.id] != nil {
            neuve?.a = min(1, n.a + dt / duree)
            actif = true
            if n.a >= 1 { neuve = nil }
        }
        for id in Set(fentes.keys).union(visee.map { [$0] } ?? []) {
            var f = fentes[id] ?? Fente()
            let but = id == visee && neuve == nil ? 1.0 : 0
            for _ in 0..<3 { f.v += ((but - f.o) * 340 - f.v * 31) * dt / 3; f.o += f.v * dt / 3 }
            let lum = neuve.map { 1 - doux($0.a * 1.5 - 0.5) } ?? but
            f.l += (lum - f.l) * (1 - exp(-dt / (lum > f.l ? 0.07 : 0.1)))
            if abs(but - f.o) > 0.002 || abs(f.v) > 0.01 || abs(lum - f.l) > 0.004 { actif = true } else { f = Fente(o: but, l: lum) }
            fentes[id] = but == 0 && f.l == 0 && f.o == 0 ? nil : f
        }
        bouge = actif
    }

    /// La ligne qui sort de la fente : tout découle de son avancement `a`, de 0 à 1.
    private struct Naissance {
        var id: Donnee.ID, ouverture: Double, a = 0.0
        var q: Double { doux(a) }
        var chaleur: Double { 1 - doux(a * 1.15 - 0.15) }
        func espace(_ h: Double, _ jeu: Double, _ ecart: Double) -> Double { let de = jeu + ouverture * ecart; return de + (h + 2 * jeu - de) * q }
        func visible(_ h: Double, _ jeu: Double, _ ecart: Double) -> Double {
            min(h, max(0, espace(h, jeu, ecart) - 2 * jeu - (1 - min(1, a * 3)) * ecart * 0.7))
        }
    }
}

/// Une fente : ouverture, vitesse, lumière.
private struct Fente { var o = 0.0, v = 0.0, l = 0.0 }

private func doux(_ t: Double) -> Double { let a = max(0, min(1, t)); return a * a * (3 - 2 * a) }

/// La lumière qui sort de la fente et rase les tranches des lignes voisines.
private struct LumiereDeFente: View {
    var fente: Fente, ecart: Double, lumiere: Double, accent: Color
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let t = TeinteFente(accent: accent), sombre = theme == .dark
        let ombre = sombre ? Color(red: 0.102, green: 0.059, blue: 0.027) : Color(red: 0.925, green: 0.89, blue: 0.816)
        let lampe = sombre ? t.lampe.mix(with: Color(red: 1, green: 0.902, blue: 0.761), by: 0.26, in: .device) : t.lampe
        let bande = ombre.mix(with: lampe, by: sombre ? 0.54 : 0.46, in: .device), mur = ombre.mix(with: lampe, by: sombre ? 0.38 : 0.6, in: .device)
        let rase = Gradient(stops: [(1, 0), (0.42, 0.32), (0.12, 0.66), (0, 1)].map { .init(color: lampe.opacity((sombre ? 0.46 : 0.4) * $0.0), location: $0.1) })
        LinearGradient(stops: [.init(color: mur, location: 0), .init(color: bande, location: 0.38), .init(color: bande, location: 0.62), .init(color: mur, location: 1)], startPoint: .top, endPoint: .bottom)
            .overlay(alignment: .top) { LinearGradient(gradient: rase, startPoint: .bottom, endPoint: .top).frame(height: ecart * 0.6).offset(y: -ecart * 0.6).opacity(lumiere) }
            .overlay(alignment: .bottom) { LinearGradient(gradient: rase, startPoint: .top, endPoint: .bottom).frame(height: ecart * 0.6).offset(y: ecart * 0.6).opacity(lumiere) }
            .mask { LinearGradient(gradient: TeinteFente.bouts, startPoint: .leading, endPoint: .trailing).padding(.vertical, -ecart) }
            .overlay {
                Path { p in
                    for (a, b) in [(CGPoint(x: 0.5, y: 0.1), CGPoint(x: 0.5, y: 0.9)), (CGPoint(x: 0.1, y: 0.5), CGPoint(x: 0.9, y: 0.5))] { p.move(to: a); p.addLine(to: b) }
                }
                .applying(.init(scaleX: ecart * 0.89, y: ecart * 0.89))
                .stroke(sombre ? Color(red: 1, green: 0.953, blue: 0.855) : Color(red: 0.227, green: 0.133, blue: 0.024), style: .init(lineWidth: ecart * 0.11, lineCap: .round))
                .frame(width: ecart * 0.89, height: ecart * 0.89)
                .opacity(doux((fente.o - 0.45) / 0.45))
            }
            .opacity(fente.l < 0.004 ? 0 : min(1, fente.l * 1.15))
    }
}

private struct TeinteFente {
    var accent: Color
    var lampe: Color { accent.mix(with: Color(red: 1, green: 0.55, blue: 0.25), by: 0.42, in: .device) }
    var tiede: LinearGradient {
        let c = lampe.opacity(0.3)
        return LinearGradient(stops: [.init(color: .clear, location: 0), .init(color: c, location: 0.18), .init(color: c, location: 0.82), .init(color: .clear, location: 1)], startPoint: .leading, endPoint: .trailing)
    }
    /// Les bouts s'éteignent en douceur.
    static let bouts: Gradient = {
        let demi: [(Double, Double)] = [(0, 0.01), (0.2, 0.04), (0.45, 0.075), (0.72, 0.115), (0.92, 0.16), (1, 0.21)]
        return Gradient(stops: (demi + demi.reversed().map { ($0.0, 1 - $0.1) }).map { .init(color: .black.opacity($0.0), location: $0.1) })
    }()
}

// MARK: - Essai

private struct EssaiBloc: Identifiable { let id: Int, a: CGFloat, b: CGFloat }

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var blocs = [EssaiBloc(id: 0, a: 0.46, b: 0.3), EssaiBloc(id: 1, a: 0.62, b: 0.38), EssaiBloc(id: 2, a: 0.38, b: 0.26), EssaiBloc(id: 3, a: 0.54, b: 0.34)]

    var body: some View {
        FenteDInsertion(elements: blocs) { place in
            if blocs.count < 6 { blocs.insert(EssaiBloc(id: blocs.count, a: blocs[place - 1].a, b: blocs[place - 1].b), at: place) }
        } ligne: { bloc in
            HStack(spacing: 20) {
                RoundedRectangle(cornerRadius: 5.7).frame(width: 18, height: 18).opacity(0.55)
                VStack(alignment: .leading, spacing: 7) {
                    Capsule().frame(width: 330 * bloc.a, height: 7).opacity(0.6)
                    Capsule().frame(width: 330 * bloc.b, height: 6).opacity(0.3)
                }
                Spacer(minLength: 0)
            }
            .foregroundStyle(teinte(0xA29C90, 0x5C533D))
            .padding(.horizontal, 22).frame(height: 52)
            .background {
                RoundedRectangle(cornerRadius: 12).fill(teinte(0x141417, 0xD4CCBA)).offset(y: 2.6) // la tranche
                RoundedRectangle(cornerRadius: 12).fill(teinte(0x232327, 0xF7F1E3).shadow(.inner(color: .white.opacity(theme == .dark ? 0.07 : 1), radius: 0, y: 1)))
            }
            .accessibilityElement().accessibilityLabel("Bloc \(bloc.id + 1)")
        }
        .frame(width: 430)
    }

    private func teinte(_ sombre: Int, _ clair: Int) -> Color {
        let v = theme == .dark ? sombre : clair
        return Color(red: Double(v >> 16 & 255) / 255, green: Double(v >> 8 & 255) / 255, blue: Double(v & 255) / 255)
    }
}

#Preview { Essai() }
