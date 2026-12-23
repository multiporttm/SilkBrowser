// This Source Code Form is subject to the terms of the Mozilla Public
// License, v. 2.0. If a copy of the MPL was not distributed with this
// file, You can obtain one at http://mozilla.org/MPL/2.0/.

import SwiftUI

private let night = Color(red: 0.11, green: 0.04, blue: 0.27)
private let violet = Color(red: 0.44, green: 0.26, blue: 0.88)

struct ContentView: View {
  @ObservedObject var browser: Browser

  var body: some View {
    if let tab = browser.selected {
      TabView(browser: browser, tab: tab)
        .id(tab.id)
        .tint(violet)
    }
  }
}

private struct TabView: View {
  @ObservedObject var browser: Browser
  @ObservedObject var tab: Tab

  @State private var typed = ""
  @State private var confirmingClear = false
  @FocusState private var editing: Bool

  var body: some View {
    VStack(spacing: 0) {
      if tab.url == nil {
        StartPage(browser: browser, tab: tab)
      } else {
        WebView(tab: tab)
      }
      Divider()
      bar
    }
    .onAppear { typed = Address.text(for: tab.url) }
    .onChange(of: tab.url) { _, url in
      if !editing {
        typed = Address.text(for: url)
      }
    }
    .confirmationDialog("Clear all browsing data and close tabs?", isPresented: $confirmingClear) {
      Button("Clear", role: .destructive) {
        Task { await browser.clearData() }
      }
    }
  }

  private var bar: some View {
    VStack(spacing: 8) {
      HStack(spacing: 8) {
        Button {
          browser.blocking.toggle()
        } label: {
          Image(systemName: browser.blocking && browser.blockerReady ? "shield.fill" : "shield.slash")
        }
        .accessibilityLabel(browser.blocking ? "Blocking is on" : "Blocking is off")

        TextField("Search or enter address", text: $typed)
          .keyboardType(.webSearch)
          .textInputAutocapitalization(.never)
          .autocorrectionDisabled()
          .submitLabel(.go)
          .focused($editing)
          .onSubmit {
            if let url = Address.url(for: typed) {
              tab.load(url)
            }
          }
          .padding(10)
          .background(.quaternary, in: Capsule())

        Button {
          if tab.isLoading {
            tab.webView.stopLoading()
          } else {
            tab.webView.reload()
          }
        } label: {
          Image(systemName: tab.isLoading ? "xmark" : "arrow.clockwise")
        }
        .disabled(tab.url == nil)
        .accessibilityLabel(tab.isLoading ? "Stop" : "Reload")
      }

      HStack {
        Button {
          tab.webView.goBack()
        } label: {
          Image(systemName: "chevron.left")
        }
        .disabled(!tab.canGoBack)
        .accessibilityLabel("Back")
        Spacer()
        Button {
          tab.webView.goForward()
        } label: {
          Image(systemName: "chevron.right")
        }
        .disabled(!tab.canGoForward)
        .accessibilityLabel("Forward")
        Spacer()
        Button {
          browser.open(Address.portAI)
        } label: {
          Image(systemName: "sparkles")
        }
        .accessibilityLabel("PortAI")
        Spacer()
        tabsMenu
        Spacer()
        Menu {
          Button("8-Bit Challenge", systemImage: "gamecontroller") {
            if let game = Address.game {
              tab.load(game)
            }
          }
          Button("Clear browsing data", systemImage: "trash", role: .destructive) {
            confirmingClear = true
          }
        } label: {
          Image(systemName: "ellipsis.circle")
        }
        .accessibilityLabel("Menu")
      }
      .padding(.horizontal, 8)
    }
    .font(.body)
    .imageScale(.large)
    .padding(.horizontal, 12)
    .padding(.vertical, 8)
  }

  private var tabsMenu: some View {
    Menu {
      Button("New tab", systemImage: "plus") {
        browser.newTab()
      }
      Button("Close this tab", systemImage: "xmark") {
        browser.close(tab)
      }
      Divider()
      ForEach(browser.tabs) { other in
        Button(other.title.isEmpty ? "New tab" : other.title) {
          browser.selected = other
        }
      }
    } label: {
      Label("\(browser.tabs.count)", systemImage: "square.on.square")
        .labelStyle(.titleAndIcon)
    }
    .accessibilityLabel("Tabs")
  }
}

private struct StartPage: View {
  let browser: Browser
  let tab: Tab

  var body: some View {
    ZStack {
      night.ignoresSafeArea()
      VStack(spacing: 20) {
        Text("Silk")
          .font(.system(size: 52, weight: .heavy))
        Text("Ads and trackers are blocked.")
          .opacity(0.8)
        HStack(spacing: 12) {
          tile("PortAI", "sparkles") { tab.load(Address.portAI) }
          tile("8-Bit Challenge", "gamecontroller") {
            if let game = Address.game {
              tab.load(game)
            }
          }
        }
      }
      .foregroundStyle(.white)
      .padding()
    }
  }

  private func tile(_ name: String, _ symbol: String, action: @escaping () -> Void) -> some View {
    Button(action: action) {
      VStack(spacing: 8) {
        Image(systemName: symbol).font(.title)
        Text(name).font(.footnote)
      }
      .frame(width: 130, height: 90)
      .background(violet.opacity(0.5), in: RoundedRectangle(cornerRadius: 20))
    }
  }
}
