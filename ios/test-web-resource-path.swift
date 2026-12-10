import Foundation

@main
struct WebResourcePathTests {
    static func main() throws {
        let base = FileManager.default.temporaryDirectory.appendingPathComponent("octopus-web-path-\(UUID().uuidString)", isDirectory: true)
        let root = base.appendingPathComponent("web", isDirectory: true)
        let outside = base.appendingPathComponent("outside.txt")
        try FileManager.default.createDirectory(at: root, withIntermediateDirectories: true)
        try Data("index".utf8).write(to: root.appendingPathComponent("index.html"))
        try Data("private".utf8).write(to: outside)
        try FileManager.default.createSymbolicLink(at: root.appendingPathComponent("escape.txt"), withDestinationURL: outside)
        let rootAlias = base.appendingPathComponent("web-alias", isDirectory: true)
        try FileManager.default.createSymbolicLink(at: rootAlias, withDestinationURL: root)
        defer { try? FileManager.default.removeItem(at: base) }

        precondition(WebResourcePath.resolve("/", root: root)?.lastPathComponent == "index.html")
        precondition(WebResourcePath.resolve("/index.html", root: root)?.path == root.appendingPathComponent("index.html").path)
        precondition(WebResourcePath.resolve("/../outside.txt", root: root) == nil)
        precondition(WebResourcePath.resolve("/%2e%2e/outside.txt".removingPercentEncoding!, root: root) == nil)
        precondition(WebResourcePath.resolve("/escape.txt", root: root) == nil)
        precondition(WebResourcePath.resolve("/index.html", root: rootAlias)?.lastPathComponent == "index.html")
        print("Web resource path guard: traversal, encoded traversal, symlink escape and valid root alias passed.")
    }
}
