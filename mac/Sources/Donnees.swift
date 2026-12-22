import Foundation

/// Données de l'appli : préférences, réglages d'effets, applis cibles. Une version de dev a son propre dossier.
final class Donnees {
    static let shared = Donnees()
    let dossier: URL
    private(set) var prefs: [String: Any]
    private(set) var effets: [String: Any]
    private(set) var applis: [[String: String]]

    private init() {
        let dev = (Bundle.main.bundleIdentifier ?? "").hasSuffix(".dev")
        dossier = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
            .appendingPathComponent(dev ? "sHADEX Dev" : "sHADEX", isDirectory: true)
        try? FileManager.default.createDirectory(at: dossier, withIntermediateDirectories: true, attributes: [.posixPermissions: 0o700])
        func lire<T>(_ nom: String, _ base: URL) -> T? {
            guard let d = try? Data(contentsOf: base.appendingPathComponent(nom)) else { return nil }
            return (try? JSONSerialization.jsonObject(with: d)) as? T
        }
        prefs = lire("reglages.json", dossier) ?? [:]
        effets = lire("effets.json", dossier) ?? [:]
        applis = lire("applis.json", dossier) ?? []
    }

    func ecrire(_ objet: Any, _ nom: String) {
        // un objet refusé (NaN…) lève une exception Objective-C que `try?` n'attrape pas
        guard JSONSerialization.isValidJSONObject(objet), let d = try? JSONSerialization.data(withJSONObject: objet, options: [.prettyPrinted, .sortedKeys]) else { return }
        try? d.write(to: dossier.appendingPathComponent(nom), options: .atomic)
    }
    func pref(_ cle: String, _ valeur: Any) { prefs[cle] = valeur; ecrire(prefs, "reglages.json") }
    func effet(_ id: String, _ valeurs: Any) { effets[id] = valeurs; ecrire(effets, "effets.json") }
    func ajouter(_ url: URL) -> String {
        let chemin = url.standardizedFileURL.path
        if !applis.contains(where: { $0["dossier"] == chemin }) {
            applis.append(["nom": url.lastPathComponent, "dossier": chemin])
            ecrire(applis, "applis.json")
        }
        return chemin
    }
}
