import UIKit
import WebKit
import UniformTypeIdentifiers

private final class WeakScriptMessageHandler: NSObject, WKScriptMessageHandler {
    weak var delegate: WKScriptMessageHandler?

    init(_ delegate: WKScriptMessageHandler) {
        self.delegate = delegate
    }

    func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage
    ) {
        delegate?.userContentController(userContentController, didReceive: message)
    }
}

final class MainViewController: UIViewController, WKNavigationDelegate, WKScriptMessageHandler, UIDocumentPickerDelegate {

    private static let handlerName = "fizyaIOS"
    private static let maxBackupBytes = 5 * 1024 * 1024

    private var webView: WKWebView!
    private var currentStatusBarStyle: UIStatusBarStyle = .lightContent

    override var preferredStatusBarStyle: UIStatusBarStyle {
        return currentStatusBarStyle
    }

    override var keyCommands: [UIKeyCommand]? {
        let searchCmd = UIKeyCommand(
            title: "گەڕانی خێرا",
            action: #selector(handleCommandSearch),
            input: "k",
            modifierFlags: .command
        )
        searchCmd.wantsPriorityOverSystemBehavior = true

        let toolsCmd = UIKeyCommand(
            title: "ئامرازەکانی خوێندن",
            action: #selector(handleCommandTools),
            input: "t",
            modifierFlags: .command
        )
        toolsCmd.wantsPriorityOverSystemBehavior = true

        return [searchCmd, toolsCmd]
    }

    override var canBecomeFirstResponder: Bool {
        return true
    }

    override func viewDidLoad() {
        super.viewDidLoad()

        let defaultBg = color(hex: 0x080C17)
        view.backgroundColor = defaultBg

        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default()
        config.setURLSchemeHandler(OfflineSchemeHandler(), forURLScheme: OfflineSchemeHandler.scheme)
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.defaultWebpagePreferences.allowsContentJavaScript = true

        let userContent = WKUserContentController()
        let bridgeScript = WKUserScript(
            source: Self.bridgeBootstrapJS,
            injectionTime: .atDocumentStart,
            forMainFrameOnly: false
        )
        userContent.addUserScript(bridgeScript)
        userContent.add(WeakScriptMessageHandler(self), name: Self.handlerName)
        config.userContentController = userContent

        webView = WKWebView(frame: .zero, configuration: config)
        webView.translatesAutoresizingMaskIntoConstraints = false
        webView.navigationDelegate = self
        webView.allowsBackForwardNavigationGestures = false
        webView.isOpaque = false
        webView.backgroundColor = defaultBg
        webView.scrollView.backgroundColor = defaultBg
        webView.scrollView.bounces = false
        webView.scrollView.contentInsetAdjustmentBehavior = .never

        view.addSubview(webView)
        NSLayoutConstraint.activate([
            webView.topAnchor.constraint(equalTo: view.topAnchor),
            webView.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            webView.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            webView.trailingAnchor.constraint(equalTo: view.trailingAnchor)
        ])

        if let entryURL = URL(string: "\(OfflineSchemeHandler.origin)/index.html") {
            webView.load(URLRequest(url: entryURL))
        }
    }

    deinit {
        webView?.configuration.userContentController.removeScriptMessageHandler(forName: Self.handlerName)
    }

    // MARK: - Strict Offline WKNavigationDelegate

    func webView(
        _ webView: WKWebView,
        decidePolicyFor navigationAction: WKNavigationAction,
        decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
    ) {
        guard let url = navigationAction.request.url else {
            decisionHandler(.cancel)
            return
        }
        let scheme = url.scheme?.lowercased() ?? ""
        if scheme == OfflineSchemeHandler.scheme || scheme == "about" || scheme == "data" || scheme == "blob" {
            decisionHandler(.allow)
        } else {
            decisionHandler(.cancel)
        }
    }

    // MARK: - Native JS Bridge (window.fizyaIOS)

    func userContentController(
        _ userContentController: WKUserContentController,
        didReceive message: WKScriptMessage
    ) {
        guard message.name == Self.handlerName,
              let body = message.body as? [String: Any],
              let action = body["action"] as? String else {
            return
        }

        switch action {
        case "setTheme":
            let theme = body["theme"] as? String ?? "glass-dark"
            applyTheme(theme)
        case "printPage":
            let title = body["title"] as? String ?? "فیزیای ١٢"
            presentPrintSheet(jobTitle: title)
        case "exportBackup":
            let json = body["json"] as? String ?? "{}"
            presentBackupShareSheet(jsonString: json)
        case "importBackup":
            presentBackupDocumentPicker()
        case "haptic":
            let style = body["style"] as? String ?? "light"
            triggerHaptic(style: style)
        default:
            break
        }
    }

    private func applyTheme(_ themeId: String) {
        let bgColor: UIColor
        let statusBar: UIStatusBarStyle

        switch themeId {
        case "academic-paper", "light":
            bgColor = color(hex: 0xF7F6F2)
            statusBar = .darkContent
        case "blueprint-chalk":
            bgColor = color(hex: 0x051629)
            statusBar = .lightContent
        case "gamified-vivid":
            bgColor = color(hex: 0x10122B)
            statusBar = .lightContent
        default:
            bgColor = color(hex: 0x080C17)
            statusBar = .lightContent
        }

        view.backgroundColor = bgColor
        webView.backgroundColor = bgColor
        webView.scrollView.backgroundColor = bgColor
        currentStatusBarStyle = statusBar
        setNeedsStatusBarAppearanceUpdate()
    }

    private func presentPrintSheet(jobTitle: String) {
        let printController = UIPrintInteractionController.shared
        let printInfo = UIPrintInfo(dictionary: nil)
        printInfo.outputType = .general
        printInfo.jobName = jobTitle.isEmpty ? "فیزیای ١٢" : jobTitle
        printController.printInfo = printInfo
        printController.printFormatter = webView.viewPrintFormatter()

        if UIDevice.current.userInterfaceIdiom == .pad {
            let anchor = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
            printController.present(from: anchor, in: view, animated: true, completionHandler: nil)
        } else {
            printController.present(animated: true, completionHandler: nil)
        }
    }

    private func presentBackupShareSheet(jsonString: String) {
        let fileURL = FileManager.default.temporaryDirectory.appendingPathComponent("fizya12-backup.json")
        do {
            try jsonString.write(to: fileURL, atomically: true, encoding: .utf8)
            let activityVC = UIActivityViewController(activityItems: [fileURL], applicationActivities: nil)
            if let popover = activityVC.popoverPresentationController {
                popover.sourceView = view
                popover.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1)
                popover.permittedArrowDirections = []
            }
            present(activityVC, animated: true, completion: nil)
        } catch {
            // Silent failure if temp file cannot be written
        }
    }

    private func presentBackupDocumentPicker() {
        let types: [UTType] = [.json, .plainText]
        let picker = UIDocumentPickerViewController(forOpeningContentTypes: types, asCopy: true)
        picker.delegate = self
        picker.allowsMultipleSelection = false
        present(picker, animated: true, completion: nil)
    }

    func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
        guard let url = urls.first else { return }
        let accessed = url.startAccessingSecurityScopedResource()
        defer {
            if accessed {
                url.stopAccessingSecurityScopedResource()
            }
        }

        guard let data = try? Data(contentsOf: url),
              data.count <= Self.maxBackupBytes,
              let jsonString = String(data: data, encoding: .utf8),
              let encodedArray = try? JSONSerialization.data(withJSONObject: [jsonString]),
              let encodedArrayStr = String(data: encodedArray, encoding: .utf8) else {
            return
        }

        let js = """
        (function() {
            var arr = \(encodedArrayStr);
            if (window.__fizyaOnIOSBackupImported && arr && arr.length) {
                window.__fizyaOnIOSBackupImported(arr[0]);
            }
        })();
        """
        webView.evaluateJavaScript(js, completionHandler: nil)
    }

    private func triggerHaptic(style: String) {
        switch style {
        case "success":
            let gen = UINotificationFeedbackGenerator()
            gen.notificationOccurred(.success)
        case "error":
            let gen = UINotificationFeedbackGenerator()
            gen.notificationOccurred(.error)
        case "medium":
            let gen = UIImpactFeedbackGenerator(style: .medium)
            gen.impactOccurred()
        default:
            let gen = UIImpactFeedbackGenerator(style: .light)
            gen.impactOccurred()
        }
    }

    // MARK: - iPad Hardware Keyboard Shortcuts

    @objc private func handleCommandSearch() {
        let js = "window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));"
        webView.evaluateJavaScript(js, completionHandler: nil)
    }

    @objc private func handleCommandTools() {
        let js = "window.dispatchEvent(new KeyboardEvent('keydown', { key: 't', ctrlKey: true, bubbles: true }));"
        webView.evaluateJavaScript(js, completionHandler: nil)
    }

    // MARK: - Helpers

    private func color(hex: UInt32) -> UIColor {
        let r = CGFloat((hex >> 16) & 0xFF) / 255.0
        let g = CGFloat((hex >> 8) & 0xFF) / 255.0
        let b = CGFloat(hex & 0xFF) / 255.0
        return UIColor(red: r, green: g, blue: b, alpha: 1.0)
    }

    private static let bridgeBootstrapJS = """
    (function() {
      if (window.fizyaIOS) return;
      function send(payload) {
        try {
          if (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.fizyaIOS) {
            window.webkit.messageHandlers.fizyaIOS.postMessage(payload);
          }
        } catch (e) {}
      }
      window.fizyaIOS = {
        isIOS: function() { return true; },
        setTheme: function(theme) { send({ action: 'setTheme', theme: String(theme || 'glass-dark') }); },
        printPage: function(title) { send({ action: 'printPage', title: String(title || '') }); },
        exportBackup: function(json) { send({ action: 'exportBackup', json: String(json || '{}') }); },
        importBackup: function() { send({ action: 'importBackup' }); },
        haptic: function(style) { send({ action: 'haptic', style: String(style || 'light') }); }
      };
    })();
    """
}
