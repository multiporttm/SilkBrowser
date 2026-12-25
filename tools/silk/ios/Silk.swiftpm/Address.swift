// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

import Foundation

enum Address {
  static let game = Bundle.module.url(forResource: "game", withExtension: "html")
  static let portAI = URL(string: "https://portai.multiportllc.com/")!

  private static let siteShown = "silk.oneprivada.me"
  private static let siteReal = "silk-browser.pages.dev"

  static func url(for typed: String) -> URL? {
    var text = typed.trimmingCharacters(in: .whitespacesAndNewlines)
    if text.isEmpty {
      return nil
    }
    if text.lowercased() == "com.surf/8bitgame" {
      return game
    }
    text = text.replacingOccurrences(of: siteShown, with: siteReal)
    let lower = text.lowercased()
    if lower.hasPrefix("http://") || lower.hasPrefix("https://") {
      return URL(string: text)
    }
    let host = text.prefix { $0 != "/" }
    if !text.contains(" "), host.contains("."), let url = URL(string: "https://" + text) {
      return url
    }
    var search = URLComponents(string: "https://duckduckgo.com/")!
    search.queryItems = [URLQueryItem(name: "q", value: text)]
    return search.url
  }

  static func text(for url: URL?) -> String {
    guard let url else {
      return ""
    }
    if url.isFileURL {
      return "com.surf/8bitgame"
    }
    return url.absoluteString.replacingOccurrences(of: siteReal, with: siteShown)
  }
}
