import Foundation

enum ByteRangeParser {
    static func parse(_ header: String, size: UInt64) -> ClosedRange<UInt64>? {
        guard size > 0, header.lowercased().hasPrefix("bytes=") else { return nil }
        let specification = header.dropFirst(6).trimmingCharacters(in: .whitespaces)
        guard !specification.contains(","), let separator = specification.firstIndex(of: "-") else { return nil }
        let first = specification[..<separator]
        let last = specification[specification.index(after: separator)...]
        if first.isEmpty {
            guard let suffixLength = UInt64(last), suffixLength > 0 else { return nil }
            return max(0, size - min(size, suffixLength))...(size - 1)
        }
        guard let start = UInt64(first), start < size else { return nil }
        let end: UInt64
        if last.isEmpty {
            end = size - 1
        } else {
            guard let requestedEnd = UInt64(last) else { return nil }
            end = min(requestedEnd, size - 1)
        }
        guard end >= start else { return nil }
        return start...end
    }
}
