// Banc SwiftUI : affiche « Essai » dans une fenêtre hors de l'écran, sans prendre le focus, joue la souris
// à l'intérieur du processus et enregistre des images. Arguments : dossier, sombre|clair, scénario.
// Scénario : suite de « x,y@ms » (déplacement), « clic:x,y@ms », « glisse:x1,y1>x2,y2@ms », « vue@ms » (image).
import AppKit
import SwiftUI

typealias CaptureFenetre = @convention(c) (CGRect, UInt32, UInt32, UInt32) -> Unmanaged<CGImage>?

@main struct Banc {
    @MainActor static func main() {
        let a = CommandLine.arguments
        let app = NSApplication.shared
        app.setActivationPolicy(.prohibited)
        // sans cela, macOS bride un programme sans fenêtre visible : images figées, clics perdus
        let eveil = ProcessInfo.processInfo.beginActivity(options: [.userInitiated, .latencyCritical], reason: "banc")
        _ = eveil
        app.appearance = NSAppearance(named: a[2] == "clair" ? .aqua : .darkAqua)
        let taille = NSSize(width: 560, height: 380)
        let f = NSWindow(contentRect: NSRect(x: -4000, y: -4000, width: taille.width, height: taille.height), styleMask: [.borderless], backing: .buffered, defer: false)
        f.acceptsMouseMovedEvents = true
        let fond: Color = a[2] == "clair" ? Color(red: 0.925, green: 0.89, blue: 0.816) : Color(red: 0.075, green: 0.075, blue: 0.086)
        let h = NSHostingView(rootView: Essai().frame(width: taille.width, height: taille.height).background(fond))
        f.contentView = h
        f.orderFrontRegardless()
        f.makeFirstResponder(h)
        let capture = unsafeBitCast(dlsym(UnsafeMutableRawPointer(bitPattern: -2), "CGWindowListCreateImage"), to: CaptureFenetre?.self)
        var n = 0
        func vue() {
            guard let i = capture?(.null, 1 << 3, UInt32(f.windowNumber), 1 << 0)?.takeRetainedValue() else { return print("capture impossible") }
            let png = NSBitmapImageRep(cgImage: i).representation(using: .png, properties: [:])
            try? png?.write(to: URL(fileURLWithPath: "\(a[1])/\(a[2])-\(n).png")); n += 1
        }
        func souris(_ t: NSEvent.EventType, _ x: Double, _ y: Double) {
            let p = NSPoint(x: x * taille.width, y: (1 - y) * taille.height)
            if let e = NSEvent.mouseEvent(with: t, location: p, modifierFlags: [], timestamp: ProcessInfo.processInfo.systemUptime, windowNumber: f.windowNumber, context: nil, eventNumber: 0, clickCount: 1, pressure: t == .leftMouseUp ? 0 : 1) {
                f.sendEvent(e)
                // hors de l'écran, le serveur de fenêtres n'annonce pas le survol : on prévient les zones de suivi
                if t == .mouseMoved { survoler(e) }
            }
        }
        func survoler(_ e: NSEvent) {
            func vues(_ v: NSView) -> [NSView] { [v] + v.subviews.flatMap(vues) }
            for v in vues(h) { for z in v.trackingAreas {
                guard let o = z.owner as? NSResponder else { continue }
                if let s = NSEvent.enterExitEvent(with: .mouseEntered, location: e.locationInWindow, modifierFlags: [], timestamp: e.timestamp, windowNumber: f.windowNumber, context: nil, eventNumber: 0, trackingNumber: Int(bitPattern: Unmanaged.passUnretained(z).toOpaque()), userData: nil) { o.mouseEntered(with: s) }
                o.mouseMoved(with: e)
            } }
        }
        var fin = 0.0
        func apres(_ ms: Double, _ quoi: @escaping @MainActor () -> Void) {
            fin = max(fin, ms)
            DispatchQueue.main.asyncAfter(deadline: .now() + 0.5 + ms / 1000) { MainActor.assumeIsolated(quoi) }
        }
        func paire(_ s: Substring) -> (Double, Double) { let v = s.split(separator: ",").compactMap { Double($0) }; return (v[0], v[1]) }
        for pas in (a.count > 3 ? a[3] : "vue@0").split(separator: " ") {
            let m = pas.split(separator: "@"), ms = Double(m[1])!
            if m[0] == "vue" { apres(ms, vue) }
            else if m[0].hasPrefix("clic:") { let (x, y) = paire(m[0].dropFirst(5)); apres(ms) { souris(.mouseMoved, x, y); souris(.leftMouseDown, x, y) }; apres(ms + 60) { souris(.leftMouseUp, x, y) } }
            else if m[0].hasPrefix("tient:") { let (x, y) = paire(m[0].dropFirst(6)); apres(ms) { souris(.leftMouseDown, x, y) } }
            else if m[0].hasPrefix("glisse:") {
                let b = m[0].dropFirst(7).split(separator: ">"), (x1, y1) = paire(b[0]), (x2, y2) = paire(b[1])
                apres(ms) { souris(.leftMouseDown, x1, y1) }
                for k in 1...12 { let q = Double(k) / 12; apres(ms + q * 400) { souris(.leftMouseDragged, x1 + (x2 - x1) * q, y1 + (y2 - y1) * q) } }
                apres(ms + 900) { souris(.leftMouseUp, x2, y2) }
            } else { let (x, y) = paire(m[0]); apres(ms) { souris(.mouseMoved, x, y) } }
        }
        apres(fin + 200) { exit(0) }
        app.run()
    }
}
