/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

// The Silk account on this computer. While signed in, text or a picture sent
// from the account's phone is copied to the clipboard here. It arrives encrypted with a
// key derived from the password, which the server never receives.

import { setTimeout, clearTimeout } from "resource://gre/modules/Timer.sys.mjs";

const SERVER_PREF = "silk.account.server";
const SEEN_PREF = "silk.account.lastClip";
const ORIGIN = "chrome://silk-account";
const REALM = "Silk account";
const POLL_MS = 5000;

const encoder = new TextEncoder();
const base64 = buffer =>
  btoa(
    Array.from(new Uint8Array(buffer), b => String.fromCharCode(b)).join("")
  );
const unbase64 = text => Uint8Array.from(atob(text), c => c.charCodeAt(0));

// The first half of the derived bits signs in; the second half decrypts.
async function derive(username, password) {
  const material = await crypto.subtle.importKey(
    "raw",
    encoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"]
  );
  const bits = new Uint8Array(
    await crypto.subtle.deriveBits(
      {
        name: "PBKDF2",
        hash: "SHA-256",
        salt: encoder.encode("silk-account-v1:" + username),
        iterations: 600000,
      },
      material,
      512
    )
  );
  return {
    authKey: Array.from(bits.slice(0, 32), b =>
      b.toString(16).padStart(2, "0")
    ).join(""),
    key: base64(bits.slice(32)),
  };
}

const serverUrl = path =>
  Services.prefs.getStringPref(SERVER_PREF) + "/api/" + path;

async function request(path, { token, body } = {}) {
  const response = await fetch(serverUrl(path), {
    method: body ? "POST" : "GET",
    credentials: "omit",
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: "Bearer " + token }),
    },
    body: body && JSON.stringify(body),
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error);
  }
  return result;
}

const savedLogins = () =>
  Services.logins.searchLoginsAsync({ origin: ORIGIN, httpRealm: REALM });

export const SilkAccount = {
  _timer: null,
  _started: false,

  async current() {
    const [login] = await savedLogins();
    return login
      ? { username: login.username, ...JSON.parse(login.password) }
      : null;
  },

  start() {
    if (!this._started) {
      this._started = true;
      this._schedule(0);
    }
  },

  async signIn(username, password, create) {
    const { authKey, key } = await derive(username, password);
    const { token } = await request(create ? "signup" : "login", {
      body: { username, authKey },
    });
    await this._forget();
    const login = Cc["@mozilla.org/login-manager/loginInfo;1"].createInstance(
      Ci.nsILoginInfo
    );
    login.init(
      ORIGIN,
      null,
      REALM,
      username,
      JSON.stringify({ token, key }),
      "",
      ""
    );
    await Services.logins.addLoginAsync(login);
    Services.prefs.clearUserPref(SEEN_PREF);
    this._schedule(0);
  },

  async signOut() {
    const account = await this.current();
    await this._forget();
    if (account) {
      await request("logout", { token: account.token, body: {} });
    }
  },

  async _forget() {
    clearTimeout(this._timer);
    for (const login of await savedLogins()) {
      await Services.logins.removeLoginAsync(login);
    }
  },

  _schedule(delay) {
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.check(), delay);
  },

  /** Copies a newly sent clip, then waits to look again while signed in. */
  async check() {
    const account = await this.current();
    if (!account) {
      return;
    }
    try {
      const seen = Services.prefs.getStringPref(SEEN_PREF, "0");
      const response = await fetch(serverUrl("clip?after=" + seen), {
        credentials: "omit",
        headers: { Authorization: "Bearer " + account.token },
      });
      if (response.status == 401) {
        await this._forget();
        return;
      }
      if (response.status == 200) {
        const data = await response.text();
        // Recorded first, so one that can't be read isn't fetched every time.
        Services.prefs.setStringPref(
          SEEN_PREF,
          response.headers.get("X-Clip-Seq")
        );
        await this._copy(data, account.key);
      }
    } catch (error) {
      console.error(error);
    }
    this._schedule(POLL_MS);
  },

  async _copy(data, key) {
    const bytes = unbase64(data);
    const cryptoKey = await crypto.subtle.importKey(
      "raw",
      unbase64(key),
      "AES-GCM",
      false,
      ["decrypt"]
    );
    const plain = new Uint8Array(
      await crypto.subtle.decrypt(
        { name: "AES-GCM", iv: bytes.subarray(0, 12) },
        cryptoKey,
        bytes.subarray(12)
      )
    );
    // The type, a newline, then the content.
    const split = plain.indexOf(10);
    const type = new TextDecoder().decode(plain.subarray(0, split));
    const content = plain.slice(split + 1);
    if (type.startsWith("image/")) {
      this._copyImage(content, type);
    } else {
      Cc["@mozilla.org/widget/clipboardhelper;1"]
        .getService(Ci.nsIClipboardHelper)
        .copyString(new TextDecoder().decode(content));
    }
    this._announce();
  },

  _copyImage(content, type) {
    const image = Cc["@mozilla.org/image/tools;1"]
      .getService(Ci.imgITools)
      .decodeImageFromArrayBuffer(content.buffer, type);
    const transferable = Cc[
      "@mozilla.org/widget/transferable;1"
    ].createInstance(Ci.nsITransferable);
    transferable.init(null);
    transferable.addDataFlavor("application/x-moz-nativeimage");
    transferable.setTransferData("application/x-moz-nativeimage", image);
    Services.clipboard.setData(
      transferable,
      null,
      Services.clipboard.kGlobalClipboard
    );
  },

  async _announce() {
    try {
      const [title, body] = await new Localization([
        "branding/silk.ftl",
      ]).formatValues([
        { id: "silk-account-copied-title" },
        { id: "silk-account-copied-body" },
      ]);
      const alert = Cc["@mozilla.org/alert-notification;1"].createInstance(
        Ci.nsIAlertNotification
      );
      alert.init(
        "silk-clip",
        "chrome://branding/content/icon64.png",
        title,
        body
      );
      Cc["@mozilla.org/alerts-service;1"]
        .getService(Ci.nsIAlertsService)
        .showAlert(alert);
    } catch (error) {
      console.error(error);
    }
  },
};
