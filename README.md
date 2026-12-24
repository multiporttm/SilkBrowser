<img src="./browser/branding/oneprivada-silk/content/silk-mark.svg" alt="" width="96">

# OnePrivada Silk

A privacy-first desktop web browser by Multiport, built from the
[Firefox](https://firefox.com/) source code. Silk is not made or endorsed by
Mozilla.

## Features

- **Blocking:** Firefox's tracking protection is set to Strict, and the
  first-run screen offers [uBlock Origin](https://github.com/gorhill/uBlock),
  already ticked. NordPass is ticked too.
- **Private defaults:** DuckDuckGo search without search suggestions, HTTPS-Only
  Mode, Global Privacy Control, DNS over HTTPS with a system fallback, telemetry
  and studies off, and no sponsored content.
- **Pick your look:** Chrome, Brave, Edge, Safari or Silk's own. Change it later
  under Settings → Appearance → Browser look.
- **PortAI in the sidebar:** AI chat from
  [portai.multiportllc.com](https://portai.multiportllc.com/).
- **Optional add-ons:** the first-run screen also offers Proton VPN, NordPass,
  TextBit and Hello New Tab.
- **Forget and Screenshot buttons:** clear your last five minutes, two hours or
  day, or capture a page, from the toolbar.
- **Floating video:** a playing video follows you when you switch tabs.
- **8-Bit Challenge:** built in at `com.surf/8bitgame`.
- **Lighter on memory:** fewer processes and a smaller cache, for 8 GB machines.
- **`com.surf/` addresses:** internal pages such as `com.surf/preferences` are
  shown in place of `about:` pages.

## Download

Installers for Apple Silicon Macs and 64-bit Windows are published on the
[Releases page](https://github.com/multiporttm/SilkBrowser/releases) once a build
succeeds. They are not signed with Apple or Microsoft certificates, so macOS and
Windows warn before opening them.

## Build it

On an Apple Silicon Mac, this downloads Mozilla's prebuilt engine, adds Silk's
changes and installs the app. It needs Apple's command line tools and Python
3.10 or newer. Apps built this way cannot update themselves.

```bash
bash tools/silk/build-mac.sh
```

To compile everything instead, see Mozilla's
[build documentation](https://firefox-source-docs.mozilla.org/setup/) and use:

```bash
MOZCONFIG=browser/config/mozconfigs/oneprivada-silk ./mach build
```

## Where things are

| Path | Contents |
| --- | --- |
| `browser/branding/oneprivada-silk/` | Name, icons, looks, default settings and policies |
| `tools/silk/` | Mac build script and update signing tools |
| `.github/workflows/oneprivada-silk.yml` | Installer and release builds |

The website is in
[multiporttm/oneprivada-surf](https://github.com/multiporttm/oneprivada-surf).

## License

Silk is available under the
[Mozilla Public License 2.0](https://mozilla.org/MPL/2.0/), like the code it is
built from. Third-party components keep their own licenses. Firefox and Mozilla
are trademarks of the Mozilla Foundation.
