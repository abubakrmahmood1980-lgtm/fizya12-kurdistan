import Foundation
import WebKit

/// 100% Offline WKURLSchemeHandler serving bundled web assets from Bundle.main/www
/// over the custom virtual origin `fizya12://app/`.
final class OfflineSchemeHandler: NSObject, WKURLSchemeHandler {

    static let scheme = "fizya12"
    static let host = "app"
    static let origin = "fizya12://app"

    private let wwwRootURL: URL?

    override init() {
        self.wwwRootURL = Bundle.main.url(forResource: "www", withExtension: nil)?.standardizedFileURL
        super.init()
    }

    func webView(_ webView: WKWebView, start urlSchemeTask: WKURLSchemeTask) {
        guard let url = urlSchemeTask.request.url else {
            respond(task: urlSchemeTask, url: URL(string: "\(Self.origin)/")!, statusCode: 403, mime: "text/plain", data: Data())
            return
        }

        guard url.scheme?.lowercased() == Self.scheme,
              url.host?.lowercased() == Self.host,
              let rootURL = wwwRootURL else {
            respond(task: urlSchemeTask, url: url, statusCode: 403, mime: "text/plain", data: Data())
            return
        }

        var relativePath = url.path
        while relativePath.hasPrefix("/") {
            relativePath.removeFirst()
        }
        if relativePath.isEmpty {
            relativePath = "index.html"
        }

        if relativePath.contains("..") {
            respond(task: urlSchemeTask, url: url, statusCode: 403, mime: "text/plain", data: Data())
            return
        }

        let targetURL = rootURL.appendingPathComponent(relativePath).standardizedFileURL
        let rootPrefix = rootURL.path.hasSuffix("/") ? rootURL.path : rootURL.path + "/"
        guard targetURL.path.hasPrefix(rootPrefix) else {
            respond(task: urlSchemeTask, url: url, statusCode: 403, mime: "text/plain", data: Data())
            return
        }

        guard let fileData = try? Data(contentsOf: targetURL) else {
            respond(task: urlSchemeTask, url: url, statusCode: 404, mime: "text/plain; charset=utf-8", data: Data())
            return
        }

        let contentType = Self.contentType(forPath: relativePath)
        respond(task: urlSchemeTask, url: url, statusCode: 200, mime: contentType, data: fileData)
    }

    func webView(_ webView: WKWebView, stop urlSchemeTask: WKURLSchemeTask) {
        // Responses are served synchronously from local Bundle.main, so no in-flight async work remains.
    }

    private func respond(
        task: WKURLSchemeTask,
        url: URL,
        statusCode: Int,
        mime: String,
        data: Data
    ) {
        let headers: [String: String] = [
            "Content-Type": mime,
            "Content-Length": "\(data.count)",
            "Access-Control-Allow-Origin": Self.origin,
            "Cache-Control": "no-cache"
        ]
        if let response = HTTPURLResponse(
            url: url,
            statusCode: statusCode,
            httpVersion: "HTTP/1.1",
            headerFields: headers
        ) {
            task.didReceive(response)
        } else {
            let fallback = URLResponse(
                url: url,
                mimeType: mime,
                expectedContentLength: data.count,
                textEncodingName: mime.contains("utf-8") ? "utf-8" : nil
            )
            task.didReceive(fallback)
        }
        task.didReceive(data)
        task.didFinish()
    }

    private static func contentType(forPath path: String) -> String {
        let ext = (path as NSString).pathExtension.lowercased()
        switch ext {
        case "html", "htm": return "text/html; charset=utf-8"
        case "js", "mjs", "cjs": return "application/javascript; charset=utf-8"
        case "css": return "text/css; charset=utf-8"
        case "svg": return "image/svg+xml; charset=utf-8"
        case "json", "webmanifest": return "application/json; charset=utf-8"
        case "png": return "image/png"
        case "jpg", "jpeg": return "image/jpeg"
        case "webp": return "image/webp"
        case "gif": return "image/gif"
        case "ico": return "image/x-icon"
        case "ttf": return "font/ttf"
        case "otf": return "font/otf"
        case "woff": return "font/woff"
        case "woff2": return "font/woff2"
        default: return "application/octet-stream"
        }
    }
}
