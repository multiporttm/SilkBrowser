// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

import SwiftUI
import WebKit

@MainActor
final class Browser: ObservableObject {
  @Published var tabs: [Tab] = []
  @Published var selected: Tab?
  @Published var blocking = UserDefaults.standard.object(forKey: "blocking") as? Bool ?? true {
    didSet {
      UserDefaults.standard.set(blocking, forKey: "blocking")
      applyBlocking()
      selected?.webView.reload()
    }
  }

  private var rules: WKContentRuleList?

  init() {
    newTab()
  }

  func loadBlocker() async {
    guard
      let file = Bundle.module.url(forResource: "blocklist", withExtension: "json"),
      let json = try? String(contentsOf: file, encoding: .utf8)
    else {
      return
    }
    rules = try? await WKContentRuleListStore.default().compileContentRuleList(
      forIdentifier: "silk", encodedContentRuleList: json)
    applyBlocking()
  }

  var blockerReady: Bool { rules != nil }

  private func applyBlocking() {
    for tab in tabs {
      tab.block(with: blocking ? rules : nil)
    }
  }

  @discardableResult
  func newTab() -> Tab {
    let tab = Tab(browser: self)
    tab.block(with: blocking ? rules : nil)
    tabs.append(tab)
    selected = tab
    return tab
  }

  func open(_ url: URL) {
    newTab().load(url)
  }

  func close(_ tab: Tab) {
    tabs.removeAll { $0.id == tab.id }
    if tabs.isEmpty {
      newTab()
    } else if selected?.id == tab.id {
      selected = tabs.last
    }
  }

  func clearData() async {
    await WKWebsiteDataStore.default().removeData(
      ofTypes: WKWebsiteDataStore.allWebsiteDataTypes(), modifiedSince: .distantPast)
    tabs = []
    newTab()
  }
}
