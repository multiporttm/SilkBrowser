/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

const { AddonManager } = ChromeUtils.importESModule(
  "resource://gre/modules/AddonManager.sys.mjs"
);

const LOOK_PREF = "silk.look";
const DONE_PREF = "silk.welcome.done";
const ADDONS = {
  ublock: "ublock-origin",
  "proton-vpn": "proton-vpn-firefox-extension",
  nordpass: "nordpass-password-management",
  "hello-new-tab": "hello-new-tab-by-multiport",
  textbit: "textbit-url",
};
const lookOnly = location.search == "?look";

function show(id) {
  for (const section of document.querySelectorAll("section")) {
    section.classList.toggle("current", section.id == id);
  }
}

async function install(boxes) {
  const failed = [];
  for (const box of boxes) {
    try {
      const addon = await AddonManager.getInstallForURL(
        `https://addons.mozilla.org/firefox/downloads/latest/${ADDONS[box.value]}/latest.xpi`,
        { telemetryInfo: { source: "silk-welcome" } }
      );
      await addon.install();
      box.checked = false;
      box.disabled = true;
    } catch (ex) {
      console.error(ex);
      failed.push(box);
    }
  }
  return failed;
}

window.addEventListener("DOMContentLoaded", () => {
  show(lookOnly ? "look" : "hello");

  document.querySelector(".next").addEventListener("click", () => show("look"));

  for (const button of document.querySelectorAll(".look")) {
    button.addEventListener("click", () => {
      Services.prefs.setStringPref(LOOK_PREF, button.dataset.look);
      if (lookOnly) {
        window.close();
      } else {
        show("addons");
      }
    });
  }

  const boxes = [...document.querySelectorAll(".addon > input")];
  const installButton = document.getElementById("install");
  const skipButton = document.getElementById("skip");
  const update = () => {
    installButton.disabled = !boxes.some(box => box.checked);
  };
  for (const box of boxes) {
    box.addEventListener("change", update);
  }
  update();

  skipButton.addEventListener("click", () => window.close());
  installButton.addEventListener("click", async () => {
    installButton.disabled = true;
    const status = document.getElementById("status");
    document.l10n.setAttributes(status, "silk-addons-installing");
    if ((await install(boxes.filter(box => box.checked))).length) {
      document.l10n.setAttributes(status, "silk-addons-failed");
      update();
    } else {
      window.close();
    }
  });
});

// Closing early counts as done, so the welcome doesn't come back every launch.
window.addEventListener("unload", () => {
  if (!lookOnly) {
    Services.prefs.setBoolPref(DONE_PREF, true);
  }
});
