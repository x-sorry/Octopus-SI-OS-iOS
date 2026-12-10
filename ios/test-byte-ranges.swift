import Foundation

@main
struct ByteRangeTests {
    static func main() {
        let valid: [(String, UInt64, ClosedRange<UInt64>)] = [
            ("bytes=0-4", 10, 0...4),
            ("bytes=7-", 10, 7...9),
            ("bytes=-3", 10, 7...9),
            ("bytes=-99", 10, 0...9),
            ("bytes=7-99", 10, 7...9),
            ("bytes=0-0", 10, 0...0),
        ]
        for (header, size, expected) in valid {
            precondition(ByteRangeParser.parse(header, size: size) == expected, "Unexpected parse for \(header)")
        }
        let invalid: [(String, UInt64)] = [
            ("items=0-1", 10),
            ("bytes=10-12", 10),
            ("bytes=8-3", 10),
            ("bytes=-0", 10),
            ("bytes=0-a", 10),
            ("bytes=0-1,4-5", 10),
            ("bytes=0-1", 0),
        ]
        for (header, size) in invalid {
            precondition(ByteRangeParser.parse(header, size: size) == nil, "Unexpected acceptance for \(header)")
        }
        print("Byte-range parser: 6 valid and 7 invalid/suffix cases passed.")
    }
}
