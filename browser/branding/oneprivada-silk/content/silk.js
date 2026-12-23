/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

{
  const PREF = "silk.look";
  const DIALOG = "chrome://branding/content/welcome.xhtml";

  const apply = () => {
    document.documentElement.setAttribute(
      "silk-look",
      Services.prefs.getStringPref(PREF, "") || "firefox"
    );
  };
  const open = (query = "") => window.gDialogBox.open(DIALOG + query);

  const onStartup = subject => {
    if (subject != window) {
      return;
    }
    Services.obs.removeObserver(onStartup, "browser-delayed-startup-finished");

    const item = document.createXULElement("menuitem");
    item.id = "menu_silkLook";
    document.l10n.setAttributes(item, "silk-look-menu");
    item.addEventListener("command", () => open("?look"));
    document.getElementById("menu_ToolsPopup").append(item);

    if (
      window.toolbar.visible &&
      !Services.prefs.getBoolPref("silk.welcome.done", false) &&
      !window.browsingContext.usePrivateBrowsing
    ) {
      open();
    }
  };

  apply();
  Services.prefs.addObserver(PREF, apply);
  Services.obs.addObserver(onStartup, "browser-delayed-startup-finished");
  window.addEventListener(
    "unload",
    () => Services.prefs.removeObserver(PREF, apply),
    { once: true }
  );
}
