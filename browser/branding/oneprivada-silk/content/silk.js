/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

/* globals CustomizableUI */

{
  const PREF = "silk.look";
  const DIALOG = "chrome://branding/content/welcome.xhtml";

  const PAGES_SHEET = "chrome://branding/content/chrome-pages.css";

  const PAGE_FONTS = "chrome://branding/content/page-fonts.css";

  const apply = () => {
    const look = Services.prefs.getStringPref(PREF, "") || "firefox";
    document.documentElement.setAttribute("silk-look", look);
    applySheet(PAGES_SHEET, look == "chrome");
    applySheet(PAGE_FONTS, true);
  };

  const applySheet = (url, enabled) => {
    const sheets = Cc["@mozilla.org/content/style-sheet-service;1"].getService(
      Ci.nsIStyleSheetService
    );
    const uri = Services.io.newURI(url);
    if (enabled == sheets.sheetRegistered(uri, sheets.USER_SHEET)) {
      return;
    }
    if (enabled) {
      sheets.loadAndRegisterSheet(uri, sheets.USER_SHEET);
    } else {
      sheets.unregisterSheet(uri, sheets.USER_SHEET);
    }
  };

  // Chrome has a Home button next to reload.
  const addHomeButton = () => {
    if (
      Services.prefs.getStringPref(PREF, "") != "chrome" ||
      CustomizableUI.getPlacementOfWidget("home-button")
    ) {
      return;
    }
    const reload = CustomizableUI.getPlacementOfWidget("stop-reload-button");
    CustomizableUI.addWidgetToArea(
      "home-button",
      CustomizableUI.AREA_NAVBAR,
      reload ? reload.position + 1 : 0
    );
  };

  // Added once, so a button the user removes stays removed.
  const addExtraButtons = () => {
    if (Services.prefs.getBoolPref("silk.buttons.added", false)) {
      return;
    }
    for (const id of ["screenshot-button", "panic-button"]) {
      if (!CustomizableUI.getPlacementOfWidget(id)) {
        CustomizableUI.addWidgetToArea(id, CustomizableUI.AREA_NAVBAR);
      }
    }
    Services.prefs.setBoolPref("silk.buttons.added", true);
  };
  const addAccountMenu = () => {
    const item = document.createXULElement("toolbarbutton");
    item.id = "appMenu-silk-account-button";
    item.className = "subviewbutton";
    document.l10n.setAttributes(item, "silk-account-menu");
    item.addEventListener("command", () =>
      window.openTrustedLinkIn("chrome://branding/content/account.xhtml", "tab")
    );
    window.PanelMultiView.getViewNode(
      document,
      "appMenu-settings-button"
    )?.before(item);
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

    addHomeButton();
    addExtraButtons();
    addAccountMenu();
    ChromeUtils.importESModule(
      "chrome://branding/content/SilkAccount.sys.mjs"
    ).SilkAccount.start();
    Services.prefs.addObserver(PREF, addHomeButton);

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
    () => {
      Services.prefs.removeObserver(PREF, apply);
      Services.prefs.removeObserver(PREF, addHomeButton);
    },
    { once: true }
  );
}
