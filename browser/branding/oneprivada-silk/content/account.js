/* This Source Code Form is subject to the terms of the Mozilla Public
 * License, v. 2.0. If a copy of the MPL was not distributed with this
 * file, You can obtain one at http://mozilla.org/MPL/2.0/. */

const { SilkAccount } = ChromeUtils.importESModule(
  "chrome://branding/content/SilkAccount.sys.mjs"
);

const ERRORS = {
  "name-taken": "silk-account-name-taken",
  "wrong-login": "silk-account-wrong-login",
  "try-later": "silk-account-try-later",
};

const $ = id => document.getElementById(id);

async function show() {
  const account = await SilkAccount.current();
  $("sign-in").hidden = !!account;
  $("signed-in").hidden = !account;
  if (account) {
    document.l10n.setArgs($("who"), { username: account.username });
  }
}

async function attempt(run) {
  const status = $("status");
  document.l10n.setAttributes(status, "silk-account-working");
  try {
    await run();
    status.removeAttribute("data-l10n-id");
    status.textContent = "";
  } catch (error) {
    console.error(error);
    document.l10n.setAttributes(
      status,
      ERRORS[error.message] || "silk-account-offline"
    );
  }
  await show();
}

addEventListener("DOMContentLoaded", () => {
  $("sign-in").addEventListener("submit", event => {
    event.preventDefault();
    const create = event.submitter?.value == "signup";
    attempt(async () => {
      await SilkAccount.signIn(
        $("username").value.trim().toLowerCase(),
        $("password").value,
        create
      );
      $("password").value = "";
    });
  });
  $("sync-tabs").checked = SilkAccount.syncsTabs;
  $("sync-tabs").addEventListener("change", event =>
    attempt(() => SilkAccount.setSyncsTabs(event.target.checked))
  );
  $("sign-out").addEventListener("click", () =>
    attempt(() => SilkAccount.signOut())
  );
  show();
});
