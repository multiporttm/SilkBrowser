/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

{
  const PREF = "landmark.look";
  const DIALOG = "chrome://branding/content/looks.xhtml";

  const apply = () => {
    document.documentElement.setAttribute(
      "landmark-look",
      Services.prefs.getStringPref(PREF, "") || "firefox"
    );
  };
  const choose = () => window.gDialogBox.open(DIALOG);

  const onStartup = subject => {
    if (subject != window) {
      return;
    }
    Services.obs.removeObserver(onStartup, "browser-delayed-startup-finished");

    const item = document.createXULElement("menuitem");
    item.id = "menu_landmarkLook";
    document.l10n.setAttributes(item, "landmark-look-menu");
    item.addEventListener("command", choose);
    document.getElementById("menu_ToolsPopup").append(item);

    if (
      window.toolbar.visible &&
      !Services.prefs.getStringPref(PREF, "") &&
      !window.browsingContext.usePrivateBrowsing
    ) {
      choose();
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
