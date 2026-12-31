import SwiftUI

/// Repère de nouveauté (sHADEX)
/// Un élément qui vient d'arriver est signalé une fois, puis rentre dans le rang.
/// Le survol ou le clavier l'acquitte tout de suite : « nouveau » repasse alors à faux.
struct RepereNouveaute<Forme: InsettableShape>: ViewModifier {
    @Binding var nouveau: Bool
    var forme: Forme
    var tenue: Double = 3 // sx:tenue
    var teinte: Double = 14 // sx:teinte
    var fondu: Double = 0.6 // sx:fondu/1000
    var couleur = Color(red: 0.984, green: 0.749, blue: 0.141) // sx:couleur

    @State private var arrive = false
    @State private var signale = false
    @FocusState private var clavier: Bool
    @Environment(\.accessibilityReduceMotion) private var calme

    init(nouveau: Binding<Bool>, forme: Forme) {
        _nouveau = nouveau
        self.forme = forme
    }

    func body(content: Content) -> some View {
        content
            .overlay {
                forme.fill(couleur.opacity(teinte / 100))
                    .strokeBorder(couleur, lineWidth: 1)
                    .overlay(alignment: .trailing) { Circle().fill(couleur).frame(width: 9, height: 9).padding(.trailing, 12) }
                    .opacity(signale ? 1 : 0)
                    .allowsHitTesting(false)
                    .accessibilityElement()
                    .accessibilityLabel("Nouveau")
                    .accessibilityHidden(!signale)
            }
            .opacity(nouveau && !arrive ? 0 : 1)
            .offset(y: nouveau && !arrive && !calme ? -10 : 0)
            .onHover { if $0 { acquitter() } }
            .focused($clavier)
            .onChange(of: clavier) { if clavier { acquitter() } }
            .task(id: nouveau) { await signaler() }
    }

    /// Entrée, signalement pendant « tenue », puis retour au calme.
    private func signaler() async {
        guard nouveau else {
            arrive = false
            withAnimation(calme ? nil : .timingCurve(0.25, 0.1, 0.25, 1, duration: fondu)) { signale = false }
            return
        }
        withAnimation(calme ? nil : .timingCurve(0.2, 0.9, 0.25, 1, duration: 0.42)) { arrive = true }
        withAnimation(calme ? nil : .timingCurve(0.25, 0.1, 0.25, 1, duration: 0.2)) { signale = true }
        try? await Task.sleep(for: .seconds(tenue))
        if !Task.isCancelled { nouveau = false }
    }

    private func acquitter() {
        if signale { nouveau = false }
    }
}

extension View {
    /// Passer « nouveau » à vrai signale l'élément ; il repasse à faux de lui-même.
    func repereNouveaute(_ nouveau: Binding<Bool>, forme: some InsettableShape = .rect(cornerRadius: 10)) -> some View {
        modifier(RepereNouveaute(nouveau: nouveau, forme: forme))
    }
}

// MARK: - Essai

struct Essai: View {
    @State private var elements = [EssaiElement(rang: 1, nouveau: true), EssaiElement(rang: 2), EssaiElement(rang: 3)]
    @Environment(\.accessibilityReduceMotion) private var calme

    var body: some View {
        VStack(spacing: 14) {
            ForEach($elements) { $element in
                EssaiLigne(rang: element.rang)
                    .repereNouveaute($element.nouveau, forme: .rect(cornerRadius: 14))
                    .transition(.identity)
            }
        }
        .frame(width: 440)
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .contentShape(Rectangle())
        .onTapGesture {
            // un clic fait arriver un nouvel élément en tête, le dernier sort
            withAnimation(calme ? nil : .easeOut(duration: 0.3)) {
                elements.removeLast()
                elements.insert(EssaiElement(rang: (elements[0].rang + 3) % 4, nouveau: true), at: 0)
            }
        }
    }
}

private struct EssaiElement: Identifiable {
    let id = UUID()
    let rang: Int
    var nouveau = false
}

private struct EssaiLigne: View {
    let rang: Int
    @Environment(\.colorScheme) private var theme

    var body: some View {
        let forme = RoundedRectangle(cornerRadius: 14)
        HStack(spacing: 18) {
            EssaiPhoto(rang: rang).frame(width: 104, height: 70).clipShape(.rect(cornerRadius: 6))
            VStack(alignment: .leading, spacing: 7) {
                Text(["Lac de montagne", "Place du village", "Salon d'hiver", "Vase et fruits"][rang]).font(.headline)
                Text(["12 photos", "8 photos", "5 photos", "3 photos"][rang]).font(.subheadline).foregroundStyle(.secondary)
            }
            Spacer(minLength: 0)
        }
        .padding(12)
        .background(theme == .dark ? Color(red: 0.11, green: 0.11, blue: 0.122) : Color(red: 0.969, green: 0.945, blue: 0.89), in: forme)
        .overlay(forme.strokeBorder(.primary.opacity(0.1)))
        .accessibilityElement(children: .combine)
    }
}

/// Petit paysage dessiné, à la place d'une photo.
private struct EssaiPhoto: View {
    let rang: Int

    var body: some View {
        Canvas { dessin, t in
            let teinte = [0.05, 0.1, 0.08, 0.02][rang % 4]
            func ton(_ s: Double, _ l: Double) -> Color { Color(hue: teinte, saturation: s, brightness: l) }
            dessin.fill(Path(CGRect(origin: .zero, size: t)), with: .linearGradient(Gradient(colors: [ton(0.35, 0.5), ton(0.3, 0.9)]), startPoint: .zero, endPoint: CGPoint(x: 0, y: t.height)))
            for (k, haut) in [0.35, 0.55, 0.78].enumerated() {
                var p = Path()
                p.move(to: CGPoint(x: 0, y: t.height))
                for x in stride(from: 0.0, through: 1, by: 0.05) {
                    p.addLine(to: CGPoint(x: x * t.width, y: t.height * (haut + 0.13 * sin(x * 7 + Double(k * 2 + rang)))))
                }
                p.addLine(to: CGPoint(x: t.width, y: t.height))
                dessin.fill(p, with: .color(ton(0.5, 0.5 - 0.15 * Double(k))))
            }
        }
    }
}

#Preview { Essai() }
