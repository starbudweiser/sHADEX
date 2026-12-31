import SwiftUI

/// Bouton qui devient panneau (sHADEX)
/// Le bouton grandit jusqu'à devenir le panneau qu'il ouvre, puis s'y replie : une seule forme du début à la fin.
struct BoutonEnPanneau<Etiquette: View, Panneau: View>: View {
    @Binding var ouvert: Bool
    /// Point commun au bouton et au panneau : `.center` déploie autour, `.topTrailing` vers le bas à gauche…
    var ancre: UnitPoint = .center
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141)
    var fond = AnyShapeStyle(.background)
    var arrondiBouton: Double = 14
    var duree: Double = 0.42 // sx:duree/1000
    var rebond: Double = 0.2 // sx:rebond
    var arrondi: Double = 16 // sx:arrondi
    @ViewBuilder var etiquette: Etiquette
    @ViewBuilder var panneau: Panneau

    @Environment(\.accessibilityReduceMotion) private var calme
    @State private var deploye = false
    @State private var enRoute = false
    @State private var teinte = 1.0
    @State private var contenu = 0.0
    @State private var petit = CGSize(width: 1, height: 1)
    @State private var grand = CGSize(width: 1, height: 1)

    var body: some View {
        Button { ouvert = true } label: {
            etiquette
                .background(couleur, in: .rect(cornerRadius: arrondiBouton))
                .contentShape(.rect(cornerRadius: arrondiBouton))
        }
        .buttonStyle(.plain)
        .onGeometryChange(for: CGSize.self) { $0.size } action: { petit = $0 }
        .opacity(enRoute || deploye ? 0 : 1)
        .accessibilityHidden(ouvert)
        .overlay { forme }
        .zIndex(enRoute || deploye ? 1 : 0)
        .onAppear { deploye = ouvert; teinte = ouvert ? 0 : 1; contenu = ouvert ? 1 : 0 }
        .onChange(of: ouvert) { basculer(ouvert) }
    }

    /// Le panneau est déjà à sa place : on le ramène à la taille du bouton, puis on le relâche.
    private var forme: some View {
        let taille = deploye ? grand : petit
        let rect = RoundedRectangle(cornerRadius: deploye ? arrondi : arrondiBouton)
        return panneau
            .fixedSize()
            .onGeometryChange(for: CGSize.self) { $0.size } action: { grand = $0 }
            .opacity(contenu)
            .scaleEffect(x: taille.width / max(grand.width, 1), y: taille.height / max(grand.height, 1), anchor: ancre)
            .background {
                rect.fill(fond)
                    .overlay { rect.fill(couleur).opacity(teinte) }
                    .overlay { rect.strokeBorder(.primary.opacity(deploye ? 0.16 : 0)) }
                    .shadow(color: .black.opacity(deploye ? 0.22 : 0), radius: 17, y: 14)
                    .frame(width: taille.width, height: taille.height)
                    .offset(x: (grand.width - taille.width) * (ancre.x - 0.5), y: (grand.height - taille.height) * (ancre.y - 0.5))
            }
            .background { if ouvert { Button("Fermer") { ouvert = false }.keyboardShortcut(.cancelAction).opacity(0) } }
            .offset(x: (grand.width - petit.width) * (0.5 - ancre.x), y: (grand.height - petit.height) * (0.5 - ancre.y))
            .opacity(enRoute || deploye ? 1 : 0)
            .allowsHitTesting(ouvert)
            .accessibilityHidden(!ouvert)
            .accessibilityAction(.escape) { ouvert = false }
    }

    private func basculer(_ oui: Bool) {
        guard !calme else { deploye = oui; teinte = oui ? 0 : 1; contenu = oui ? 1 : 0; return }
        enRoute = true
        let d = oui ? duree : duree * 0.8
        let courbe: Animation = oui ? .timingCurve(0.3, 1 + rebond * 0.35, 0.3, 1, duration: d) : .timingCurve(0.4, 0, 0.2, 1, duration: d)
        withAnimation(courbe) { deploye = oui } completion: { if deploye == oui { enRoute = false } }
        // la couleur du bouton s'efface en route, le contenu n'arrive qu'une fois la forme presque ouverte
        withAnimation(.linear(duration: d * (oui ? 0.55 : 0.6)).delay(oui ? 0 : d * 0.4)) { teinte = oui ? 0 : 1 }
        withAnimation(.linear(duration: d * (oui ? 0.6 : 0.35)).delay(oui ? d * 0.4 : 0)) { contenu = oui ? 1 : 0 }
    }
}

// MARK: - Essai

struct Essai: View {
    @Environment(\.colorScheme) private var theme
    @State private var ouvert = false

    var body: some View {
        BoutonEnPanneau(ouvert: $ouvert, fond: AnyShapeStyle(theme == .dark ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89))) {
            Capsule().fill(.black.opacity(0.75)).frame(width: 80, height: 9)
                .frame(width: 180, height: 56)
                .accessibilityLabel("Ouvrir")
        } panneau: {
            VStack(alignment: .leading, spacing: 18) {
                RoundedRectangle(cornerRadius: 6).fill(.secondary).frame(width: 142, height: 18).padding(.bottom, 6)
                ForEach(0..<3) { i in
                    Capsule().fill(.primary.opacity(0.18)).frame(width: i < 2 ? 324 : 188, height: 12)
                }
            }
            .padding(30)
            .frame(width: 384, height: 280, alignment: .top)
            .contentShape(Rectangle())
            .onTapGesture { ouvert = false }
        }
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background { Color.clear.contentShape(Rectangle()).onTapGesture { ouvert = false } }
    }
}

#Preview { Essai() }
