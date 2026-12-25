// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

import SwiftUI
import WebKit

@MainActor
final class Tab: NSObject, ObservableObject, Identifiable {
  nonisolated let id = UUID()
  let webView: WKWebView

  @Published var url: URL?
  @Published var title = ""
  @Published var canGoBack = false
  @Published var canGoForward = false
  @Published var isLoading = false

  private var observations: [NSKeyValueObservation] = []
  private weak var browser: Browser?

  init(browser: Browser) {
    let configuration = WKWebViewConfiguration()
    configuration.allowsInlineMediaPlayback = true
    webView = WKWebView(frame: .zero, configuration: configuration)
    self.browser = browser
    super.init()

    webView.allowsBackForwardNavigationGestures = true
    webView.navigationDelegate = self
    webView.uiDelegate = self
    observe(\.url) { $0.url = $1.url }
    observe(\.title) { $0.title = $1.title ?? "" }
    observe(\.canGoBack) { $0.canGoBack = $1.canGoBack }
    observe(\.canGoForward) { $0.canGoForward = $1.canGoForward }
    observe(\.isLoading) { $0.isLoading = $1.isLoading }
  }

  private func observe<Value>(
    _ path: KeyPath<WKWebView, Value>,
    update: @escaping @MainActor (Tab, WKWebView) -> Void
  ) {
    observations.append(
      webView.observe(path) { [weak self] view, _ in
        MainActor.assumeIsolated {
          if let self {
            update(self, view)
          }
        }
      })
  }

  func load(_ target: URL) {
    url = target
    if target.isFileURL {
      webView.loadFileURL(target, allowingReadAccessTo: target.deletingLastPathComponent())
    } else {
      webView.load(URLRequest(url: target))
    }
  }

  func block(with rules: WKContentRuleList?) {
    let controller = webView.configuration.userContentController
    controller.removeAllContentRuleLists()
    if let rules {
      controller.add(rules)
    }
  }
}

extension Tab: WKNavigationDelegate, WKUIDelegate {
  func webView(
    _ webView: WKWebView,
    decidePolicyFor action: WKNavigationAction,
    decisionHandler: @escaping @MainActor (WKNavigationActionPolicy) -> Void
  ) {
    guard let target = action.request.url, let scheme = target.scheme?.lowercased() else {
      decisionHandler(.allow)
      return
    }
    if ["http", "https", "file", "about", "data", "blob"].contains(scheme) {
      decisionHandler(.allow)
      return
    }
    // Only a tap may hand an address to another app.
    if action.navigationType == .linkActivated {
      UIApplication.shared.open(target)
    }
    decisionHandler(.cancel)
  }

  func webView(
    _ webView: WKWebView,
    createWebViewWith configuration: WKWebViewConfiguration,
    for action: WKNavigationAction,
    windowFeatures: WKWindowFeatures
  ) -> WKWebView? {
    if let target = action.request.url {
      browser?.open(target)
    }
    return nil
  }
}

struct WebView: UIViewRepresentable {
  let tab: Tab

  func makeUIView(context: Context) -> WKWebView {
    tab.webView
  }

  func updateUIView(_ view: WKWebView, context: Context) {}
}
