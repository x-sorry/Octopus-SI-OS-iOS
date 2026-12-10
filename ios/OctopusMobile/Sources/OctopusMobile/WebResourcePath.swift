import Foundation

enum WebResourcePath {
    static func resolve(_ decodedPath: String, root: URL) -> URL? {
        let resolvedRoot = root.resolvingSymlinksInPath().standardizedFileURL
        let relative = decodedPath == "/" ? "index.html" : String(decodedPath.drop(while: { $0 == "/" }))
        let candidate = resolvedRoot.appendingPathComponent(relative).standardizedFileURL
        let resolved = candidate.resolvingSymlinksInPath().standardizedFileURL
        let boundary = resolvedRoot.path.hasSuffix("/") ? resolvedRoot.path : resolvedRoot.path + "/"
        guard resolved.path.hasPrefix(boundary) else { return nil }
        return resolved
    }
}
