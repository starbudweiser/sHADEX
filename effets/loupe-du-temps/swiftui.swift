import SwiftUI

/// Loupe du temps (sHADEX)
/// Une loupe ronde montre, au même endroit, ce que l'écran affichait avant : deux calques alignés, le second découpé en disque.
// Marquer les valeurs des deux calques avec `.valeurComparee(_:_:)` : celles qui ont changé reçoivent un liseré.
struct LoupeDuTemps<Maintenant: View, Avant: View>: View {
    @Binding var position: UnitPoint // centre de la loupe
    var etiquette: String = "Hier"
    var papier: Color? // fond et encre du calque d'avant ; par défaut, sépia
    var encre: Color?
    @ViewBuilder var maintenant: Maintenant
    @ViewBuilder var avant: Avant
    var rayon: Double = 0.32 // sx:rayon
    var inertie: Double = 0.06 // sx:inertie
    var liseres = true // sx:liseres

    @State private var ici: [String: String] = [:]
    @State private var jadis: [String: String] = [:]
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let sombre = theme == .dark
        let fond = papier ?? (sombre ? Color(red: 0.231, green: 0.161, blue: 0.094) : Color(red: 0.855, green: 0.749, blue: 0.557))
        let mine = encre ?? (sombre ? Color(red: 0.945, green: 0.875, blue: 0.741) : Color(red: 0.275, green: 0.188, blue: 0.059))
        maintenant
            .releveValeurs { ici = $0 }
            .overlay {
                GeometryReader { g in
                    let R = g.size.height * rayon, c = CGPoint(x: position.x * g.size.width, y: position.y * g.size.height)
                    ZStack(alignment: .topLeading) {
                        Circle().fill(.black)
                            .shadow(color: .black.opacity(sombre ? 0.65 : 0.5), radius: 11, y: 9).shadow(color: .black.opacity(sombre ? 0.4 : 0.28), radius: 3, y: 2)
                            .frame(width: R * 2 - 4, height: R * 2 - 4).position(c)
                        avant
                            .releveValeurs { jadis = $0 }
                            .environment(\.valeursChangees, liseres ? Set(jadis.filter { ici[$0.key] != $0.value }.keys) : [])
                            .foregroundStyle(mine)
                            .frame(width: g.size.width, height: g.size.height)
                            .background { fond.padding(-400) }
                            .clipShape(DisqueLoupe(centre: c, rayon: R))
                        anneau(sombre).frame(width: R * 2, height: R * 2)
                            .overlay(alignment: .bottom) { date(sombre, mine).alignmentGuide(.bottom) { $0[VerticalAlignment.center] } }
                            .position(c)
                    }
                    .animation(calme || inertie == 0 ? nil : .smooth(duration: inertie * 4), value: position)
                    .accessibilityHidden(true)
                    Color.clear.contentShape(Rectangle())
                        .onContinuousHover { if case .active(let p) = $0 { aller(p, g.size) } }
                        .simultaneousGesture(DragGesture(minimumDistance: 0).onChanged { aller($0.location, g.size) })
                        #if os(macOS)
                        .pointerVisibility(.hidden)
                        #endif
                        .focusable().focusEffectDisabled()
                        .onKeyPress(keys: [.leftArrow, .rightArrow, .upArrow, .downArrow]) { t in
                            let dx = t.key == .leftArrow ? -0.08 : t.key == .rightArrow ? 0.08 : 0, dy = t.key == .upArrow ? -0.1 : t.key == .downArrow ? 0.1 : 0
                            aller(CGPoint(x: c.x + dx * g.size.width, y: c.y + dy * g.size.height), g.size)
                            return .handled
                        }
                        .accessibilityLabel("Loupe du temps, \(etiquette)")
                        .accessibilityValue(jadis.filter { ici[$0.key] != $0.value }.map { "\($0.key) : \($0.value)" }.sorted().joined(separator: ", "))
                }
            }
    }

    private func aller(_ p: CGPoint, _ t: CGSize) {
        let m = t.height * rayon * 0.8
        position = UnitPoint(x: min(t.width - m, max(m, p.x)) / t.width, y: min(t.height - m, max(m, p.y)) / t.height)
    }

    /// anneau fin, ombre du bord en haut et reflet chaud en bas du verre
    private func anneau(_ sombre: Bool) -> some View {
        ZStack {
            Circle().stroke(sombre ? .black.opacity(0.75) : Color(red: 0.24, green: 0.14, blue: 0.03).opacity(0.6), lineWidth: 10).blur(radius: 6).offset(y: 4)
                .mask { LinearGradient(colors: [.black, .clear], startPoint: .top, endPoint: .center) }
            Circle().stroke((sombre ? Color(red: 1, green: 0.81, blue: 0.55) : Color(red: 1, green: 0.96, blue: 0.87)).opacity(sombre ? 0.3 : 0.6), lineWidth: 7).blur(radius: 5).offset(y: -3)
                .mask { LinearGradient(colors: [.clear, .black], startPoint: .center, endPoint: .bottom) }
        }
        .clipShape(Circle())
        .overlay { Circle().inset(by: -0.75).stroke(sombre ? Color(red: 0.69, green: 0.561, blue: 0.388) : Color(red: 0.945, green: 0.894, blue: 0.784), lineWidth: 1.5) }
        .overlay { Circle().inset(by: -2).stroke(sombre ? .black.opacity(0.5) : Color(red: 0.157, green: 0.11, blue: 0.047).opacity(0.55), lineWidth: 1) }
    }

    private func date(_ sombre: Bool, _ mine: Color) -> some View {
        Text(etiquette).font(.system(size: 13.5, weight: .semibold)).foregroundStyle(mine).fixedSize()
            .padding(.horizontal, 10).padding(.vertical, 3)
            .background(sombre ? Color(red: 0.353, green: 0.251, blue: 0.149) : Color(red: 0.945, green: 0.894, blue: 0.784), in: .capsule)
            .overlay { Capsule().stroke(sombre ? Color(red: 0.69, green: 0.561, blue: 0.388) : Color(red: 0.157, green: 0.11, blue: 0.047).opacity(0.4), lineWidth: 1) }
            .shadow(color: .black.opacity(sombre ? 0.45 : 0.25), radius: 3, y: 2)
    }
}

extension View {
    /// même clé dans les deux calques ; la valeur est comparée telle qu'elle s'affiche
    func valeurComparee(_ cle: String, _ valeur: String) -> some View { modifier(ValeurComparee(cle: cle, valeur: valeur)) }

    fileprivate func releveValeurs(_ action: @escaping ([String: String]) -> Void) -> some View {
        backgroundPreferenceValue(ValeursLoupe.self) { v in Color.clear.onChange(of: v, initial: true) { action(v) } }
            .transformPreference(ValeursLoupe.self) { $0 = [:] }
    }
}

private struct ValeurComparee: ViewModifier {
    var cle: String, valeur: String
    @Environment(\.valeursChangees) private var changees
    @Environment(\.colorScheme) private var theme
    func body(content: Content) -> some View {
        content
            .preference(key: ValeursLoupe.self, value: [cle: valeur])
            .overlay {
                if changees.contains(cle) {
                    GeometryReader { g in
                        let em = g.size.height / 1.19
                        RoundedRectangle(cornerRadius: em * 0.38)
                            .strokeBorder(theme == .dark ? Color(red: 0.918, green: 0.635, blue: 0.247) : Color(red: 0.706, green: 0.341, blue: 0.047), lineWidth: max(1.5, em * 0.055))
                            .padding(.horizontal, em * -0.26).padding(.vertical, em * -0.05)
                    }
                }
            }
    }
}

private struct ValeursLoupe: PreferenceKey {
    static var defaultValue: [String: String] { [:] }
    static func reduce(value: inout [String: String], nextValue: () -> [String: String]) { value.merge(nextValue()) { $1 } }
}

extension EnvironmentValues {
    @Entry fileprivate var valeursChangees: Set<String> = []
}

private struct DisqueLoupe: Shape {
    var centre: CGPoint, rayon: CGFloat
    var animatableData: AnimatablePair<CGPoint.AnimatableData, CGFloat> {
        get { AnimatablePair(centre.animatableData, rayon) }
        set { centre.animatableData = newValue.first; rayon = newValue.second }
    }
    func path(in rect: CGRect) -> Path { Path(ellipseIn: CGRect(x: centre.x - rayon, y: centre.y - rayon, width: rayon * 2, height: rayon * 2)) }
}

// MARK: - Essai

struct Essai: View {
    private static let repos = UnitPoint(x: 0.77, y: 0.445) // sur une valeur qui a changé et la courbe dessous
    @State private var position = repos
    @State private var depart: Date?
    @State private var trajet: [UnitPoint] = []
    @Environment(\.colorScheme) private var theme
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        let surface = theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89)
        TimelineView(.animation(paused: depart == nil)) { temps in
            LoupeDuTemps(position: Binding(get: { position }, set: { depart = nil; position = $0 })) {
                EssaiTableau(ventes: "1 284", retours: "37", avis: "92 %", courbe: [51, 46.5, 46, 49, 45.5, 36, 34, 37.5, 36, 27, 20.5, 21, 15, 6.5, 5])
            } avant: {
                EssaiTableau(ventes: "1 130", retours: "37", avis: "78 %", courbe: [43, 47, 50.5, 42.5, 35, 39.5, 43, 36, 28, 29.5, 33.3, 28, 21.5, 26, 28.5])
            }
            .onChange(of: temps.date) { avancer(temps.date) }
        }
        .frame(width: 439, height: 299)
        .foregroundStyle(theme == .dark ? Color(red: 0.953, green: 0.918, blue: 0.847) : Color(red: 0.11, green: 0.094, blue: 0.055))
        .background(surface, in: .rect(cornerRadius: 23))
        .overlay { RoundedRectangle(cornerRadius: 23).strokeBorder(.primary.opacity(0.1)).allowsHitTesting(false) }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .overlay(alignment: .bottomTrailing) {
            Button("Rejouer", systemImage: "arrow.counterclockwise") {
                guard !calme else { position = Self.repos; return }
                trajet = [position, position, UnitPoint(x: 0.215, y: 0.33), UnitPoint(x: 0.37, y: 0.6), UnitPoint(x: 0.6, y: 0.62), Self.repos, Self.repos]
                depart = .now
            }
            .labelStyle(.iconOnly).buttonStyle(.plain).foregroundStyle(.secondary).padding(18)
        }
    }

    /// premier chiffre, le long de la courbe, puis la valeur qui a le plus changé : un seul geste, sans angle (Catmull-Rom)
    private func avancer(_ date: Date) {
        guard let depart else { return }
        let p = min(1, max(0, date.timeIntervalSince(depart) / 2.45)), u = p * p * (3 - 2 * p) * Double(trajet.count - 3)
        let i = min(trajet.count - 4, Int(u)), f = u - Double(i), q = trajet[i...(i + 3)].map { $0 }
        func lisse(_ a: KeyPath<UnitPoint, CGFloat>) -> CGFloat {
            0.5 * (2 * q[1][keyPath: a] + (q[2][keyPath: a] - q[0][keyPath: a]) * f + (2 * q[0][keyPath: a] - 5 * q[1][keyPath: a] + 4 * q[2][keyPath: a] - q[3][keyPath: a]) * f * f + (3 * q[1][keyPath: a] - q[0][keyPath: a] - 3 * q[2][keyPath: a] + q[3][keyPath: a]) * f * f * f)
        }
        position = UnitPoint(x: lisse(\.x), y: lisse(\.y))
        if p >= 1 { self.depart = nil }
    }
}

/// le même tableau de bord, à deux dates
private struct EssaiTableau: View {
    var ventes: String, retours: String, avis: String, courbe: [CGFloat]

    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            HStack(alignment: .top, spacing: 0) {
                chiffre("Ventes", ventes, 77).frame(width: 154, alignment: .leading)
                chiffre("Retours", retours, 48).frame(width: 103, alignment: .leading)
                chiffre("Avis", avis, 77)
            }
            Spacer()
            let points = courbe.enumerated().map { CGPoint(x: 374 * CGFloat($0) / CGFloat(courbe.count - 1), y: $1 * 2.58) }
            let trait = Path { p in
                p.move(to: points[0])
                for i in 1..<points.count {
                    let (a, b, c, d) = (points[max(0, i - 2)], points[i - 1], points[i], points[min(points.count - 1, i + 1)])
                    p.addCurve(to: c, control1: CGPoint(x: b.x + (c.x - a.x) / 6, y: b.y + (c.y - a.y) / 6), control2: CGPoint(x: c.x - (d.x - b.x) / 6, y: c.y - (d.y - b.y) / 6))
                }
            }
            ZStack {
                Path { p in p.addPath(trait); p.addLine(to: CGPoint(x: 374, y: 155)); p.addLine(to: CGPoint(x: 0, y: 155)); p.closeSubpath() }.fill(.foreground.opacity(0.09))
                trait.stroke(.foreground, style: StrokeStyle(lineWidth: 3, lineCap: .round, lineJoin: .round))
            }
            .frame(width: 374, height: 155)
        }
        .padding(EdgeInsets(top: 34, leading: 32, bottom: 30, trailing: 32))
        .frame(width: 439, height: 299)
    }

    private func chiffre(_ nom: String, _ valeur: String, _ largeur: CGFloat) -> some View {
        VStack(alignment: .leading, spacing: 9) {
            Capsule().fill(.foreground.opacity(0.3)).frame(width: largeur, height: 8)
            Text(valeur).font(.system(size: 38, weight: .semibold)).monospacedDigit().fixedSize().valeurComparee(nom, valeur)
        }
        .accessibilityElement(children: .combine).accessibilityLabel("\(nom) \(valeur)")
    }
}

#Preview { Essai() }
