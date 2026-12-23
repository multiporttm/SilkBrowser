// swift-tools-version: 5.9

import AppleProductTypes
import PackageDescription

let package = Package(
  name: "Silk",
  platforms: [.iOS("17.0")],
  products: [
    .iOSApplication(
      name: "Silk",
      targets: ["AppModule"],
      bundleIdentifier: "me.oneprivada.silk",
      displayVersion: "1.0",
      bundleVersion: "1",
      appIcon: .asset("AppIcon"),
      accentColor: .presetColor(.purple),
      supportedDeviceFamilies: [.pad, .phone],
      supportedInterfaceOrientations: [
        .portrait,
        .landscapeRight,
        .landscapeLeft,
        .portraitUpsideDown(.when(deviceFamilies: [.pad])),
      ]
    )
  ],
  targets: [
    .executableTarget(name: "AppModule", path: ".", resources: [.process("Resources")])
  ]
)
