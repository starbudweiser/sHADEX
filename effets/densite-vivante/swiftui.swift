import SwiftUI

/// Densité vivante (sHADEX)
/// La liste se resserre quand on défile vite, pour balayer, et s'aère là où l'on ralentit.
/// L'élément sous le regard (pointeur, sinon le haut du milieu) ne bouge pas. Jusqu'à quelques centaines de lignes.
struct ListeADensiteVivante<Donnees: RandomAccessCollection, Ligne: View>: View where Donnees.Element: Identifiable {
    let donnees: Donnees
    /// Hauteur confortable d'une ligne.
    let hauteur: Double
    @Binding var position: ScrollPosition
    var serrage: Double = 0.45 // sx:serrage
    var seuil: Double = 600 // sx:seuil
    var portee: Double = 0.55 // sx:portee
    var retour: Double = 0.55 // sx:retour
    var accent = Color(red: 0.984, green: 0.749, blue: 0.141)
    @ViewBuilder var ligne: (Donnees.Element) -> Ligne

    @State private var densite = Densite()
    @Environment(\.accessibilityReduceMotion) private var calme

    init(_ donnees: Donnees, hauteur: Double, position: Binding<ScrollPosition>, @ViewBuilder ligne: @escaping (Donnees.Element) -> Ligne) {
        self.donnees = donnees
        self.hauteur = hauteur
        _position = position
        self.ligne = ligne
    }

    var body: some View {
        ScrollView {
            VStack(spacing: 0) {
                ForEach(Array(donnees.enumerated()), id: \.element.id) { rang, element in
                    LigneDense(rang: rang, pleine: hauteur, accent: accent, densite: densite) { ligne(element) }
                }
            }
        }
        .scrollPosition($position)
        .onScrollGeometryChange(for: ScrollGeometry.self, of: { $0 }) { _, g in if !calme { densite.suivre(g) } }
        .onScrollPhaseChange { _, phase in densite.libre = phase == .idle }
        .onContinuousHover { if case .active(let p) = $0 { densite.pointeur = p.y } else { densite.pointeur = nil } }
        .background {
            // l'horloge ne tourne que pendant le défilement et le retour au calme
            TimelineView(.animation(paused: !densite.enMarche)) { temps in
                Color.clear.onChange(of: temps.date) {
                    let r = Densite.Reglages(nombre: donnees.count, pleine: hauteur, serrage: serrage, seuil: seuil, portee: portee, retour: retour)
                    if let y = densite.avancer(temps.date, r) { position.scrollTo(y: y) }
                }
            }
        }
    }
}

extension View {
    /// Dans une ligne : ce qui s'efface et se replie quand elle se resserre.
    func detailDense() -> some View { modifier(DetailDense()) }
}

/// Une ligne garde sa place dans le défilement ; seuls son dessin et sa hauteur visible changent.
private struct LigneDense<Ligne: View>: View {
    let rang: Int
    let pleine: Double
    let accent: Color
    let densite: Densite
    @ViewBuilder let ligne: Ligne

    var body: some View {
        let pose = rang < densite.poses.count ? densite.poses[rang] : Densite.Pose(hauteur: pleine)
        ligne
            .environment(\.resserrement, pose.serre)
            .frame(maxWidth: .infinity, alignment: .leading)
            .frame(height: pose.hauteur)
            .clipped()
            .overlay(alignment: .leading) { Rectangle().fill(accent).frame(width: 3).opacity(densite.repere == rang ? min(1, densite.c * 2.5) : 0) }
            .frame(height: pleine, alignment: .top)
            .offset(y: pose.decalage)
    }
}

private extension EnvironmentValues {
    /// 0 : ligne aérée ; 1 : ligne serrée.
    @Entry var resserrement = 0.0
}

private struct DetailDense: ViewModifier {
    @Environment(\.resserrement) private var s

    func body(content: Content) -> some View {
        Repli(part: 1 - s) { content }.opacity(1 - s * 1.6)
    }

    struct Repli: Layout {
        let part: Double

        func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
            let t = subviews[0].sizeThatFits(proposal)
            return CGSize(width: t.width, height: t.height * part)
        }

        func placeSubviews(in cadre: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
            subviews[0].place(at: cadre.origin, proposal: proposal)
        }
    }
}

/// Vitesse, densité et ancre. « defile » est la position dans la liste resserrée ; elle rejoint
/// la position réelle de la ScrollView quand tout est arrêté, pour ne jamais gêner l'élan.
@MainActor @Observable private final class Densite {
    struct Reglages { let nombre: Int; let pleine, serrage, seuil, portee, retour: Double }
    struct Pose { var hauteur: Double; var decalage = 0.0; var serre = 0.0 }

    private(set) var poses: [Pose] = []
    private(set) var c = 0.0
    private(set) var repere: Int?
    private(set) var enMarche = false
    @ObservationIgnored var pointeur: Double?
    @ObservationIgnored var libre = true
    @ObservationIgnored private var reel = 0.0
    @ObservationIgnored private var dernier = 0.0
    @ObservationIgnored private var defile = 0.0
    @ObservationIgnored private var cale = 0.0
    @ObservationIgnored private var vue = 0.0
    @ObservationIgnored private var vitesse = 0.0
    @ObservationIgnored private var immobile = 0.0
    @ObservationIgnored private var avant: Date?
    @ObservationIgnored private var naissance: Date?
    @ObservationIgnored private var ancre = (rang: 0, part: 0.0, y: 0.0)

    func suivre(_ g: ScrollGeometry) {
        vue = g.containerSize.height
        let course = max(0, g.contentSize.height + g.contentInsets.top + g.contentInsets.bottom - vue)
        reel = min(course, max(0, g.contentOffset.y + g.contentInsets.top))
        if enMarche || abs(reel - dernier) <= 0.6 { return }
        let debut = naissance ?? .now
        naissance = debut
        // la mise en place de départ et un saut de plus d'une page ne sont pas des défilements
        if abs(reel - dernier) > vue || Date.now.timeIntervalSince(debut) < 0.3 { dernier = reel } else { (enMarche, avant, immobile, defile) = (true, nil, 0, dernier) }
    }

    /// Une image. Rend la position à donner à la ScrollView une fois le calme revenu.
    func avancer(_ date: Date, _ r: Reglages) -> Double? {
        guard enMarche, r.nombre > 0 else { return nil }
        if poses.count != r.nombre { poses = Array(repeating: Pose(hauteur: r.pleine), count: r.nombre) }
        let dt = avant.map { min(0.05, max(0.008, date.timeIntervalSince($0))) } ?? 1 / 60
        avant = date
        let delta = reel - dernier
        dernier = reel
        defile += delta
        // la vitesse est lissée ; les trous entre deux crans de molette ne comptent pas comme un arrêt
        let bouge = abs(delta) > 0.6
        let ecoule = bouge ? dt + min(0.09, immobile) : dt
        if bouge { immobile = 0; viser(r) } else { immobile += dt }
        if bouge || immobile > 0.09 { vitesse += ((bouge ? abs(delta) / ecoule : 0) - vitesse) * (1 - exp(-ecoule / 0.08)) }
        let voulue = min(1, max(0, (vitesse - r.seuil) / (r.seuil * 1.8)))
        c = voulue > c ? c + (voulue - c) * (1 - exp(-dt / 0.11)) : max(voulue, c - dt / r.retour)
        if c < 0.001 { c = 0 }
        disposer(r)
        guard c == 0, immobile >= 0.2, libre else { return nil }
        for i in poses.indices { poses[i].decalage = 0 }
        (enMarche, vitesse, repere) = (false, 0, nil)
        (dernier, reel) = (defile, defile)
        return defile
    }

    /// Ligne sous le regard ; aux extrémités, on s'accroche au bord pour ne pas ouvrir de vide.
    private func viser(_ r: Reglages) {
        let total = poses.reduce(0) { $0 + $1.hauteur }
        defile = min(max(0, total + cale - vue), max(0, defile))
        let regard = defile < 1 ? 0 : defile > total + cale - vue - 1 ? vue - 1 : pointeur ?? vue * 0.4
        let y = defile + regard - cale
        var (i, s) = (0, 0.0)
        while i < r.nombre - 1 && s + poses[i].hauteur <= y { s += poses[i].hauteur; i += 1 }
        ancre = (i, min(1, max(0, (y - s) / poses[i].hauteur)), regard)
        repere = i
    }

    /// Répartit la densité autour de l'ancre, puis replace l'ancre exactement au même endroit.
    private func disposer(_ r: Reglages) {
        let centre = poses[..<ancre.rang].reduce(0) { $0 + $1.hauteur } + ancre.part * poses[ancre.rang].hauteur
        let rayon = max(1, vue * r.portee)
        var (y, sommets, total) = (0.0, [Double](), 0.0)
        for i in poses.indices {
            let proche = min(1, max(0, 1 - abs(y + poses[i].hauteur / 2 - centre) / rayon))
            y += poses[i].hauteur
            poses[i].serre = min(1, max(0, c * 2.4 - 1.4 * proche * proche * (3 - 2 * proche)))
            poses[i].hauteur = r.pleine * (1 - poses[i].serre * (1 - r.serrage))
            sommets.append(total)
            total += poses[i].hauteur
        }
        let voulu = sommets[ancre.rang] + ancre.part * poses[ancre.rang].hauteur - ancre.y
        cale = c > 0 ? max(0, -voulu) : 0
        defile = c > 0 ? voulu + cale : min(max(0, total - vue), max(0, voulu))
        for i in poses.indices { poses[i].decalage = sommets[i] + cale - defile - (Double(i) * r.pleine - reel) }
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var position = ScrollPosition(y: 62 * 4)
    @State private var trajet: Task<Void, Never>?
    @Environment(\.colorScheme) private var theme

    private let courrier = (0..<70).map { EssaiMessage(id: $0) }

    var body: some View {
        ListeADensiteVivante(courrier, hauteur: 62, position: $position) { message in
            HStack(spacing: 16) {
                Circle().fill(.secondary).frame(width: 11, height: 11).opacity([1, 0.55, 0.4, 0.75][message.id % 4])
                VStack(alignment: .leading, spacing: 0) {
                    Text(message.nom).font(.headline)
                    Text(message.objet).font(.subheadline).foregroundStyle(.secondary).padding(.top, 3).detailDense()
                }
                Spacer(minLength: 0)
            }
            .lineLimit(1)
            .padding(.horizontal, 22)
            .frame(maxHeight: .infinity)
            .overlay(alignment: .bottom) { Rectangle().fill(.primary.opacity(0.1)).frame(height: 1) }
        }
        .frame(width: 420, height: 344)
        .background(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89))
        .clipShape(.rect(cornerRadius: 20))
        .overlay(RoundedRectangle(cornerRadius: 20).strokeBorder(.primary.opacity(0.1)))
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        .onTapGesture(perform: parcourir)
    }

    /// Un clic lance un défilement avec élan, puis un long freinage.
    private func parcourir() {
        trajet?.cancel()
        trajet = Task {
            let debut = Date.now
            var p = 0.0
            while p < 1 && !Task.isCancelled {
                p = min(1, Date.now.timeIntervalSince(debut) / 2.1)
                let e = p < 0.3 ? pow(p / 0.3, 2) * 0.36 : 1 - 0.64 * pow((1 - p) / 0.7, 2.4)
                position.scrollTo(y: 62 * (4 + 20 * e))
                try? await Task.sleep(for: .milliseconds(8))
            }
        }
    }
}

private struct EssaiMessage: Identifiable {
    let id: Int
    var nom: String { ["Nadia Ferrand", "Atelier Brume", "Hugo Mercier", "Librairie du Port", "Salomé Vidal", "Club de voile", "Inès Carpentier"][id % 7] }
    var objet: String { ["Photos du chantier de mardi", "Votre commande est prête", "Une question sur le devis", "Le livre est arrivé", "On garde la date du 12 ?"][id % 5] }
}

#Preview { Essai() }
