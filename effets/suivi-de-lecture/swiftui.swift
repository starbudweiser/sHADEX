import SwiftUI

/// Suivi de lecture (sHADEX)
/// La ligne lue se met en avant et un repère de progression suit le défilement.
/// Le point de lecture descend avec la progression : la première et la dernière ligne sont donc atteintes.
struct SuiviDeLecture<Contenu: View>: View {
    var attenuation: Double = 0.5 // sx:attenuation
    var epaisseur: Double = 3 // sx:epaisseur
    var duree: Double = 0.24 // sx:duree/1000
    var accent = Color(red: 0.984, green: 0.749, blue: 0.141)
    /// Position de défilement, pour aller à un endroit précis.
    @Binding var position: ScrollPosition
    /// Chaque vue reçue est une ligne : un Text, un paragraphe, un ForEach…
    @ViewBuilder var contenu: Contenu

    @State private var lecture = Lecture()

    init(position: Binding<ScrollPosition>, @ViewBuilder contenu: () -> Contenu) {
        _position = position
        self.contenu = contenu()
    }

    var body: some View {
        HStack(spacing: 4) {
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    Group(subviews: contenu) { lignes in
                        ForEach(Array(lignes.enumerated()), id: \.element.id) { rang, ligne in
                            LigneLue(rang: rang, reste: 1 - attenuation, duree: duree, lecture: lecture) { ligne }
                                .onGeometryChange(for: Double.self) { $0.frame(in: .named(Lecture.espace)).maxY } action: { bas in
                                    lecture.bas[rang] = bas
                                    lecture.chercher()
                                }
                        }
                        .onChange(of: lignes.count, initial: true) { lecture.nombre = lignes.count; lecture.chercher() }
                    }
                }
                .coordinateSpace(.named(Lecture.espace))
            }
            .scrollIndicators(.hidden)
            .scrollPosition($position)
            .onScrollGeometryChange(for: ScrollGeometry.self, of: { $0 }) { _, g in lecture.suivre(g) }
            RepereDeLecture(lecture: lecture, accent: accent).frame(width: epaisseur)
        }
    }
}

/// Une ligne : fond léger et pleine opacité quand on la lit.
private struct LigneLue<Ligne: View>: View {
    let rang: Int
    let reste: Double
    let duree: Double
    let lecture: Lecture
    @ViewBuilder let ligne: Ligne
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let lue = lecture.lue == rang
        ligne
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(.primary.opacity(lue ? 0.08 : 0), in: .rect(cornerRadius: 6))
            .opacity(lue ? 1 : reste)
            .animation(calme ? nil : .timingCurve(0.25, 0.1, 0.25, 1, duration: duree), value: lue)
    }
}

/// Le rail et sa partie pleine.
private struct RepereDeLecture: View {
    let lecture: Lecture
    let accent: Color

    var body: some View {
        Capsule().fill(.primary.opacity(0.08))
            .overlay { Rectangle().fill(accent).scaleEffect(y: lecture.progres, anchor: .top) }
            .clipShape(.capsule)
            .allowsHitTesting(false)
            .accessibilityHidden(true)
    }
}

/// Mesures partagées : seules les lignes concernées se redessinent.
@MainActor @Observable private final class Lecture {
    nonisolated static let espace = "shadex.lecture"
    private(set) var lue = 0
    private(set) var progres = 0.0
    @ObservationIgnored var bas: [Int: Double] = [:]
    @ObservationIgnored var nombre = 0
    @ObservationIgnored private var point = 0.0

    func suivre(_ g: ScrollGeometry) {
        let haut = g.contentOffset.y + g.contentInsets.top
        let course = g.contentSize.height + g.contentInsets.top + g.contentInsets.bottom - g.containerSize.height
        progres = course > 0 ? min(1, max(0, haut / course)) : 0
        point = haut + g.containerSize.height * progres
        chercher()
    }

    func chercher() {
        let trouvee = (0..<nombre).first { (bas[$0] ?? 0) > point } ?? max(0, nombre - 1)
        if trouvee != lue { lue = trouvee }
    }
}

// MARK: - Essai

struct Essai: View {
    /// 14 lignes de 38 points dans une zone de 300 : la course fait 232 points.
    @State private var position = ScrollPosition(y: 232 * 0.4)
    @State private var haut = 232 * 0.4
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    private let lignes = ["La marée se retire vers six heures.", "Le sable garde la trace des oiseaux.", "Deux barques attendent près du quai.", "On entend le vent dans les filets.", "Un chien traverse la plage en courant.", "Les volets du café s'ouvrent enfin.", "Quelqu'un balaie devant la porte.", "Le premier bateau rentre au port.", "Les caisses passent de main en main.", "Il reste du givre sur les cordages.", "Une cloche sonne la demie.", "Le marché s'installe sous les arbres.", "Le pain sort du four, encore chaud.", "La journée peut commencer."]

    var body: some View {
        SuiviDeLecture(position: $position) {
            ForEach(lignes, id: \.self) { Text($0).lineLimit(1).frame(height: 38).padding(.horizontal, 14) }
        }
        .frame(height: 300)
        .padding(.init(top: 14, leading: 14, bottom: 14, trailing: 17))
        .background(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: .rect(cornerRadius: 12))
        .overlay(RoundedRectangle(cornerRadius: 12).strokeBorder(.primary.opacity(0.1)))
        .frame(width: 440)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        .onTapGesture {
            // un clic avance d'un tiers, puis revient en haut
            haut = haut >= 230 ? 0 : min(232, haut + 232 * 0.3)
            withAnimation(calme ? nil : .easeInOut(duration: 0.35)) { position.scrollTo(y: haut) }
        }
    }
}

#Preview { Essai() }
