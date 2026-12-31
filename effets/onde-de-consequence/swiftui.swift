import SwiftUI

/// Onde de conséquence (sHADEX)
/// Changer un réglage envoie un front depuis l'interrupteur : seuls les éléments concernés changent, à l'instant de son passage.
///
///     OndeDeConsequence(actif: actif) {
///         Toggle("Réglage", isOn: $actif).sourceDeLOnde()
///         CarteAvant().concerneParLOnde(coin: 17) { CarteApres() }
///         AutreCarte()
///     }
struct OndeDeConsequence<Contenu: View>: View {
    var actif: Bool
    /// coins du panneau qui contient les éléments
    var coin: CGFloat = 28
    var duree: Double = 1 // sx:duree
    var marque: Double = 1 // sx:marque
    var elan: Double = 0.5 // sx:elan
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141) // sx:couleur
    @ViewBuilder var contenu: () -> Contenu

    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var onde = Onde()
    @State private var avant: Date?
    @State private var anime = false
    @State private var veille: Task<Void, Never>?

    var body: some View {
        TimelineView(.animation(paused: !anime)) { instant in
            contenu()
                .environment(\.onde, reglee)
                .environment(\.centreDeLOnde, $onde.centre)
                .background { FrontDOnde(onde: reglee, plein: true).clipShape(RoundedRectangle(cornerRadius: coin)) }
                .onChange(of: instant.date) { _, date in avancer(date) }
        }
        .coordinateSpace(.named("onde"))
        .onGeometryChange(for: CGSize.self) { $0.size } action: { onde.taille = $0 }
        .onChange(of: actif, initial: true) { ancien, vers in if ancien == vers { onde.base = vers } else { lancer(vers) } }
    }

    private var reglee: Onde {
        var o = onde
        (o.duree, o.marque, o.elan) = (duree, marque, calme ? 0 : elan)
        o.ton = theme == .dark ? couleur : couleur.mix(with: Color(red: 0.722, green: 0.329, blue: 0), by: 0.34, in: .device)
        o.lueur = couleur.mix(with: Color(red: 0.847, green: 0.263, blue: 0.122), by: 0.38, in: .device)
        return o
    }

    private func lancer(_ vers: Bool) {
        veille?.cancel()
        if calme {
            // sans mouvement : tout change d'un coup et la marque reste un instant
            (onde.fronts, onde.base, onde.age, onde.fixe) = ([], vers, nil, true)
            veille = Task {
                try? await Task.sleep(for: .seconds(marque))
                if !Task.isCancelled { onde.fixe = false }
            }
            return
        }
        onde.fronts.insert(Front(vers: vers), at: 0)
        onde.age = 0
        if !anime { avant = nil; anime = true }
    }

    private func avancer(_ date: Date) {
        guard anime else { return }
        let dt = avant.map { min(0.034, date.timeIntervalSince($0)) } ?? 1 / 60
        var o = onde
        avant = date
        for i in o.fronts.indices { o.fronts[i].t += dt }
        o.age = (o.age ?? 0) + dt
        while let f = o.fronts.last, f.t >= duree { o.base = f.vers; o.fronts.removeLast() }
        if o.fronts.isEmpty, o.age ?? 0 > duree + marque + 0.45 { o.age = nil; anime = false }
        onde = o
    }
}

extension View {
    /// l'élément d'où part l'onde
    func sourceDeLOnde() -> some View { modifier(SourceDOnde()) }

    /// un élément que le réglage modifie : `apres` remplace la vue au passage de l'onde
    func concerneParLOnde(coin: CGFloat = 17, @ViewBuilder apres: () -> some View) -> some View {
        modifier(ConcerneParLOnde(coin: coin, apres: apres()))
    }
}

/// `t` : âge du front ; `vers` : état qu'il laisse derrière lui
private struct Front { var t = 0.0, vers: Bool }

/// Tout ce qu'un élément doit savoir pour se dessiner à l'instant courant.
private struct Onde {
    var centre = CGPoint.zero, taille = CGSize.zero
    /// fronts du plus récent au plus ancien, état au-delà de tous, âge du dernier départ
    var fronts: [Front] = [], base = false, age: Double?, fixe = false
    var duree = 1.0, marque = 1.0, elan = 0.5, ton = Color.orange, lueur = Color.orange

    var portee: Double {
        6 + [CGPoint.zero, CGPoint(x: taille.width, y: 0), CGPoint(x: 0, y: taille.height), CGPoint(x: taille.width, y: taille.height)]
            .map { hypot($0.x - centre.x, $0.y - centre.y) }.max()!
    }
    func rayon(_ t: Double) -> Double { portee * (1 - pow(1 - min(1, t / duree), 1.55)) }
}

private extension EnvironmentValues {
    @Entry var onde = Onde()
    @Entry var centreDeLOnde: Binding<CGPoint> = .constant(.zero)
}

private struct SourceDOnde: ViewModifier {
    @Environment(\.centreDeLOnde) private var centre
    func body(content: Content) -> some View {
        content.onGeometryChange(for: CGPoint.self) { let c = $0.frame(in: .named("onde")); return CGPoint(x: c.midX, y: c.midY) } action: { centre.wrappedValue = $0 }
    }
}

/// Les fronts, dans un repère décalé de `origine` : ligne fine, et traînée si `plein`.
private struct FrontDOnde: View {
    var onde: Onde, origine = CGPoint.zero, plein = false

    var body: some View {
        Canvas { g, _ in
            let c = CGPoint(x: onde.centre.x - origine.x, y: onde.centre.y - origine.y), portee = onde.portee, trait = max(1.4, portee * 0.0045)
            for f in onde.fronts {
                let r = onde.rayon(f.t), u = r / portee, force = min(1, u * 12) * (1 - pow(max(0, (u - 0.55) / 0.45), 1.4) * 0.95)
                func disque(_ r: Double) -> Path { Path(ellipseIn: CGRect(x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r)) }
                if plein {
                    let trainee = Gradient(stops: [.init(color: onde.lueur.opacity(0), location: 0.68), .init(color: onde.lueur.opacity(0.216 * force), location: 1)])
                    g.fill(disque(r), with: .radialGradient(trainee, center: c, startRadius: 0, endRadius: max(1, r)))
                }
                g.stroke(disque(max(0, r - trait / 2)), with: .color(onde.ton.opacity(force)), lineWidth: trait)
            }
        }
        .allowsHitTesting(false).accessibilityHidden(true)
    }
}

private struct ConcerneParLOnde<Apres: View>: ViewModifier {
    var coin: CGFloat, apres: Apres
    @Environment(\.onde) private var onde
    @State private var cadre = CGRect.zero

    func body(content: Content) -> some View {
        let forme = RoundedRectangle(cornerRadius: coin), (marque, bosse) = passage
        let cx = onde.centre.x - cadre.minX, cy = onde.centre.y - cadre.minY, n = max(1, hypot(cx, cy)), pousse = bosse * cadre.width * 0.03
        content
            .overlay { apres.mask { bandes }.allowsHitTesting(false) }
            .background { forme.fill(onde.ton.opacity(0.34)).blur(radius: 9).opacity(marque) }
            .overlay { forme.stroke(onde.ton, lineWidth: 1.5).padding(-0.75).opacity(marque) }
            .scaleEffect(1 + bosse * 0.05)
            .offset(x: (cadre.width / 2 - cx) / n * pousse, y: -cy / n * pousse)
            .overlay { FrontDOnde(onde: onde, origine: cadre.origin).clipShape(forme) }
            .onGeometryChange(for: CGRect.self) { $0.frame(in: .named("onde")) } action: { cadre = $0 }
    }

    /// de part et d'autre de chaque front, l'état qu'il laisse : le plus récent l'emporte
    private var bandes: some View {
        Canvas { g, taille in
            if onde.base { g.fill(Path(CGRect(origin: .zero, size: taille)), with: .color(.black)) }
            for f in onde.fronts.reversed() {
                let r = onde.rayon(f.t), c = CGPoint(x: onde.centre.x - cadre.minX, y: onde.centre.y - cadre.minY)
                g.blendMode = f.vers ? .normal : .clear
                g.fill(Path(ellipseIn: CGRect(x: c.x - r, y: c.y - r, width: 2 * r, height: 2 * r)), with: .color(.black))
            }
        }
    }

    /// marque (monte pendant la traversée, tient, puis s'efface) et élan au passage
    private var passage: (Double, Double) {
        guard let age = onde.age else { return (onde.fixe ? 1 : 0, 0) }
        let c = onde.centre, r = onde.rayon(age), portee = onde.portee
        let proche = hypot(max(cadre.minX - c.x, 0, c.x - cadre.maxX), max(cadre.minY - c.y, 0, c.y - cadre.maxY))
        let loin = max(proche + 1, hypot(max(abs(cadre.minX - c.x), abs(cadre.maxX - c.x)), max(abs(cadre.minY - c.y), abs(cadre.maxY - c.y))))
        func doux(_ u: Double) -> Double { let u = min(1, max(0, u)); return u * u * (3 - 2 * u) }
        let bosse = sin(min(1, max(0, (r - proche) / (loin - proche + portee * 0.16))) * .pi) * onde.elan
        guard r >= loin else { return (doux((r - proche) / (loin - proche)), bosse) }
        let depuis = age - onde.duree * (1 - pow(1 - loin / portee, 1 / 1.55))
        return (doux(1 - (depuis - onde.marque) / 0.45), bosse)
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var actif = false

    var body: some View {
        OndeDeConsequence(actif: actif) {
            Grid(horizontalSpacing: 17, verticalSpacing: 17) {
                GridRow {
                    interrupteur.sourceDeLOnde()
                    carte { EssaiTraits(parts: [0.78, 0.54]) }
                    carte { EssaiJauge(part: 0.28) }.concerneParLOnde { carte(true) { EssaiJauge(part: 0.8) } }
                }
                GridRow {
                    carte { HStack(spacing: 14) { EssaiPoint(); EssaiTraits(parts: [1]) } }
                    carte { EssaiBarres(parts: [0.3, 0.46, 0.24, 0.38]) }.concerneParLOnde { carte(true) { EssaiBarres(parts: [0.58, 1, 0.72, 0.88]) } }
                    carte { EssaiGrille() }
                }
                GridRow {
                    carte { HStack(spacing: 14) { EssaiTraits(parts: [1]); EssaiPoint() } }
                    carte { Image(systemName: "minus") }.concerneParLOnde { carte(true) { Image(systemName: "checkmark").fontWeight(.semibold) } }
                    carte { EssaiTraits(parts: [0.52, 0.8]) }
                }
            }
            .padding(24)
        }
        .background(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: RoundedRectangle(cornerRadius: 28))
        .overlay { RoundedRectangle(cornerRadius: 28).strokeBorder(.primary.opacity(0.1)).allowsHitTesting(false) }
        .fixedSize()
    }

    private var ambre: Color { theme == .dark ? Color(red: 0.984, green: 0.749, blue: 0.141) : Color(red: 0.894, green: 0.608, blue: 0.094) }

    private var interrupteur: some View {
        Button { actif.toggle() } label: {
            Capsule(style: .circular).fill(actif ? AnyShapeStyle(ambre) : AnyShapeStyle(.primary.opacity(0.2))).frame(width: 88, height: 52)
                .overlay(alignment: actif ? .trailing : .leading) { Circle().fill(Color(red: 0.98, green: 0.95, blue: 0.89)).shadow(radius: 1.5, y: 1).padding(6) }
                .animation(.spring(duration: 0.22, bounce: 0.2), value: actif)
        }
        .buttonStyle(.plain).frame(width: 126, height: 78)
        .accessibilityLabel("Réglage").accessibilityAddTraits(actif ? .isSelected : [])
    }

    private func carte(_ apres: Bool = false, @ViewBuilder _ contenu: () -> some View) -> some View {
        let fond = theme == .dark ? Color(red: 0.173, green: 0.173, blue: 0.192) : Color(red: 0.882, green: 0.839, blue: 0.741)
        return contenu().font(.system(size: 26)).foregroundStyle(apres ? AnyShapeStyle(ambre) : AnyShapeStyle(.secondary))
            .padding(.horizontal, 23).frame(width: 126, height: 78)
            .background(apres ? fond.mix(with: Color(red: 0.93, green: 0.57, blue: 0.13), by: theme == .dark ? 0.22 : 0.24, in: .device) : fond, in: RoundedRectangle(cornerRadius: 17))
    }
}

private struct EssaiTraits: View {
    var parts: [Double]
    var body: some View {
        VStack(alignment: .leading, spacing: 11) {
            ForEach(parts, id: \.self) { p in Capsule().opacity(0.45).frame(height: 8).scaleEffect(x: p, anchor: .leading) }
        }
    }
}
private struct EssaiPoint: View { var body: some View { Circle().opacity(0.45).frame(width: 25, height: 25) } }
private struct EssaiJauge: View {
    var part: Double
    var body: some View { Capsule().opacity(0.22).frame(height: 12).overlay(alignment: .leading) { Capsule().frame(width: 80 * part) } }
}
private struct EssaiBarres: View {
    var parts: [Double]
    var body: some View {
        HStack(alignment: .bottom, spacing: 9) { ForEach(parts, id: \.self) { RoundedRectangle(cornerRadius: 4).frame(width: 12, height: 40 * $0) } }.frame(height: 40, alignment: .bottom)
    }
}
private struct EssaiGrille: View {
    var body: some View {
        VStack(spacing: 10) { ForEach(0..<2) { _ in HStack(spacing: 17) { ForEach(0..<3) { _ in RoundedRectangle(cornerRadius: 4).opacity(0.45).frame(width: 14, height: 14) } } } }
    }
}

#Preview { Essai() }
