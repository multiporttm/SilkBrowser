/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// This file contains branding-specific prefs.

pref("startup.homepage_override_url", "");
pref("startup.homepage_welcome_url", "");
pref("startup.homepage_welcome_url.additional", "");
// The time interval between checks for a new version (in seconds)
pref("app.update.interval", 86400); // 24 hours
// Give the user x seconds to react before showing the big UI. default=24 hours
pref("app.update.promptWaitTime", 86400);
// URL user can browse to manually if for some reason all update installation
// attempts fail.
pref("app.update.url.manual", "https://silk-browser.pages.dev/");
// A default value for the "More information about this update" link
// supplied in the "An update is available" page of the update wizard.
pref("app.update.url.details", "https://silk-browser.pages.dev/");

// The number of days a binary is permitted to be old
// without checking for an update.  This assumes that
// app.update.checkInstallTime is true.
pref("app.update.checkInstallTime.days", 2);

// Give the user x seconds to reboot before showing a badge on the hamburger
// button. default=immediately
pref("app.update.badgeWaitTime", 0);

// Number of usages of the web console.
// If this is less than 5, then pasting code into the web console is disabled
pref("devtools.selfxss.count", 5);

// Privacy. Tracking protection is set in distribution/policies.json.
pref("privacy.globalprivacycontrol.enabled", true);
pref("dom.security.https_only_mode", true);
// DNS over HTTPS, falling back to the system resolver.
pref("network.trr.mode", 2);
pref("browser.search.suggest.enabled", true);
pref("browser.urlbar.speculativeConnect.enabled", false);
pref("network.prefetch-next", false);
pref("network.dns.disablePrefetch", true);

// No data collection or remote experiments.
pref("datareporting.usage.uploadEnabled", false);
pref("app.shield.optoutstudies.enabled", false);

// No sponsored content, promotions or recommendations.
pref("browser.newtabpage.activity-stream.showSponsored", false);
pref("browser.newtabpage.activity-stream.showSponsoredTopSites", false);
pref("browser.newtabpage.activity-stream.feeds.section.topstories", false);
pref("browser.newtabpage.activity-stream.widgets.enabled", false);
pref("extensions.htmlaboutaddons.recommendations.enabled", false);
pref("extensions.getAddons.showPane", false);
pref("browser.discovery.enabled", false);
pref("browser.preferences.moreFromMozilla", false);
pref("browser.aboutwelcome.enabled", false);

// First-use welcome, and the window look picked there.
pref("silk.welcome.done", false);
pref("silk.look", "");

// No bookmarks bar or account button.
pref("browser.toolbars.bookmarks.visibility", "never");
pref("identity.fxaccounts.toolbar.defaultVisible", false);

// PortAI is the only sidebar chat. It takes no prompt from the address, so the
// selection and page prompt menus stay off.
pref("browser.ml.chat.enabled", true);
pref("browser.ml.chat.provider", "https://portai.multiportllc.com/");
pref("browser.ml.chat.providers", "portai");
pref("browser.ml.chat.menu", false);
pref("browser.ml.chat.page", false);
pref("browser.ml.chat.shortcuts", false);
pref("browser.newtabpage.activity-stream.default.sites", "https://duckduckgo.com/,https://www.wikipedia.org/,https://www.openstreetmap.org/");

// Internal pages are shown and typed as com.surf/ in place of about:.
pref("browser.aboutPageAlias", "com.surf/");

// The policies in Surf's own policies.json, plus the one build-mac.sh sets.
pref("browser.policies.bundled", "DisableFirefoxStudies,DisableTelemetry,AppUpdateURL,DisableAppUpdate,EnableTrackingProtection,SearchEngines,ExtensionSettings");
pref("silk.lookPicker", true);

// The built-in game.
pref("browser.pageAlias", "com.surf/8bitgame=resource://silk-game/index.html,com.surf/login=chrome://branding/content/account.xhtml,com.silk/login=chrome://branding/content/account.xhtml");

// Where the Surf account lives.
pref("silk.account.server", "https://silk-browser.pages.dev");

// The Surf website answers to this address inside Surf.
pref("browser.siteAlias", "surf.oneprivada.me=silk-browser.pages.dev");

// A playing video moves into a floating window when you switch tabs.
pref("media.videocontrols.picture-in-picture.enable-when-switching-tabs.enabled", true);

// Use less memory, for machines with 8 GB of RAM.
pref("dom.ipc.processPrelaunch.fission.number", 1);
pref("dom.ipc.processCount", 4);
pref("dom.ipc.processCount.webIsolated", 1);
pref("browser.sessionhistory.max_total_viewers", 2);
pref("browser.cache.memory.capacity", 65536);
pref("browser.tabs.min_inactive_duration_before_unload", 300000);

// No Mozilla accounts: Surf's own account is at com.surf/login.
pref("identity.fxaccounts.enabled", false);
