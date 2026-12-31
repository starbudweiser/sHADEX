import SwiftUI

/// Liste déroulante (sHADEX)
/// La liste se déploie depuis son bouton, ses lignes arrivent en cascade et le fond de survol glisse de l'une à l'autre.
struct ListeDeroulante<Option: Hashable, Etiquette: View, Ligne: View>: View {
    var options: [Option]
    @Binding var selection: Option
    var fond = AnyShapeStyle(.background)
    var survol = AnyShapeStyle(.primary.opacity(0.08))
    var ecart: CGFloat = 8
    var duree: Double = 0.22 // sx:duree/1000
    var cascade: Double = 0.018 // sx:cascade/1000
    @ViewBuilder var etiquette: (Option) -> Etiquette
    /// Reçoit l'option et si elle est choisie.
    @ViewBuilder var ligne: (Option, Bool) -> Ligne

    @Environment(\.accessibilityReduceMotion) private var calme
    @FocusState private var clavier: Bool
    @State private var ouverte = false
    @State private var visee: Option?
    @State private var cadres: [Option: CGRect] = [:]

    var body: some View {
        Button { ouverte ? fermer() : ouvrir() } label: { etiquette(selection).contentShape(Rectangle()) }
            .buttonStyle(.plain)
            .accessibilityValue(ouverte ? "Ouverte" : "Fermée")
            .overlay(alignment: .bottom) {
                ZStack(alignment: .top) {
                    if ouverte { menu.transition(DeploiementListe()) }
                }
                .fixedSize(horizontal: false, vertical: true)
                .alignmentGuide(.bottom) { [ecart] in $0[.top] - ecart }
            }
            .zIndex(ouverte ? 1 : 0)
    }

    private var menu: some View {
        VStack(spacing: 0) {
            ForEach(Array(options.enumerated()), id: \.element) { rang, o in
                Button { selection = o; fermer() } label: {
                    ligne(o, o == selection).frame(maxWidth: .infinity, alignment: .leading).contentShape(Rectangle())
                }
                .buttonStyle(.plain)
                .accessibilityAddTraits(o == selection ? .isSelected : [])
                .modifier(LigneEnCascade(duree: calme ? 0 : duree, retard: calme ? 0 : min(cascade, 0.24 / Double(max(1, options.count))) * Double(rang)))
                .onGeometryChange(for: CGRect.self) { $0.frame(in: .named("liste")) } action: { cadres[o] = $0 }
                .onContinuousHover { if case .active = $0 { visee = o } }
            }
        }
        .background(alignment: .topLeading) {
            if let cadre = visee.flatMap({ cadres[$0] }) {
                RoundedRectangle(cornerRadius: 6).fill(survol)
                    .frame(width: cadre.width, height: cadre.height)
                    .offset(x: cadre.minX, y: cadre.minY)
                    .animation(calme ? nil : .timingCurve(0.3, 0.8, 0.3, 1, duration: 0.18), value: visee)
            }
        }
        .coordinateSpace(.named("liste"))
        .padding(8)
        .background {
            RoundedRectangle(cornerRadius: 10).fill(fond)
                .overlay { RoundedRectangle(cornerRadius: 10).inset(by: -0.5).stroke(.primary.opacity(0.16)) }
                .shadow(color: .black.opacity(0.22), radius: 14, y: 12)
        }
        .focusable()
        .focusEffectDisabled()
        .focused($clavier)
        .onAppear { clavier = true }
        .onKeyPress(.downArrow) { deplacer(1) }
        .onKeyPress(.upArrow) { deplacer(-1) }
        .onKeyPress(.return) { if let visee { selection = visee }; fermer(); return .handled }
        .onKeyPress(.escape) { fermer(); return .handled }
    }

    private func ouvrir() {
        visee = selection
        withAnimation(calme ? nil : .timingCurve(0.2, 0.8, 0.2, 1, duration: duree)) { ouverte = true }
    }

    /// Le repli est deux fois plus court que l'ouverture.
    private func fermer() {
        withAnimation(calme ? nil : .easeIn(duration: duree * 0.5)) { ouverte = false }
    }

    private func deplacer(_ pas: Int) -> KeyPress.Result {
        let ici = visee.flatMap { options.firstIndex(of: $0) } ?? 0
        visee = options[min(max(ici + pas, 0), options.count - 1)]
        return .handled
    }
}

private struct LigneEnCascade: ViewModifier {
    let duree: Double
    let retard: Double
    @State private var posee = false

    func body(content: Content) -> some View {
        content
            .opacity(posee || duree == 0 ? 1 : 0)
            .offset(y: posee || duree == 0 ? 0 : -5)
            .onAppear { withAnimation(.easeOut(duration: duree).delay(retard)) { posee = true } }
    }
}

private struct DeploiementListe: Transition {
    func body(content: Content, phase: TransitionPhase) -> some View {
        let arrive = phase == .willAppear, part = phase == .didDisappear
        content
            .clipShape(CoupeListe(part: arrive ? 0 : 1))
            .scaleEffect(arrive ? 0.97 : part ? 0.98 : 1, anchor: .top)
            .offset(y: arrive ? -6 : part ? -4 : 0)
            .opacity(phase.isIdentity ? 1 : 0)
    }
}

/// Découvre la liste de haut en bas, puis déborde pour laisser vivre l'ombre.
private struct CoupeListe: Shape {
    var part: Double
    var animatableData: Double { get { part } set { part = newValue } }

    func path(in r: CGRect) -> Path {
        let marge = part < 1 ? 30 * part : 80
        let bas = r.height * (0.3 + 0.7 * part)
        return Path(roundedRect: CGRect(x: -marge, y: -marge, width: r.width + marge * 2, height: bas + marge * 2), cornerRadius: 10)
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var choix = 0

    var body: some View {
        ListeDeroulante(options: [0, 1, 2, 3], selection: $choix, fond: AnyShapeStyle(theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89))) { i in
            HStack {
                barre(i).opacity(0.95)
                Spacer()
                Image(systemName: "chevron.down").font(.system(size: 11, weight: .semibold)).foregroundStyle(.secondary)
            }
            .padding(.horizontal, 18)
            .frame(width: 380, height: 52)
            .background(.primary.opacity(0.1), in: .rect(cornerRadius: 8))
            .accessibilityElement()
            .accessibilityLabel("Choix : ligne \(i + 1)")
        } ligne: { i, choisie in
            barre(i).opacity(choisie ? 0.95 : 0.6).padding(.horizontal, 10).frame(height: 52)
                .accessibilityLabel("Ligne \(i + 1)")
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .top)
        .padding(.top, 36)
    }

    private func barre(_ i: Int) -> some View {
        Capsule().frame(width: [214, 152, 242, 180][i], height: 11)
    }
}

#Preview { Essai() }
