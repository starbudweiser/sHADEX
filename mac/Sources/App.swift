import AppKit
import UniformTypeIdentifiers
import WebKit

struct Erreur: LocalizedError { let errorDescription: String?; init(_ m: String) { errorDescription = m } }

/// Sert les fichiers web embarqués (les modules ES ne se chargent pas en file://).
final class Fichiers: NSObject, WKURLSchemeHandler {
    let racine = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL
    func webView(_ w: WKWebView, start t: WKURLSchemeTask) {
        let url = t.request.url!
        let fichier = racine.appendingPathComponent(url.path).standardizedFileURL
        guard fichier.path.hasPrefix(racine.path + "/"), let d = try? Data(contentsOf: fichier) else {
            return t.didFailWithError(URLError(.fileDoesNotExist))
        }
        let type = ["html": "text/html", "js": "text/javascript", "css": "text/css", "ttf": "font/ttf", "svg": "image/svg+xml", "jpg": "image/jpeg", "mp4": "video/mp4"][fichier.pathExtension] ?? "application/octet-stream"
        t.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": type + "; charset=utf-8", "Content-Length": "\(d.count)"])!)
        t.didReceive(d)
        t.didFinish()
    }
    func webView(_ w: WKWebView, stop t: WKURLSchemeTask) {}
}

@main
final class App: NSObject, NSApplicationDelegate, WKScriptMessageHandlerWithReply, WKNavigationDelegate, WKUIDelegate, NSWindowDelegate {
    private var fenetre: NSWindow!
    private var web: WKWebView!
    private let serveur = Serveur()
    private var catalogue: [[String: Any]] = []
    private var attentes: [() -> Void] = []
    private let agents = [("claude", "Claude Code"), ("codex", "Codex")]
    private var branches: Set<String> = []

    static func main() {
        signal(SIGPIPE, SIG_IGN) // un agent qui se ferme pendant l'envoi de la demande ne doit pas fermer l'appli
        let app = NSApplication.shared
        let d = App()
        app.delegate = d
        app.setActivationPolicy(.regular)
        app.run()
    }

    func applicationDidFinishLaunching(_ n: Notification) {
        Socle.brand("sHADEX", color: .init(red: 0.66, green: 0.58, blue: 0.94))
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(Fichiers(), forURLScheme: "shadex")
        c.userContentController.addScriptMessageHandler(self, contentWorld: .page, name: "shadex")
        web = WKWebView(frame: .zero, configuration: c)
        web.navigationDelegate = self
        web.uiDelegate = self
        web.setValue(false, forKey: "drawsBackground")
        if (Bundle.main.bundleIdentifier ?? "").hasSuffix(".dev") { web.isInspectable = true }

        fenetre = NSWindow(contentRect: NSRect(origin: .zero, size: tailleParDefaut()),
                           styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView], backing: .buffered, defer: false)
        fenetre.title = "sHADEX"
        fenetre.titlebarAppearsTransparent = true
        fenetre.titleVisibility = .hidden
        // barre d'outils vide : les boutons de fenêtre se centrent dans le bandeau de 52 px
        fenetre.toolbar = NSToolbar()
        fenetre.toolbarStyle = .unified
        fenetre.minSize = NSSize(width: 1060, height: 640)
        fenetre.isReleasedWhenClosed = false
        fenetre.delegate = self
        fenetre.contentView = web
        fenetre.center()
        fenetre.setFrameAutosaveName("fenetre-1280")
        apparence()
        zoomer(Donnees.shared.prefs["zoom"] as? Int ?? 100)
        fenetre.makeKeyAndOrderFront(nil)
        menus()
        web.load(URLRequest(url: URL(string: "shadex://app/interface/index.html")!))

        Agent.shared.informer = { [weak self] e in self?.envoyer("agent", e) }
        serveur.traiter = { [weak self] o, a, fin in self?.outil(o, a, fin) }
        serveur.demarrer()

        let moteur = UpdateEngine.shared
        moteur.autoInstall = { Donnees.shared.prefs["majAuto"] as? Bool ?? false }
        moteur.configure(repo: "sHADEX", lang: { Langue.choisie })
        if !(Bundle.main.bundleIdentifier ?? "").hasSuffix(".dev") { moteur.start() }
        verifierBranches()
    }

    func applicationWillTerminate(_ n: Notification) { Agent.shared.arreter(); Agent.arreterAnalyse(); serveur.arreter() }
    func applicationShouldHandleReopen(_ s: NSApplication, hasVisibleWindows v: Bool) -> Bool {
        fenetre.makeKeyAndOrderFront(nil); return true
    }

    /// 1280 × 800, ou la place disponible sur un écran plus petit.
    private func tailleParDefaut() -> NSSize {
        let ecran = NSScreen.main?.visibleFrame.size ?? NSSize(width: 1280, height: 800)
        return NSSize(width: min(1280, ecran.width), height: min(800, ecran.height))
    }

    // MARK: pont avec l'interface

    // fenêtre visible mais inactive : les photos animées se mettent en pause
    private func pause(_ oui: Bool) {
        web.evaluateJavaScript("document.documentElement.toggleAttribute('data-fx-pause', \(oui))")
    }
    func windowDidBecomeKey(_ n: Notification) { pause(false) }
    func windowDidResignKey(_ n: Notification) { pause(true) }

    private func envoyer(_ quoi: String, _ args: Any...) {
        let texte = args.map { a -> String in
            (try? JSONSerialization.data(withJSONObject: a, options: .fragmentsAllowed)).flatMap { String(data: $0, encoding: .utf8) } ?? "null"
        }.joined(separator: ",")
        web.evaluateJavaScript("window.sx?.\(quoi)(\(texte))")
    }

    private func etat() -> [String: Any] {
        ["prefs": Donnees.shared.prefs, "effets": Donnees.shared.effets, "applis": Donnees.shared.applis,
         "agents": agents.map { ["id": $0.0, "nom": $0.1, "trouve": Agent.executable($0.0) != nil, "branche": branches.contains($0.0)] as [String: Any] },
         "cli": (try? FileManager.default.destinationOfSymbolicLink(atPath: lienCLI)) == cheminCLI,
         "version": Bundle.main.infoDictionary?["CFBundleShortVersionString"] as? String ?? ""]
    }

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage, replyHandler rendre: @escaping (Any?, String?) -> Void) {
        guard m.frameInfo.securityOrigin.protocol == "shadex", let corps = m.body as? [String: Any], let cmd = corps["cmd"] as? String else { return rendre(nil, "refusé") }
        let a = corps["args"] as? [String: Any] ?? [:]
        let d = Donnees.shared
        switch cmd {
        case "etat": rendre(etat(), nil); return
        case "catalogue":
            catalogue = a["effets"] as? [[String: Any]] ?? []
            let suite = attentes; attentes = []
            suite.forEach { $0() }
        case "pref":
            if let k = a["cle"] as? String, let v = a["valeur"] {
                d.pref(k, v)
                if k == "theme" { apparence() }
                if k == "zoom" { zoomer(v as? Int ?? 100) }
                if k == "langue" { menus() }
            }
        case "effet": if let id = a["id"] as? String, let v = a["valeurs"] { d.effet(id, v) }
        case "copier":
            NSPasteboard.general.clearContents()
            NSPasteboard.general.setString(a["texte"] as? String ?? "", forType: .string)
        case "ajouterAppli":
            let p = NSOpenPanel()
            p.canChooseDirectories = true; p.canChooseFiles = false
            p.message = L("choisir.appli"); p.prompt = L("choisir.bouton")
            p.beginSheetModal(for: fenetre) { r in
                guard r == .OK, let u = p.url else { return rendre(["applis": d.applis], nil) }
                let chemin = d.ajouter(u)
                rendre(["applis": d.applis, "choisie": chemin] as [String: Any], nil)
            }
            return
        case "photo.analyser":
            guard let url = a["image"] as? String, let virgule = url.firstIndex(of: ","), let image = Data(base64Encoded: String(url[url.index(after: virgule)...])),
                  let consigne = a["consigne"] as? String else { return rendre(["erreur": L("err.agent")], nil) }
            // le code n'est lu que dans un projet que l'utilisateur a lui-même ajouté
            let dossier = (a["dossier"] as? String).flatMap { v in d.applis.contains { $0["dossier"] == v } ? v : nil }
            Agent.analyser(image: image, consigne: consigne, dossier: dossier, delai: min(1200, max(60, a["delai"] as? Double ?? 300))) { rendre($0, nil) }
            return
        case "enregistrer":
            let fichiers = (a["fichiers"] as? [[String: Any]] ?? []).compactMap { f -> (String, String)? in
                guard let nom = f["nom"] as? String, let contenu = f["contenu"] as? String else { return nil }
                return (nom, contenu)
            }
            enregistrer(fichiers, dossier: a["dossier"] as? String ?? "sHADEX") { rendre(["fait": $0], nil) }
            return
        case "photo.arreter": Agent.arreterAnalyse()
        case "agent.lancer":
            if let demande = a["demande"] as? String, let dossier = a["dossier"] as? String, d.applis.contains(where: { $0["dossier"] == dossier }) {
                let codes = (a["effets"] as? [String] ?? []).prefix(8).map { source($0) } + [a["source"] as? String ?? ""]
                Agent.shared.arreter()
                Agent.shared.lancer(demande: demande, dossier: dossier, source: codes.filter { !$0.isEmpty }.joined(separator: "\n\n"))
            }
        case "agent.arreter", "agent.refuser": Agent.shared.arreter()
        case "agent.appliquer": Agent.shared.appliquer()
        case "agent.annuler": Agent.shared.annuler()
        case "brancher": if let id = a["id"] as? String { brancher(id) { rendre(self.etat(), nil) }; return }
        case "cli": basculerCLI(); rendre(etat(), nil); return
        case "copierConfig": // pour tout autre agent compatible MCP
            let conf = ["mcpServers": ["shadex": ["command": cheminCLI, "args": ["mcp"]] as [String: Any]]]
            if let data = try? JSONSerialization.data(withJSONObject: conf, options: [.prettyPrinted, .withoutEscapingSlashes]) {
                NSPasteboard.general.clearContents()
                NSPasteboard.general.setString(String(decoding: data, as: UTF8.self), forType: .string)
            }
        case "maj": UpdateEngine.shared.checkNow()
        case "aPropos": About.show()
        case "glisser": if let e = NSApp.currentEvent { fenetre.performDrag(with: e) }
        case "zoomFenetre": fenetre.performZoom(nil)
        default: break
        }
        rendre([String: Any](), nil)
    }

    /// Écrit le code exporté : un fichier à l'endroit choisi, ou un dossier neuf quand il y en a plusieurs. Rien n'est remplacé sans accord.
    private func enregistrer(_ fichiers: [(String, String)], dossier: String, fin: @escaping (Bool) -> Void) {
        let sur = { (nom: String) in nom.range(of: "^[A-Za-z0-9_-]+(/[A-Za-z0-9_-]+)*\\.[a-z]+$", options: .regularExpression) != nil }
        guard !fichiers.isEmpty, fichiers.allSatisfy({ sur($0.0) }), dossier.range(of: "^[A-Za-z0-9_-]+$", options: .regularExpression) != nil else { return fin(false) }
        func ecrire(_ texte: String, _ u: URL) throws {
            try FileManager.default.createDirectory(at: u.deletingLastPathComponent(), withIntermediateDirectories: true)
            try texte.write(to: u, atomically: true, encoding: .utf8)
        }
        func rapporter(_ travail: () throws -> Void) {
            do { try travail(); fin(true) } catch { NSAlert(error: error).beginSheetModal(for: fenetre) { _ in fin(false) } }
        }
        if fichiers.count == 1 {
            let p = NSSavePanel()
            p.nameFieldStringValue = (fichiers[0].0 as NSString).lastPathComponent
            p.beginSheetModal(for: fenetre) { r in
                guard r == .OK, let u = p.url else { return fin(false) }
                rapporter { try ecrire(fichiers[0].1, u) }
            }
            return
        }
        let p = NSOpenPanel()
        p.canChooseDirectories = true; p.canChooseFiles = false; p.canCreateDirectories = true
        p.message = L("enregistrer.dossier", dossier); p.prompt = L("enregistrer.bouton")
        p.beginSheetModal(for: fenetre) { r in
            guard r == .OK, let u = p.url else { return fin(false) }
            var cible = u.appendingPathComponent(dossier), n = 2
            while FileManager.default.fileExists(atPath: cible.path) { cible = u.appendingPathComponent("\(dossier) \(n)"); n += 1 }
            rapporter { for (nom, texte) in fichiers { try ecrire(texte, cible.appendingPathComponent(nom)) } }
        }
    }

    func webView(_ w: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler d: @escaping (WKNavigationActionPolicy) -> Void) {
        d(a.request.url?.scheme == "shadex" ? .allow : .cancel)
    }
    /// Sans cette méthode, WebKit ignore le choix d'un fichier (« Ma photo »).
    func webView(_ w: WKWebView, runOpenPanelWith o: WKOpenPanelParameters, initiatedByFrame f: WKFrameInfo, completionHandler fin: @escaping ([URL]?) -> Void) {
        let p = NSOpenPanel()
        p.allowedContentTypes = [.image]
        p.beginSheetModal(for: fenetre) { r in fin(r == .OK ? p.urls : nil) }
    }
    func webViewWebContentProcessDidTerminate(_ w: WKWebView) { w.reload() }

    private func source(_ id: String) -> String {
        guard id.range(of: "^[a-z0-9-]+$", options: .regularExpression) != nil else { return "" }
        let web = Bundle.main.resourceURL!.appendingPathComponent("web")
        let code = (try? String(contentsOf: web.appendingPathComponent("effets/\(id)/effet.js"), encoding: .utf8)) ?? ""
        // les modules partagés accompagnent les effets qui s'en servent
        let partages = (code.contains("labo/photo.js") ? ["labo/photo.js", "labo/gl.js"] : code.contains("labo/gl.js") ? ["labo/gl.js"] : [])
            + (code.contains("labo/boucle.js") ? ["labo/boucle.js"] : [])
            + (code.contains("labo/matiere.js") ? ["labo/matiere.js"] : [])
            + (code.contains("labo/nuage.js") ? ["labo/nuage.js"] : [])
        let complet = partages.reduce("// ===== effet \(id) (web) =====\n" + code) { texte, chemin in
            guard let module = try? String(contentsOf: web.appendingPathComponent(chemin), encoding: .utf8) else { return texte }
            return texte + "\n\n// ----- \(chemin) -----\n" + module
        }
        // version native, quand elle existe : les repères « // sx:cle » nomment le réglage, ils ne se recopient pas
        return ["swift", "metal"].reduce(complet) { texte, sorte in
            guard let natif = try? String(contentsOf: web.appendingPathComponent("effets/\(id)/swiftui.\(sorte)"), encoding: .utf8) else { return texte }
            return texte + "\n\n// ----- effet \(id), version \(sorte == "swift" ? "SwiftUI (// sx:cle = réglage « cle », repère à retirer)" : "Metal") -----\n" + natif
        }
    }

    // MARK: outils (CLI et MCP)

    private func outil(_ nom: String, _ a: [String: Any], _ fin: @escaping (Result<Any, Error>) -> Void) {
        if catalogue.isEmpty { // interface pas encore chargée
            if attentes.count < 20 { attentes.append { [weak self] in self?.outil(nom, a, fin) } } else { fin(.failure(Erreur("interface indisponible"))) }
            return
        }
        let d = Donnees.shared
        let id = a["id"] as? String ?? ""
        let fiche = catalogue.first { $0["id"] as? String == id }
        func valeurs(_ f: [String: Any]) -> [String: Any] {
            (f["defauts"] as? [String: Any] ?? [:]).merging(d.effets[f["id"] as? String ?? ""] as? [String: Any] ?? [:]) { _, n in n }
        }
        // essais : évaluation de script, dans la seule version de développement
        if nom == "dev_js", (Bundle.main.bundleIdentifier ?? "").hasSuffix(".dev") {
            web.callAsyncJavaScript(a["code"] as? String ?? "", arguments: [:], in: nil, in: .page) { r in
                switch r {
                case .success(let v): fin(.success("\(v)"))
                case .failure(let e): fin(.failure(e))
                }
            }
            return
        }
        switch nom {
        case "shadex_list":
            fin(.success(catalogue.map { ["id": $0["id"] ?? "", "nom": $0["nom"] ?? "", "famille": $0["famille"] ?? "", "resume": $0["resume"] ?? ""] }))
        case "shadex_find":
            web.callAsyncJavaScript("return window.sx.trouver(besoin)", arguments: ["besoin": a["besoin"] as? String ?? ""], in: nil, in: .page) { fin($0) }
        case "shadex_apps": fin(.success(d.applis))
        case "shadex_get":
            guard var f = fiche else { return fin(.failure(Erreur("effet inconnu : \(id)"))) }
            f["reglages"] = valeurs(f); f["code"] = source(id)
            fin(.success(f))
        case "shadex_set":
            guard let f = fiche, let demandes = a["valeurs"] as? [String: Any] else { return fin(.failure(Erreur("effet ou valeurs manquants"))) }
            var v = valeurs(f)
            let parametres = f["parametres"] as? [[String: Any]] ?? []
            for (cle, brut) in demandes {
                guard let p = parametres.first(where: { $0["cle"] as? String == cle }) else { return fin(.failure(Erreur("paramètre inconnu : \(cle)"))) }
                let texte = "\(brut)"
                switch p["type"] as? String {
                case "plage":
                    guard let n = Double(texte), let min = (p["min"] as? NSNumber)?.doubleValue, let max = (p["max"] as? NSNumber)?.doubleValue,
                          n >= min, n <= max else { return fin(.failure(Erreur("valeur hors limites : \(cle)"))) }
                    v[cle] = n
                case "interrupteur":
                    let oui = ["true", "1", "oui"].contains(texte), non = ["false", "0", "non"].contains(texte)
                    guard oui || non else { return fin(.failure(Erreur("attendu true ou false : \(cle)"))) }
                    v[cle] = oui
                case "couleur":
                    guard texte.range(of: "^#[0-9a-fA-F]{6}$", options: .regularExpression) != nil else { return fin(.failure(Erreur("attendu #rrggbb : \(cle)"))) }
                    v[cle] = texte
                default: v[cle] = texte
                }
            }
            d.effet(id, v)
            envoyer("effet", id, v)
            fin(.success(v))
        case "shadex_screenshot":
            if fiche != nil { envoyer("choisir", id) }
            DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { [weak self] in
                self?.web.takeSnapshot(with: nil) { image, erreur in
                    guard let t = image?.tiffRepresentation, let png = NSBitmapImageRep(data: t)?.representation(using: .png, properties: [:])
                    else { return fin(.failure(erreur ?? Erreur("capture impossible"))) }
                    fin(.success(["png": png.base64EncodedString()]))
                }
            }
        case "shadex_apply":
            guard let f = fiche, let cible = a["appli"] as? String,
                  let appli = d.applis.first(where: { $0["nom"] == cible || $0["dossier"] == cible }), let dossier = appli["dossier"]
            else { return fin(.failure(Erreur("effet ou appli inconnus (voir shadex apps)"))) }
            if Agent.shared.occupe { return fin(.failure(Erreur(L("err.occupe")))) }
            let nomEffet = (f["noms"] as? [String: String])?[Langue.choisie] ?? f["nom"] as? String ?? id
            let but = (a["but"] as? String).map { " " + L("demande.pour", $0) } ?? ""
            let liste = valeurs(f).sorted { $0.key < $1.key }.map { "\($0.key) = \(($0.value as? Double).map { String(format: "%g", $0) } ?? "\($0.value)")" }.joined(separator: ", ")
            let demande = L("demande.ajout", nomEffet, id, appli["nom"] ?? "") + but + "\n" + L("demande.reglages", liste)
            envoyer("agent", ["phase": "attente", "demande": demande, "appli": appli["nom"] ?? ""])
            // l'accord reste obligatoire quand la demande vient d'un agent extérieur
            Agent.shared.lancer(demande: demande, dossier: dossier, source: source(id), accordForce: true)
            fin(.success(["etat": "demande lancée ; l'accord se donne dans la fenêtre de sHADEX"]))
        default: fin(.failure(Erreur("outil inconnu : \(nom)")))
        }
    }

    // MARK: agents et commande

    private var cheminCLI: String { Bundle.main.bundleURL.appendingPathComponent("Contents/Resources/bin/shadex").path }
    private var lienCLI: String { FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent(".local/bin/shadex").path }

    private func basculerCLI() {
        let fm = FileManager.default
        let actuel = try? fm.destinationOfSymbolicLink(atPath: lienCLI)
        // un lien posé par un autre outil reste en place
        if let actuel, !(actuel.contains("sHADEX") && actuel.hasSuffix("/Contents/Resources/bin/shadex")) { return }
        if actuel != nil { try? fm.removeItem(atPath: lienCLI) }
        if actuel == cheminCLI { return }
        try? fm.createDirectory(atPath: (lienCLI as NSString).deletingLastPathComponent, withIntermediateDirectories: true)
        try? fm.createSymbolicLink(atPath: lienCLI, withDestinationPath: cheminCLI)
    }

    private func executer(_ exe: String, _ args: [String], _ fin: @escaping (Bool) -> Void) {
        let p = Process()
        p.executableURL = URL(fileURLWithPath: exe); p.arguments = args
        p.standardOutput = FileHandle.nullDevice; p.standardError = FileHandle.nullDevice
        p.terminationHandler = { p in DispatchQueue.main.async { fin(p.terminationStatus == 0) } }
        do { try p.run() } catch { fin(false) }
    }

    private func verifierBranches() {
        for (id, _) in agents {
            guard let exe = Agent.executable(id) else { continue }
            executer(exe, ["mcp", "get", "shadex"]) { [weak self] ok in if ok { self?.branches.insert(id) } }
        }
    }

    private func brancher(_ id: String, _ fin: @escaping () -> Void) {
        guard agents.contains(where: { $0.0 == id }), let exe = Agent.executable(id) else { return fin() }
        let retrait = branches.contains(id)
        let portee = id == "claude" ? ["-s", "user"] : []
        let args = retrait ? ["mcp", "remove"] + portee + ["shadex"] : ["mcp", "add"] + portee + ["shadex", "--", cheminCLI, "mcp"]
        executer(exe, args) { [weak self] ok in
            if ok { if retrait { self?.branches.remove(id) } else { self?.branches.insert(id) } }
            fin()
        }
    }

    // MARK: apparence et menus

    private func apparence() {
        let t = Donnees.shared.prefs["theme"] as? String ?? "auto"
        NSApp.appearance = t == "light" ? NSAppearance(named: .aqua) : t == "dark" ? NSAppearance(named: .darkAqua) : nil
        fenetre?.backgroundColor = NSColor(name: nil) { a in
            a.bestMatch(from: [.darkAqua, .aqua]) == .darkAqua
                ? NSColor(srgbRed: 0.075, green: 0.075, blue: 0.086, alpha: 1) : NSColor(srgbRed: 0.925, green: 0.89, blue: 0.816, alpha: 1)
        }
    }

    private func zoomer(_ pourcent: Int) { web.pageZoom = CGFloat(min(150, max(90, pourcent))) / 100 }

    private func changerZoom(_ pas: Int) {
        let paliers = [90, 100, 110, 125, 150]
        let actuel = paliers.firstIndex(of: Donnees.shared.prefs["zoom"] as? Int ?? 100) ?? 1
        let z = pas == 0 ? 100 : paliers[max(0, min(paliers.count - 1, actuel + pas))]
        Donnees.shared.pref("zoom", z); zoomer(z); envoyer("zoom", z)
    }
    @objc private func zoomPlus() { changerZoom(1) }
    @objc private func zoomMoins() { changerZoom(-1) }
    @objc private func zoomReel() { changerZoom(0) }
    @objc private func aPropos() { About.show() }
    @objc private func maj() { UpdateEngine.shared.checkNow() }
    @objc private func reglages() { fenetre.makeKeyAndOrderFront(nil); envoyer("ouvrirReglages") }

    private func menus() {
        let barre = NSMenu()
        func menu(_ titre: String, _ elements: [NSMenuItem]) {
            let m = NSMenu(title: titre)
            elements.forEach { m.addItem($0) }
            let i = NSMenuItem(); i.submenu = m; barre.addItem(i)
        }
        func e(_ cle: String, _ action: Selector?, _ touche: String = "", _ modif: NSEvent.ModifierFlags = .command, cible: Bool = false) -> NSMenuItem {
            let i = NSMenuItem(title: L(cle), action: action, keyEquivalent: touche)
            i.keyEquivalentModifierMask = modif
            if cible { i.target = self }
            return i
        }
        menu("sHADEX", [e("about.menu", #selector(aPropos), cible: true), e("menu.maj", #selector(maj), cible: true), .separator(),
                        e("menu.reglages", #selector(reglages), ",", cible: true), .separator(),
                        e("menu.masquer", #selector(NSApplication.hide(_:)), "h"), e("menu.quitter", #selector(NSApplication.terminate(_:)), "q")])
        menu(L("menu.edition"), [e("menu.annuler", Selector(("undo:")), "z"), e("menu.retablir", Selector(("redo:")), "Z"), .separator(),
                                 e("menu.couper", #selector(NSText.cut(_:)), "x"), e("menu.copier", #selector(NSText.copy(_:)), "c"),
                                 e("menu.coller", #selector(NSText.paste(_:)), "v"), e("menu.tout", #selector(NSText.selectAll(_:)), "a")])
        menu(L("menu.presentation"), [e("menu.plus", #selector(zoomPlus), "+", .option, cible: true), e("menu.moins", #selector(zoomMoins), "-", .option, cible: true),
                                      e("menu.reel", #selector(zoomReel), "0", .option, cible: true)])
        menu(L("menu.fenetre"), [e("menu.reduire", #selector(NSWindow.performMiniaturize(_:)), "m"), e("menu.fermer", #selector(NSWindow.performClose(_:)), "w")])
        NSApp.mainMenu = barre
    }
}
