# Signing the Mac app with a Developer ID

The `macos` job in `.github/workflows/oneprivada-silk.yml` signs and notarizes
the app when these repository secrets exist (Settings, Secrets and variables,
Actions). They belong to the Apple developer account's owner: never commit them
or paste them into a chat.

| Secret | Value |
| --- | --- |
| `MAC_CERT_P12` | The "Developer ID Application" certificate and its private key, exported from Keychain Access as `.p12`, then `base64 -i cert.p12 \| pbcopy` |
| `MAC_CERT_PASSWORD` | The password chosen when exporting it |
| `APPLE_API_KEY` | The text of the `.p8` file of an App Store Connect API key, used only for notarizing |
| `APPLE_API_KEY_ID` | That key's ID |
| `APPLE_API_ISSUER` | The issuer ID shown above the list of keys |

The certificate owner's name and team ID are recorded in the app's signature,
where anyone can read them. Without the secrets the job signs ad-hoc, as before.
