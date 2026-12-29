// swift-tools-version: 6.0
// Swift Package for Piktly (sources live in packages/swift).
import PackageDescription

let package = Package(
    name: "Piktly",
    platforms: [.iOS(.v17), .macOS(.v14), .tvOS(.v17), .watchOS(.v10), .visionOS(.v1)],
    products: [
        .library(name: "Piktly", targets: ["Piktly"]),
    ],
    targets: [
        .target(
            name: "Piktly",
            path: "packages/swift/Sources/Piktly",
            resources: [.process("Resources")]
        ),
    ]
)
