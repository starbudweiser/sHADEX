import Foundation

/// shadex : ligne de commande et serveur MCP. Tout passe par l'appli, sur 127.0.0.1.
let soi = URL(fileURLWithPath: Bundle.main.executablePath ?? CommandLine.arguments[0]).resolvingSymlinksInPath()
let appli = soi.deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent().deletingLastPathComponent()
let identifiant = Bundle(url: appli)?.bundleIdentifier ?? "fr.stephan.shadex"
let support = FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask)[0]
    .appendingPathComponent(identifiant.hasSuffix(".dev") ? "sHADEX Dev" : "sHADEX")

struct Panne: LocalizedError { let errorDescription: String? }

func envoyer(_ outil: String, _ args: [String: Any]) throws -> Any {
    guard let d = try? Data(contentsOf: support.appendingPathComponent("controle.json")),
          let c = try? JSONSerialization.jsonObject(with: d) as? [String: Any], let port = c["port"] as? Int, let jeton = c["jeton"] as? String
    else { throw URLError(.cannotConnectToHost) }
    var r = URLRequest(url: URL(string: "http://127.0.0.1:\(port)/")!, timeoutInterval: 30)
    r.httpMethod = "POST"
    r.setValue("Bearer \(jeton)", forHTTPHeaderField: "Authorization")
    r.httpBody = try JSONSerialization.data(withJSONObject: ["outil": outil, "args": args] as [String: Any])
    let attente = DispatchSemaphore(value: 0)
    var reponse: Data?, erreur: Error?
    URLSession.shared.dataTask(with: r) { d, _, e in reponse = d; erreur = e; attente.signal() }.resume()
    attente.wait()
    if let erreur { throw erreur }
    let j = try JSONSerialization.jsonObject(with: reponse ?? Data()) as? [String: Any] ?? [:]
    if let m = j["erreur"] as? String { throw Panne(errorDescription: m) }
    return j["resultat"] ?? [String: Any]()
}

/// Appelle l'appli, en la démarrant en arrière-plan (sans prendre le focus) si besoin.
func appeler(_ outil: String, _ args: [String: Any]) throws -> Any {
    // seule une appli absente se relance : un délai dépassé ne doit pas renvoyer la même demande
    do { return try envoyer(outil, args) } catch let e as URLError where e.code == .cannotConnectToHost {
        let p = Process()
        p.executableURL = URL(fileURLWithPath: "/usr/bin/open")
        p.arguments = ["-g", appli.path]
        try p.run(); p.waitUntilExit()
        for _ in 0..<40 {
            Thread.sleep(forTimeInterval: 0.25)
            do { return try envoyer(outil, args) } catch let e as URLError where e.code == .cannotConnectToHost {}
        }
        throw Panne(errorDescription: "sHADEX ne répond pas")
    }
}

func texte(_ o: Any) -> String {
    (try? JSONSerialization.data(withJSONObject: o, options: [.prettyPrinted, .sortedKeys, .withoutEscapingSlashes])).flatMap { String(data: $0, encoding: .utf8) } ?? "\(o)"
}

let chaine: [String: Any] = ["type": "string"]
func outilMCP(_ nom: String, _ description: String, _ proprietes: [String: Any] = [:], _ requis: [String] = []) -> [String: Any] {
    ["name": nom, "description": description, "inputSchema": ["type": "object", "properties": proprietes, "required": requis] as [String: Any]]
}
let outils = [
    outilMCP("shadex_list", "Liste les effets d'interface de sHADEX."),
    outilMCP("shadex_find", "Trouve les effets qui répondent à un besoin décrit en une phrase, du plus au moins utile (dans la langue de l'appli).", ["besoin": chaine], ["besoin"]),
    outilMCP("shadex_get", "Fiche, paramètres, réglages en cours et code d'un effet (web, et SwiftUI quand il existe).", ["id": chaine], ["id"]),
    outilMCP("shadex_set", "Règle un effet (visible aussitôt dans la fenêtre).", ["id": chaine, "valeurs": ["type": "object"]], ["id", "valeurs"]),
    outilMCP("shadex_screenshot", "Capture de la fenêtre sHADEX, avec l'effet demandé à l'écran.", ["id": chaine]),
    outilMCP("shadex_apply", "Fait ajouter un effet dans une appli cible. L'utilisateur accepte ou refuse dans la fenêtre.", ["id": chaine, "appli": chaine, "but": chaine], ["id", "appli"]),
    outilMCP("shadex_apps", "Applis cibles déclarées."),
]

func servirMCP() {
    func repondre(_ id: Any, _ cle: String, _ v: Any) {
        guard let d = try? JSONSerialization.data(withJSONObject: ["jsonrpc": "2.0", "id": id, cle: v] as [String: Any]) else { return }
        FileHandle.standardOutput.write(d + Data("\n".utf8))
    }
    while let ligne = readLine() {
        guard let j = try? JSONSerialization.jsonObject(with: Data(ligne.utf8)) as? [String: Any], let id = j["id"], let methode = j["method"] as? String else { continue }
        let p = j["params"] as? [String: Any] ?? [:]
        switch methode {
        case "initialize":
            repondre(id, "result", ["protocolVersion": p["protocolVersion"] as? String ?? "2025-06-18", "capabilities": ["tools": [String: Any]()], "serverInfo": ["name": "shadex", "version": Bundle(url: appli)?.infoDictionary?["CFBundleShortVersionString"] as? String ?? ""]] as [String: Any])
        case "ping": repondre(id, "result", [String: Any]())
        case "tools/list": repondre(id, "result", ["tools": outils])
        case "tools/call":
            let nom = p["name"] as? String ?? ""
            do {
                let r = try appeler(nom, p["arguments"] as? [String: Any] ?? [:])
                if nom == "shadex_screenshot", let png = (r as? [String: Any])?["png"] as? String {
                    repondre(id, "result", ["content": [["type": "image", "data": png, "mimeType": "image/png"]]])
                } else {
                    repondre(id, "result", ["content": [["type": "text", "text": texte(r)]]])
                }
            } catch {
                repondre(id, "result", ["content": [["type": "text", "text": error.localizedDescription]], "isError": true] as [String: Any])
            }
        default: repondre(id, "error", ["code": -32601, "message": "méthode inconnue"] as [String: Any])
        }
    }
}

var a = Array(CommandLine.arguments.dropFirst())
let commande = a.isEmpty ? "help" : a.removeFirst()
let aide = """
shadex list                      les effets
shadex find <besoin>             les effets qui y répondent
shadex show <id>                 fiche, réglages, code
shadex set <id> cle=valeur…      règle un effet
shadex preview <id> [image.png]  capture de la scène
shadex apply <id> <appli> [but]  ajoute l'effet (accord dans la fenêtre)
shadex apps                      applis cibles
shadex mcp                       serveur MCP
"""
do {
    switch commande {
    case "mcp": servirMCP()
    case "list": print(texte(try appeler("shadex_list", [:])))
    case "apps": print(texte(try appeler("shadex_apps", [:])))
    case "find" where !a.isEmpty: print(texte(try appeler("shadex_find", ["besoin": a.joined(separator: " ")])))
    case "show" where a.count == 1: print(texte(try appeler("shadex_get", ["id": a[0]])))
    case "set" where a.count >= 2:
        var v: [String: Any] = [:]
        for s in a.dropFirst() { let m = s.split(separator: "=", maxSplits: 1).map(String.init); if m.count == 2 { v[m[0]] = m[1] } }
        print(texte(try appeler("shadex_set", ["id": a[0], "valeurs": v])))
    case "preview" where a.count >= 1:
        let r = try appeler("shadex_screenshot", ["id": a[0]]) as? [String: Any]
        guard let d = Data(base64Encoded: r?["png"] as? String ?? "") else { throw Panne(errorDescription: "capture vide") }
        let sortie = URL(fileURLWithPath: a.count > 1 ? a[1] : "shadex-\(a[0]).png")
        try d.write(to: sortie); print(sortie.path)
    case "apply" where a.count >= 2:
        var args: [String: Any] = ["id": a[0], "appli": a[1]]
        if a.count > 2 { args["but"] = a.dropFirst(2).joined(separator: " ") }
        print(texte(try appeler("shadex_apply", args)))
    case "js" where a.count == 1 && identifiant.hasSuffix(".dev"): print(try appeler("dev_js", ["code": a[0]]))
    case "help", "--help", "-h": print(aide)
    default: FileHandle.standardError.write(Data((aide + "\n").utf8)); exit(2)
    }
} catch {
    FileHandle.standardError.write(Data((error.localizedDescription + "\n").utf8)); exit(1)
}
