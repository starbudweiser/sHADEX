import AppKit
// Icône : squircle violet uni, trois cartes en profondeur (aplats, sans contour ni ombre).
let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: 1024, pixelsHigh: 1024, bitsPerSample: 8, samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
func rect(_ r: NSRect, _ rayon: CGFloat, _ hex: Int) {
    NSColor(srgbRed: CGFloat(hex >> 16 & 255) / 255, green: CGFloat(hex >> 8 & 255) / 255, blue: CGFloat(hex & 255) / 255, alpha: 1).setFill()
    NSBezierPath(roundedRect: r, xRadius: rayon, yRadius: rayon).fill()
}
rect(NSRect(x: 100, y: 100, width: 824, height: 824), 184, 0x4A3F78)
rect(NSRect(x: 236, y: 440, width: 400, height: 340), 64, 0x6F62A8)
rect(NSRect(x: 312, y: 342, width: 400, height: 340), 64, 0xA894F0)
rect(NSRect(x: 388, y: 244, width: 400, height: 340), 64, 0xF3EAD8)
try! rep.representation(using: .png, properties: [:])!.write(to: URL(fileURLWithPath: CommandLine.arguments[1]))
