// swift-tools-version: 6.2

import PackageDescription

let package = Package(
    name: "OctopusMobile",
    platforms: [
        .iOS(.v26),
        .macOS(.v14),
    ],
    products: [
        // An xtool project should contain exactly one library product,
        // representing the main app.
        .library(
            name: "OctopusMobile",
            targets: ["OctopusMobile"]
        ),
    ],
    targets: [
        .target(
            name: "OctopusMobile",
            resources: [.copy("Resources/Web")]
        ),
    ]
)
