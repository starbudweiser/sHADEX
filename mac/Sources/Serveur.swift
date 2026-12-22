import Foundation
import Network

/// Serveur local de pilotage (CLI et MCP) : 127.0.0.1 seulement, jeton tiré à chaque lancement.
final class Serveur {
    private var ecoute: NWListener?
    private let jeton = UUID().uuidString + UUID().uuidString
    var traiter: (String, [String: Any], @escaping (Result<Any, Error>) -> Void) -> Void = { _, _, fin in fin(.success([:])) }

    func demarrer() {
        let p = NWParameters.tcp
        p.requiredLocalEndpoint = NWEndpoint.hostPort(host: "127.0.0.1", port: .any)
        guard let l = try? NWListener(using: p) else { return }
        ecoute = l
        l.stateUpdateHandler = { [weak self] e in
            guard case .ready = e, let self, let port = l.port?.rawValue else { return }
            let fichier = Donnees.shared.dossier.appendingPathComponent("controle.json")
            let d = try? JSONSerialization.data(withJSONObject: ["port": Int(port), "jeton": self.jeton])
            FileManager.default.createFile(atPath: fichier.path, contents: d, attributes: [.posixPermissions: 0o600])
        }
        l.newConnectionHandler = { [weak self] c in c.start(queue: .main); self?.lire(c, Data()) }
        l.start(queue: .main)
    }

    func arreter() {
        ecoute?.cancel()
        Donnees.shared.ecrire([String: Any](), "controle.json") // port et jeton effacés
    }

    private func lire(_ c: NWConnection, _ tampon: Data) {
        c.receive(minimumIncompleteLength: 1, maximumLength: 65_536) { [weak self] d, _, fini, erreur in
            guard let self else { return }
            var tout = tampon
            if let d { tout.append(d) }
            if tout.count > 1_000_000 || erreur != nil { return c.cancel() }
            if let sep = tout.range(of: Data("\r\n\r\n".utf8)), let tete = String(data: tout[..<sep.lowerBound], encoding: .utf8) {
                let lignes = tete.components(separatedBy: "\r\n")
                func entete(_ n: String) -> String? {
                    lignes.first { $0.lowercased().hasPrefix(n + ":") }.map { $0.dropFirst(n.count + 1).trimmingCharacters(in: .whitespaces) }
                }
                let longueur = max(0, Int(entete("content-length") ?? "") ?? 0)
                if tout.count - sep.upperBound >= longueur {
                    guard entete("authorization") == "Bearer \(self.jeton)" else { return self.repondre(c, "403 Forbidden", ["erreur": "jeton"]) }
                    let j = (try? JSONSerialization.jsonObject(with: tout[sep.upperBound...])) as? [String: Any] ?? [:]
                    self.traiter(j["outil"] as? String ?? "", j["args"] as? [String: Any] ?? [:]) { r in
                        switch r {
                        case .success(let v): self.repondre(c, "200 OK", ["resultat": v])
                        case .failure(let e): self.repondre(c, "200 OK", ["erreur": e.localizedDescription])
                        }
                    }
                    return
                }
            }
            if fini { c.cancel() } else { self.lire(c, tout) }
        }
    }

    private func repondre(_ c: NWConnection, _ statut: String, _ corps: [String: Any]) {
        let d = (try? JSONSerialization.data(withJSONObject: corps)) ?? Data()
        var r = Data("HTTP/1.1 \(statut)\r\nContent-Type: application/json\r\nContent-Length: \(d.count)\r\nConnection: close\r\n\r\n".utf8)
        r.append(d)
        c.send(content: r, completion: .contentProcessed { _ in c.cancel() })
    }
}
