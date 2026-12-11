import AppKit

let face = CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : ""
let size = CGFloat(Int(CommandLine.arguments.count > 2 ? CommandLine.arguments[2] : "72") ?? 72)
let title = CommandLine.arguments.count > 3 ? CommandLine.arguments[3] : "Pet"

struct HostWindow {
    let number: Int
    let rect: NSRect
}

func hostWindow() -> HostWindow? {
    guard let rows = CGWindowListCopyWindowInfo([.optionOnScreenOnly, .excludeDesktopElements], kCGNullWindowID) as? [[String: Any]] else {
        return nil
    }
    var best: HostWindow?
    var bestArea: CGFloat = 0
    for row in rows {
        guard row[kCGWindowOwnerName as String] as? String == "OpenChamber" else { continue }
        guard (row[kCGWindowLayer as String] as? Int ?? 0) == 0 else { continue }
        guard let number = row[kCGWindowNumber as String] as? Int else { continue }
        guard let raw = row[kCGWindowBounds as String] as? [String: CGFloat] else { continue }
        let width = raw["Width"] ?? 0
        let height = raw["Height"] ?? 0
        guard width > 200, height > 200 else { continue }
        let cg = CGRect(x: raw["X"] ?? 0, y: raw["Y"] ?? 0, width: width, height: height)
        guard let primary = NSScreen.screens.first else { continue }
        let rect = NSRect(x: cg.origin.x, y: primary.frame.maxY - cg.origin.y - cg.height, width: cg.width, height: cg.height)
        let area = width * height
        if area > bestArea {
            bestArea = area
            best = HostWindow(number: number, rect: rect)
        }
    }
    return best
}

final class FaceView: NSView {
    let image: NSImage?
    var anchor = NSPoint.zero
    var onDrag: (() -> Void)?

    init(image: NSImage?, frame: NSRect) {
        self.image = image
        super.init(frame: frame)
    }

    required init?(coder: NSCoder) { nil }

    override func draw(_ dirtyRect: NSRect) {
        image?.draw(in: bounds)
    }

    override func mouseDown(with event: NSEvent) {
        anchor = event.locationInWindow
    }

    override func mouseDragged(with event: NSEvent) {
        guard let window else { return }
        let point = event.locationInWindow
        var origin = window.frame.origin
        origin.x += point.x - anchor.x
        origin.y += point.y - anchor.y
        window.setFrameOrigin(origin)
        onDrag?()
    }
}

let app = NSApplication.shared
app.setActivationPolicy(.accessory)
let window = NSWindow(
    contentRect: NSRect(x: 0, y: 0, width: size, height: size),
    styleMask: [.borderless],
    backing: .buffered,
    defer: false
)
window.level = .floating
window.isOpaque = false
window.backgroundColor = .clear
window.hasShadow = true
window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
window.hidesOnDeactivate = false
window.title = title
let faceView = FaceView(image: NSImage(contentsOfFile: face), frame: NSRect(x: 0, y: 0, width: size, height: size))
window.contentView = faceView

var seeded = false

func clampInside() {
    guard let host = hostWindow() else {
        window.orderOut(nil)
        return
    }
    var origin = window.frame.origin
    if !seeded {
        origin = NSPoint(x: host.rect.maxX - size - 420, y: host.rect.minY + 96)
        seeded = true
    }
    let maxX = host.rect.maxX - size
    let maxY = host.rect.maxY - size
    origin.x = min(max(origin.x, host.rect.minX), max(maxX, host.rect.minX))
    origin.y = min(max(origin.y, host.rect.minY), max(maxY, host.rect.minY))
    window.setFrameOrigin(origin)
    window.order(.above, relativeTo: host.number)
}

faceView.onDrag = clampInside
clampInside()
FileHandle.standardOutput.write(Data("pid \(ProcessInfo.processInfo.processIdentifier)\n".utf8))
Timer.scheduledTimer(withTimeInterval: 0.2, repeats: true) { _ in clampInside() }
app.run()
