import Foundation
import Network

final class LocalWebServer: @unchecked Sendable {
    private let root: URL
    private let queue = DispatchQueue(label: "com.zana.octopusmobile.webserver")
    private var listener: NWListener?

    init(root: URL) { self.root = root.resolvingSymlinksInPath().standardizedFileURL }

    func start(completion: @escaping @Sendable (Result<URL, Error>) -> Void) {
        do {
            let parameters = NWParameters.tcp
            parameters.requiredLocalEndpoint = .hostPort(host: .ipv4(.loopback), port: .any)
            let listener = try NWListener(using: parameters, on: .any)
            self.listener = listener
            listener.stateUpdateHandler = { state in
                switch state {
                case .ready:
                    guard let port = listener.port else {
                        completion(.failure(WebServerError.missingPort))
                        return
                    }
                    completion(.success(URL(string: "http://127.0.0.1:\(port.rawValue)/")!))
                case .failed(let error): completion(.failure(error))
                default: break
                }
            }
            listener.newConnectionHandler = { [weak self] connection in
                self?.serve(connection)
            }
            listener.start(queue: queue)
        } catch {
            completion(.failure(error))
        }
    }

    func stop() {
        listener?.cancel()
        listener = nil
    }

    private func serve(_ connection: NWConnection) {
        connection.start(queue: queue)
        receiveRequest(connection, accumulated: Data())
    }

    private func receiveRequest(_ connection: NWConnection, accumulated: Data) {
        connection.receive(minimumIncompleteLength: 1, maximumLength: 16_384) { [weak self] data, _, complete, error in
            guard let self else { connection.cancel(); return }
            var request = accumulated
            if let data { request.append(data) }
            if request.range(of: Data("\r\n\r\n".utf8)) != nil {
                self.respond(to: connection, request: request)
            } else if complete || error != nil || request.count > 32_768 {
                self.send(connection, status: 400, mime: "text/plain", body: Data("Bad Request".utf8))
            } else {
                self.receiveRequest(connection, accumulated: request)
            }
        }
    }

    private func respond(to connection: NWConnection, request: Data) {
        guard let header = String(data: request, encoding: .utf8),
              let firstLine = header.components(separatedBy: "\r\n").first else {
            send(connection, status: 400, mime: "text/plain", body: Data("Bad Request".utf8))
            return
        }
        let parts = firstLine.split(separator: " ")
        guard parts.count >= 2, parts[0] == "GET" || parts[0] == "HEAD" else {
            send(connection, status: 405, mime: "text/plain", body: Data("Method Not Allowed".utf8))
            return
        }
        let rawPath = String(parts[1].split(separator: "?", maxSplits: 1, omittingEmptySubsequences: false).first ?? "/")
        guard let decoded = rawPath.removingPercentEncoding else {
            send(connection, status: 400, mime: "text/plain", body: Data("Bad Path".utf8))
            return
        }
        guard let file = WebResourcePath.resolve(decoded, root: root) else {
            send(connection, status: 403, mime: "text/plain", body: Data("Forbidden".utf8))
            return
        }
        var isDirectory: ObjCBool = false
        guard FileManager.default.fileExists(atPath: file.path, isDirectory: &isDirectory) else {
            send(connection, status: 404, mime: "text/plain", body: Data("Not Found".utf8))
            return
        }
        let resolved = isDirectory.boolValue ? file.appendingPathComponent("index.html") : file
        guard let attributes = try? FileManager.default.attributesOfItem(atPath: resolved.path),
              let fileSize = (attributes[.size] as? NSNumber)?.uint64Value else {
            send(connection, status: 404, mime: "text/plain", body: Data("Not Found".utf8))
            return
        }
        let mime = Self.mimeType(for: resolved.pathExtension)
        let rangeHeader = header.components(separatedBy: "\r\n").dropFirst().compactMap { line -> (String, String)? in
            guard let separator = line.firstIndex(of: ":") else { return nil }
            return (line[..<separator].trimmingCharacters(in: .whitespaces).lowercased(), line[line.index(after: separator)...].trimmingCharacters(in: .whitespaces))
        }.first(where: { $0.0 == "range" })?.1

        if let rangeHeader {
            guard let range = ByteRangeParser.parse(rangeHeader, size: fileSize) else {
                send(connection, status: 416, mime: "text/plain", body: Data(), headers: ["Content-Range": "bytes */\(fileSize)"])
                return
            }
            do {
                let handle = try FileHandle(forReadingFrom: resolved)
                defer { try? handle.close() }
                try handle.seek(toOffset: range.lowerBound)
                let length = Int(range.upperBound - range.lowerBound + 1)
                let data = try handle.read(upToCount: length) ?? Data()
                guard data.count == length else {
                    send(connection, status: 500, mime: "text/plain", body: Data("File changed while reading".utf8))
                    return
                }
                send(connection, status: 206, mime: mime, body: parts[0] == "HEAD" ? Data() : data,
                     contentLength: length, headers: ["Content-Range": "bytes \(range.lowerBound)-\(range.upperBound)/\(fileSize)"])
            } catch {
                send(connection, status: 404, mime: "text/plain", body: Data("Not Found".utf8))
            }
            return
        }

        guard let body = try? Data(contentsOf: resolved) else {
            send(connection, status: 404, mime: "text/plain", body: Data("Not Found".utf8))
            return
        }
        send(connection, status: 200, mime: mime, body: parts[0] == "HEAD" ? Data() : body, contentLength: body.count)
    }

    private func send(_ connection: NWConnection, status: Int, mime: String, body: Data, contentLength: Int? = nil, headers: [String: String] = [:]) {
        let reason: String = switch status {
        case 200: "OK"
        case 206: "Partial Content"
        case 400: "Bad Request"
        case 403: "Forbidden"
        case 404: "Not Found"
        case 405: "Method Not Allowed"
        case 416: "Range Not Satisfiable"
        case 500: "Internal Server Error"
        default: "Error"
        }
        let length = contentLength ?? body.count
        var header = "HTTP/1.1 \(status) \(reason)\r\nContent-Type: \(mime)\r\nContent-Length: \(length)\r\nAccept-Ranges: bytes\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nConnection: close\r\n"
        for (name, value) in headers { header += "\(name): \(value)\r\n" }
        header += "\r\n"
        var response = Data(header.utf8)
        response.append(body)
        connection.send(content: response, completion: .contentProcessed { _ in connection.cancel() })
    }

    private static func mimeType(for extensionName: String) -> String {
        switch extensionName.lowercased() {
        case "html": "text/html; charset=utf-8"
        case "js", "mjs": "text/javascript; charset=utf-8"
        case "css": "text/css; charset=utf-8"
        case "json", "map": "application/json"
        case "wasm": "application/wasm"
        case "svg": "image/svg+xml"
        case "png": "image/png"
        case "jpg", "jpeg": "image/jpeg"
        case "webp": "image/webp"
        case "gif": "image/gif"
        case "ico": "image/x-icon"
        case "woff": "font/woff"
        case "woff2": "font/woff2"
        case "ttf": "font/ttf"
        case "otf": "font/otf"
        case "txt": "text/plain; charset=utf-8"
        case "pdf": "application/pdf"
        case "mp3": "audio/mpeg"
        case "m4a": "audio/mp4"
        case "aac": "audio/aac"
        case "wav": "audio/wav"
        case "ogg", "oga": "audio/ogg"
        case "opus": "audio/opus"
        case "flac": "audio/flac"
        case "mp4", "m4v": "video/mp4"
        case "mov": "video/quicktime"
        case "webm": "video/webm"
        case "avif": "image/avif"
        case "bmp": "image/bmp"
        case "heic": "image/heic"
        case "heif": "image/heif"
        default: "application/octet-stream"
        }
    }

    enum WebServerError: Error { case missingPort }
}
