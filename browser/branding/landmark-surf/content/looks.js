/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

const PREF = "landmark.look";

window.addEventListener("DOMContentLoaded", () => {
  for (const button of document.querySelectorAll(".look")) {
    button.addEventListener("click", () => {
      Services.prefs.setStringPref(PREF, button.dataset.look);
      window.close();
    });
  }
});

// Closing without a choice keeps the default and doesn't ask again.
window.addEventListener("unload", () => {
  if (!Services.prefs.getStringPref(PREF, "")) {
    Services.prefs.setStringPref(PREF, "firefox");
  }
});
