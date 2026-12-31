import SwiftUI

/// Réordonnement souple (sHADEX)
/// On glisse une ligne, les autres s'écartent en douceur devant elle.
/// Clavier : ⌥ + flèches, ou Espace pour saisir, flèches, Espace pour poser, Échap pour annuler.
struct ListeReordonnable<Element: Identifiable, Ligne: View>: View {
    @Binding var elements: [Element]
    var espacement: Double = 14
    var duree: Double = 0.26 // sx:duree
    var levee: Double = 1.03 // sx:levee
    var ombre = true // sx:ombre
    /// Reçoit l'élément, et vrai quand sa ligne est soulevée.
    @ViewBuilder var ligne: (Element, Bool) -> Ligne

    @State private var prise: Element.ID?
    @State private var decalage = 0.0
    @State private var cible = 0
    /// Rang d'origine d'une ligne saisie au clavier.
    @State private var depart: Int?
    @State private var souris = false
    @State private var hauteurs: [Element.ID: Double] = [:]
    @FocusState private var foyer: Element.ID?
    @Environment(\.accessibilityReduceMotion) private var calme

    init(_ elements: Binding<[Element]>, @ViewBuilder ligne: @escaping (Element, Bool) -> Ligne) {
        _elements = elements
        self.ligne = ligne
    }

    private var souple: Animation? { calme ? nil : .timingCurve(0.2, 0.8, 0.2, 1, duration: duree) }

    var body: some View {
        VStack(spacing: espacement) {
            ForEach(Array(elements.enumerated()), id: \.element.id) { rang, element in
                let levee = prise == element.id
                ligne(element, levee)
                    .compositingGroup()
                    .shadow(color: .black.opacity(levee && ombre ? 0.22 : 0), radius: 12, y: 10)
                    .scaleEffect(levee ? self.levee : 1)
                    .offset(y: levee ? decalage : ecart(rang))
                    .animation(souple, value: cible)
                    .animation(souple, value: levee)
                    .onGeometryChange(for: Double.self) { $0.size.height } action: { hauteurs[element.id] = $0 }
                    .gesture(glisser(element.id))
                    .focusable()
                    .focusEffectDisabled(souris)
                    .focused($foyer, equals: element.id)
                    .onKeyPress(phases: .down) { touche($0, element.id) }
                    .accessibilityElement(children: .combine)
                    .accessibilityAction(named: "Monter") { deplacer(element.id, de: -1) }
                    .accessibilityAction(named: "Descendre") { deplacer(element.id, de: 1) }
                    .zIndex(levee ? 1 : 0)
            }
        }
        .onChange(of: foyer) { if depart != nil && foyer != prise { poser() } }
    }

    private func rang(_ id: Element.ID) -> Int { elements.firstIndex { $0.id == id } ?? 0 }
    private func pas(_ rang: Int) -> Double { (hauteurs[elements[rang].id] ?? 0) + espacement }

    /// Déplacement d'une voisine pour laisser la place, sans toucher à l'ordre tant que rien n'est posé.
    private func ecart(_ i: Int) -> Double {
        guard let prise, depart == nil else { return 0 }
        let de = rang(prise)
        if i > de && i <= cible { return -pas(de) }
        if i < de && i >= cible { return pas(de) }
        return 0
    }

    private func glisser(_ id: Element.ID) -> some Gesture {
        DragGesture(minimumDistance: 0, coordinateSpace: .global)
            .onChanged { geste in
                souris = true
                if prise != id || depart != nil { (prise, cible, decalage, depart) = (id, rang(id), 0, nil) }
                let de = rang(id)
                let haut = (0..<de).reduce(0) { $0 + pas($1) }
                let bas = (de + 1..<max(de + 1, elements.count)).reduce(0) { $0 + pas($1) }
                decalage = min(bas + 10, max(-haut - 10, geste.translation.height))
                cible = arrivee(de)
            }
            .onEnded { _ in poser() }
    }

    /// Rang visé : une voisine cède sa place quand on dépasse sa moitié.
    private func arrivee(_ de: Int) -> Int {
        var (reste, but) = (abs(decalage), de)
        let suite = decalage > 0 ? Array(elements.indices.dropFirst(de + 1)) : elements.indices.prefix(de).reversed()
        for i in suite where reste > pas(i) / 2 { (but, reste) = (i, reste - pas(i)) }
        return but
    }

    private func poser() {
        guard let id = prise else { return }
        withAnimation(souple) {
            if depart == nil { ranger(id, en: cible) }
            (prise, decalage, depart) = (nil, 0, nil)
        }
    }

    private func ranger(_ id: Element.ID, en but: Int) {
        var suite = elements
        suite.insert(suite.remove(at: rang(id)), at: but)
        elements = suite
    }

    private func deplacer(_ id: Element.ID, de sens: Int) {
        let but = min(elements.count - 1, max(0, rang(id) + sens))
        withAnimation(souple) { ranger(id, en: but) }
    }

    private func touche(_ frappe: KeyPress, _ id: Element.ID) -> KeyPress.Result {
        souris = false
        switch frappe.key {
        case .space, .return:
            if prise != nil { poser() } else { (prise, depart) = (id, rang(id)) }
        case .escape:
            guard prise == id, let depart else { return .ignored }
            withAnimation(souple) { ranger(id, en: depart); (prise, self.depart) = (nil, nil) }
        case .upArrow, .downArrow:
            let sens = frappe.key == .upArrow ? -1 : 1
            if prise == id || frappe.modifiers.contains(.option) { deplacer(id, de: sens) } else { foyer = elements[min(elements.count - 1, max(0, rang(id) + sens))].id }
        default: return .ignored
        }
        return .handled
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var taches = [EssaiTache(id: 1, titre: "Relire la maquette"), EssaiTache(id: 2, titre: "Appeler l'imprimeur"), EssaiTache(id: 3, titre: "Préparer les photos du site")]
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let sombre = theme == .dark
        ListeReordonnable($taches) { tache, levee in
            let forme = RoundedRectangle(cornerRadius: 16)
            HStack(spacing: 20) {
                Image(systemName: "line.3.horizontal").foregroundStyle(.secondary)
                Text("\(tache.id)").font(.title2).monospacedDigit().foregroundStyle(.secondary)
                Text(tache.titre).font(.title3)
                Spacer(minLength: 0)
            }
            .padding(.horizontal, 24)
            .frame(height: 68)
            .background(sombre ? Color(red: 0.137, green: 0.137, blue: 0.153) : Color(red: 0.969, green: 0.945, blue: 0.89), in: forme)
            .overlay(forme.strokeBorder(.primary.opacity(levee ? 0.14 : 0)))
        }
        .frame(width: 420)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
    }
}

private struct EssaiTache: Identifiable {
    let id: Int
    let titre: String
}

#Preview { Essai() }
