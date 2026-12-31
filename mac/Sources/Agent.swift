import CryptoKit
import Foundation

/// Lance l'agent déjà installé (Claude Code, Codex) sur une COPIE du projet cible. Le projet n'est touché
/// qu'après « Appliquer » ; les fichiers d'origine sont gardés dans annulations/ pour revenir en arrière.
final class Agent {
    static let shared = Agent()
    private static let exclus: Set<String> = ["node_modules", ".git", "build", "dist", ".build", "DerivedData", "target", ".venv", "venv", ".claude", ".DS_Store"]
    private var processus: Process?
    private var copie: URL?
    private var projet: URL?
    private var empreintes: [String: String] = [:]
    private var propositions: [(chemin: String, supprime: Bool)] = []
    private var annulation: URL?
    private var tour = 0
    private var accordForce = false
    var informer: ([String: Any]) -> Void = { _ in }
    var occupe: Bool { processus != nil || copie != nil }

    static func executable(_ nom: String) -> String? {
        let maison = FileManager.default.homeDirectoryForCurrentUser.path
        return ["\(maison)/.local/bin/\(nom)", "/opt/homebrew/bin/\(nom)", "/usr/local/bin/\(nom)"]
            .first { FileManager.default.isExecutableFile(atPath: $0) }
    }

    /// Envoie la demande sans bloquer la fenêtre ; si l'agent s'est déjà fermé, c'est sa sortie qui explique pourquoi.
    private static func ecrire(_ texte: String, _ entree: Pipe) {
        DispatchQueue.global(qos: .userInitiated).async {
            try? entree.fileHandleForWriting.write(contentsOf: Data(texte.utf8))
            try? entree.fileHandleForWriting.close()
        }
    }

    /// Lit le fil de Claude Code (une ligne de JSON à la fois). Le travail est fini dès le bilan du tour : on n'attend ni la ligne
    /// « result » ni la fermeture du programme, qu'un crochet de fin (Stop) de l'utilisateur peut retenir des heures.
    private struct Fil {
        private var dernier = ""
        private(set) var texte = "", fini = false, bon = false

        /// Rend les outils appelés sur cette ligne, ou nil si ce n'est pas du JSON.
        mutating func lire(_ ligne: Data) -> [[String: Any]]? {
            guard let j = (try? JSONSerialization.jsonObject(with: ligne)) as? [String: Any] else { return nil }
            var outils: [[String: Any]] = []
            switch j["type"] as? String {
            case "assistant":
                for c in ((j["message"] as? [String: Any])?["content"] as? [[String: Any]]) ?? [] {
                    if c["type"] as? String == "text" { dernier = c["text"] as? String ?? "" }
                    if c["type"] as? String == "tool_use" { dernier = ""; outils.append(c) }
                }
            case "result": if !fini { (texte, bon, fini) = (j["result"] as? String ?? "", j["is_error"] as? Bool != true, true) }
            case "system": if !fini, j["subtype"] as? String == "post_turn_summary", !dernier.isEmpty { (texte, bon, fini) = (dernier, true, true) }
            default: break
            }
            return outils
        }
    }

    private static var analyse: Process? // fil principal seulement
    static func arreterAnalyse() { analyse?.terminate(); analyse = nil }

    /// L'agent regarde une copie de l'image, et le code du projet s'il y en a un, en lecture seule ; il rend son texte (du JSON).
    static func analyser(image: Data, consigne: String, dossier projet: String? = nil, delai secondes: Double = 300, fin: @escaping ([String: Any]) -> Void) {
        let claude = executable("claude")
        guard let exe = claude ?? executable("codex") else { return fin([:]) }
        DispatchQueue.global(qos: .userInitiated).async {
            let dossier = FileManager.default.temporaryDirectory.appendingPathComponent("shadex-photo-\(UUID().uuidString)")
            defer { try? FileManager.default.removeItem(at: dossier) }
            let p = Process(), entree = Pipe(), sortie = Pipe()
            do {
                try FileManager.default.createDirectory(at: dossier, withIntermediateDirectories: true)
                try image.write(to: dossier.appendingPathComponent("photo.jpg"))
                p.executableURL = URL(fileURLWithPath: exe)
                p.currentDirectoryURL = dossier
                p.arguments = claude != nil ? ["-p", "--output-format", "stream-json", "--verbose", "--tools", projet == nil ? "Read" : "Read,Glob,Grep", "--strict-mcp-config"] + (projet.map { ["--add-dir", $0] } ?? [])
                    : ["exec", "--sandbox", "read-only", "--skip-git-repo-check", "-i", "photo.jpg", "-"]
                var env = ProcessInfo.processInfo.environment
                env["PATH"] = "\((exe as NSString).deletingLastPathComponent):/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
                p.environment = env
                p.standardInput = entree; p.standardOutput = sortie; p.standardError = FileHandle.nullDevice
                try p.run()
                DispatchQueue.main.async { if p.isRunning { arreterAnalyse(); analyse = p } }
                ecrire("L'image est le fichier photo.jpg du dossier courant.\n\(consigne)", entree)
            } catch { return DispatchQueue.main.async { fin(["erreur": error.localizedDescription]) } }
            let delai = DispatchWorkItem { p.terminate() }
            DispatchQueue.global().asyncAfter(deadline: .now() + secondes, execute: delai)
            var texte = "", fil = Fil()
            if claude != nil {
                var tampon = Data()
                lecture: while case let d = sortie.fileHandleForReading.availableData, !d.isEmpty {
                    tampon.append(d)
                    while let n = tampon.firstIndex(of: 10) {
                        let ligne = Data(tampon[tampon.startIndex..<n])
                        tampon.removeSubrange(tampon.startIndex...n)
                        _ = fil.lire(ligne)
                        if fil.fini { p.terminate(); break lecture }
                    }
                }
                texte = fil.texte
            } else { texte = String(data: sortie.fileHandleForReading.readDataToEndOfFile(), encoding: .utf8) ?? "" }
            p.waitUntilExit(); delai.cancel()
            let ok = (fil.bon || p.terminationStatus == 0) && texte.contains("{")
            DispatchQueue.main.async { if analyse === p { analyse = nil }; fin(ok ? ["texte": texte] : ["erreur": texte.isEmpty ? L("err.agent") : String(texte.suffix(300))]) }
        }
    }

    func lancer(demande: String, dossier: String, source: String, accordForce: Bool = false) {
        guard !occupe else { return informer(["phase": "erreur", "message": L("err.occupe")]) }
        let claude = Self.executable("claude")
        guard let exe = claude ?? Self.executable("codex") else { return informer(["phase": "sansAgent"]) }
        tour += 1
        self.accordForce = accordForce
        annulation = nil
        let moi = tour
        let origine = URL(fileURLWithPath: dossier).resolvingSymlinksInPath()
        let travail = FileManager.default.temporaryDirectory.appendingPathComponent("shadex-\(UUID().uuidString)")
        projet = origine; copie = travail
        DispatchQueue.global(qos: .userInitiated).async {
            let resultat = Result { try Self.cloner(origine, vers: travail) }
            DispatchQueue.main.async {
                guard moi == self.tour else { return }
                switch resultat {
                case .failure(let e): self.echec(e.localizedDescription)
                case .success(let empreintes):
                    self.empreintes = empreintes
                    self.demarrer(exe, claude: claude != nil, travail: travail, texte: """
                    \(demande)

                    Tu travailles dans une copie du projet (le dossier courant). N'écris que dans ce dossier. \
                    Réponds à la demande en respectant le code existant, avec le moins de changements possible, \
                    et termine par un résumé de deux phrases en \(L("agent.langue")).

                    Code et fiches joints par sHADEX (modules web autonomes, et version native quand elle existe ; \
                    prends ce qui convient à la technologie du projet) :
                    \(source)
                    """, moi: moi)
                }
            }
        }
    }

    private func demarrer(_ exe: String, claude: Bool, travail: URL, texte: String, moi: Int) {
        let p = Process()
        p.executableURL = URL(fileURLWithPath: exe)
        p.currentDirectoryURL = travail
        p.arguments = claude
            ? ["-p", "--output-format", "stream-json", "--verbose", "--permission-mode", "acceptEdits",
               "--tools", "Read,Edit,Write,Glob,Grep", "--strict-mcp-config"]
            : ["exec", "--sandbox", "workspace-write", "--skip-git-repo-check", "-"]
        var env = ProcessInfo.processInfo.environment
        env["PATH"] = "\((exe as NSString).deletingLastPathComponent):/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin"
        p.environment = env
        let entree = Pipe(), sortie = Pipe()
        p.standardInput = entree; p.standardOutput = sortie; p.standardError = sortie
        var tampon = Data(), fin = "", fil = Fil()
        let file = DispatchQueue(label: "shadex.agent")
        sortie.fileHandleForReading.readabilityHandler = { h in
            let d = h.availableData
            if d.isEmpty { h.readabilityHandler = nil; return }
            file.async {
                tampon.append(d)
                while let n = tampon.firstIndex(of: 10) {
                    let ligne = Data(tampon[tampon.startIndex..<n])
                    tampon.removeSubrange(tampon.startIndex...n)
                    guard let outils = fil.lire(ligne) else {
                        fin = String((fin + (String(data: ligne, encoding: .utf8) ?? "") + "\n").suffix(600))
                        continue
                    }
                    if fil.fini { p.terminate() }
                    for c in outils {
                        let chemin = ((c["input"] as? [String: Any])?["file_path"] as? String).map { ($0 as NSString).lastPathComponent } ?? ""
                        let etape = "\(c["name"] as? String ?? "") \(chemin)"
                        DispatchQueue.main.async { if moi == self.tour { self.informer(["etape": etape]) } }
                    }
                }
            }
        }
        p.terminationHandler = { p in
            sortie.fileHandleForReading.readabilityHandler = nil
            let reste = sortie.fileHandleForReading.readDataToEndOfFile()
            file.async {
                tampon.append(reste); tampon.append(10)
                for l in tampon.split(separator: 10) { _ = fil.lire(Data(l)) }
                let texte = fil.texte.isEmpty ? fin : fil.texte, bon = fil.bon || p.terminationStatus == 0
                DispatchQueue.main.async {
                    guard moi == self.tour else { return }
                    self.processus = nil
                    if !bon { self.echec(texte.isEmpty ? L("err.agent") : texte) }
                    else { self.proposer(resume: texte) }
                }
            }
        }
        do {
            try p.run()
            processus = p
            Self.ecrire(texte, entree)
        } catch { echec(error.localizedDescription) }
    }

    private func proposer(resume: String) {
        guard let projet, let copie else { return }
        let moi = tour, avant = empreintes
        DispatchQueue.global(qos: .userInitiated).async {
            let r = Result { try Self.comparer(projet, copie, avant) }
            DispatchQueue.main.async {
                guard moi == self.tour else { return }
                switch r {
                case .failure(let e): self.echec(e.localizedDescription)
                case .success(let (fichiers, propositions)):
                    self.propositions = propositions
                    if propositions.isEmpty { self.nettoyer(); return self.informer(["phase": "vide", "resume": resume]) }
                    if !self.accordForce, Donnees.shared.prefs["accord"] as? Bool == false { return self.appliquer() }
                    self.informer(["phase": "accord", "fichiers": fichiers, "resume": String(resume.prefix(600))])
                }
            }
        }
    }

    private static func comparer(_ projet: URL, _ copie: URL, _ empreintes: [String: String]) throws -> ([[String: Any]], [(chemin: String, supprime: Bool)]) {
        var fichiers: [[String: Any]] = []
        var propositions: [(chemin: String, supprime: Bool)] = []
        let apres = try lister(copie)
        for chemin in apres.sorted() {
            let neuf = try Data(contentsOf: copie.appendingPathComponent(chemin))
            if empreintes[chemin] == empreinte(neuf) { continue }
            let (plus, moins) = ecart(try? Data(contentsOf: projet.appendingPathComponent(chemin)), neuf)
            fichiers.append(["chemin": chemin, "nouveau": empreintes[chemin] == nil, "plus": plus, "moins": moins])
            propositions.append((chemin, false))
        }
        for chemin in empreintes.keys where !apres.contains(chemin) {
            fichiers.append(["chemin": chemin, "nouveau": false, "plus": 0, "moins": ecart(try? Data(contentsOf: projet.appendingPathComponent(chemin)), Data()).1])
            propositions.append((chemin, true))
        }
        return (fichiers, propositions)
    }

    func appliquer() {
        guard let projet, let copie, processus == nil, !propositions.isEmpty else { return }
        let fm = FileManager.default
        // rien n'est écrit si un des fichiers visés a bougé depuis la copie, ou mènerait hors du projet
        for p in propositions {
            let cible = projet.appendingPathComponent(p.chemin)
            let actuel = (try? Data(contentsOf: cible)).map(Self.empreinte)
            var parent = cible.deletingLastPathComponent()
            while !fm.fileExists(atPath: parent.path) { parent = parent.deletingLastPathComponent() }
            let dedans = (parent.resolvingSymlinksInPath().path + "/").hasPrefix(projet.path + "/")
            let lien = (try? cible.resourceValues(forKeys: [.isSymbolicLinkKey]).isSymbolicLink) == true
            if actuel != empreintes[p.chemin] || !dedans || lien { return echec(L("err.change")) }
        }
        annulation = nil
        let date = ISO8601DateFormatter().string(from: Date()).replacingOccurrences(of: ":", with: "-")
        let garde = Donnees.shared.dossier.appendingPathComponent("annulations/\(date)")
        var journal: [[String: Any]] = []
        do {
            try fm.createDirectory(at: garde, withIntermediateDirectories: true)
            for p in propositions {
                let cible = projet.appendingPathComponent(p.chemin), sauve = garde.appendingPathComponent(p.chemin)
                let existait = fm.fileExists(atPath: cible.path)
                if existait {
                    try fm.createDirectory(at: sauve.deletingLastPathComponent(), withIntermediateDirectories: true)
                    try fm.copyItem(at: cible, to: sauve)
                }
                let ecrit = p.supprime ? "" : Self.empreinte(try Data(contentsOf: copie.appendingPathComponent(p.chemin)))
                journal.append(["chemin": p.chemin, "existait": existait, "ecrit": ecrit])
                annulation = garde
                (journal as NSArray).write(to: garde.appendingPathComponent("journal.plist"), atomically: true)
                if p.supprime { try fm.removeItem(at: cible) }
                else {
                    try fm.createDirectory(at: cible.deletingLastPathComponent(), withIntermediateDirectories: true)
                    let droits = try? fm.attributesOfItem(atPath: (existait ? cible : copie.appendingPathComponent(p.chemin)).path)[.posixPermissions]
                    try Data(contentsOf: copie.appendingPathComponent(p.chemin)).write(to: cible, options: .atomic)
                    if let droits { try fm.setAttributes([.posixPermissions: droits], ofItemAtPath: cible.path) }
                }
            }
        } catch {
            restaurer(journalSeul: true)
            return echec(error.localizedDescription)
        }
        nettoyer()
        self.projet = projet
        informer(["phase": "applique"])
    }

    func annuler() {
        guard let projet, let annulation, let journal = journal(annulation) else { return }
        // rien n'est rétabli si un des fichiers a été retouché depuis « Appliquer »
        for e in journal {
            guard let chemin = e["chemin"] as? String, let ecrit = e["ecrit"] as? String else { continue }
            let actuel = (try? Data(contentsOf: projet.appendingPathComponent(chemin))).map(Self.empreinte) ?? ""
            if actuel != ecrit { return echec(L("err.retouche", chemin, annulation.path)) }
        }
        if restaurer(journalSeul: false) { informer(["phase": "annule"]) }
        else { echec(L("err.retablir", annulation.path)) }
    }

    private func journal(_ dossier: URL) -> [[String: Any]]? {
        NSArray(contentsOf: dossier.appendingPathComponent("journal.plist")) as? [[String: Any]]
    }

    /// Remet les fichiers d'origine. `journalSeul` : retour arrière d'une application interrompue.
    @discardableResult
    private func restaurer(journalSeul: Bool) -> Bool {
        guard let projet, let annulation, let journal = journal(annulation) else { return false }
        var tout = true
        for e in journal {
            guard let chemin = e["chemin"] as? String else { continue }
            let cible = projet.appendingPathComponent(chemin)
            do {
                if e["existait"] as? Bool == true {
                    try Data(contentsOf: annulation.appendingPathComponent(chemin)).write(to: cible, options: .atomic)
                } else if FileManager.default.fileExists(atPath: cible.path) {
                    try FileManager.default.removeItem(at: cible) // fichier créé par cette demande
                }
            } catch { tout = false }
        }
        if tout && !journalSeul { self.annulation = nil }
        return tout
    }

    func arreter() {
        tour += 1
        processus?.terminate()
        processus = nil
        nettoyer()
    }

    private func echec(_ message: String) {
        nettoyer()
        informer(["phase": "erreur", "message": String(message.prefix(600))])
    }

    /// Efface la copie de travail temporaire que l'appli a elle-même créée.
    private func nettoyer() {
        if let copie { try? FileManager.default.removeItem(at: copie) }
        copie = nil; propositions = []; empreintes = [:]
    }

    // MARK: fichiers

    private static func lister(_ racine: URL) throws -> Set<String> {
        var out: Set<String> = []
        let base = racine.resolvingSymlinksInPath().path + "/"
        let cles: [URLResourceKey] = [.isRegularFileKey, .isDirectoryKey, .isSymbolicLinkKey]
        guard let e = FileManager.default.enumerator(at: racine, includingPropertiesForKeys: cles) else { return [] }
        for case let u as URL in e {
            let v = try u.resourceValues(forKeys: Set(cles))
            if exclus.contains(u.lastPathComponent) || u.pathExtension == "app" { if v.isDirectory == true { e.skipDescendants() }; continue }
            if v.isRegularFile == true, v.isSymbolicLink != true {
                let chemin = u.resolvingSymlinksInPath().path
                if chemin.hasPrefix(base) { out.insert(String(chemin.dropFirst(base.count))) }
            }
        }
        return out
    }

    private static func cloner(_ origine: URL, vers: URL) throws -> [String: String] {
        let fm = FileManager.default
        let fichiers = try lister(origine)
        var taille = 0
        for f in fichiers { taille += (try? origine.appendingPathComponent(f).resourceValues(forKeys: [.fileSizeKey]).fileSize) ?? 0 }
        if taille > 500_000_000 || fichiers.count > 20_000 { throw NSError(domain: "shadex", code: 1, userInfo: [NSLocalizedDescriptionKey: L("err.trop")]) }
        try fm.createDirectory(at: vers, withIntermediateDirectories: true)
        var empreintes: [String: String] = [:]
        for f in fichiers {
            let cible = vers.appendingPathComponent(f)
            try fm.createDirectory(at: cible.deletingLastPathComponent(), withIntermediateDirectories: true)
            try fm.copyItem(at: origine.appendingPathComponent(f), to: cible)
            empreintes[f] = empreinte(try Data(contentsOf: cible, options: .mappedIfSafe))
        }
        return empreintes
    }

    private static func empreinte(_ d: Data) -> String { SHA256.hash(data: d).map { String(format: "%02x", $0) }.joined() }

    private static func ecart(_ a: Data?, _ b: Data) -> (Int, Int) {
        func lignes(_ d: Data?) -> [Substring] {
            guard let d, d.count < 300_000, let s = String(data: d, encoding: .utf8) else { return [] }
            return s.split(separator: "\n", omittingEmptySubsequences: false)
        }
        let diff = lignes(b).difference(from: lignes(a))
        return (diff.insertions.count, diff.removals.count)
    }
}
