#!/bin/bash
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.

# Creates the key that signs OnePrivada Silk updates. Run it once, on your Mac.
set -euo pipefail

key="$HOME/silk-update-key.pem"
cert="$HOME/silk-update-cert.pem"

if [ ! -e "$key" ]; then
  (umask 077 && openssl req -x509 -newkey rsa:4096 -sha384 -nodes -days 7300 \
    -subj "/CN=OnePrivada Silk updates" -keyout "$key" -out "$cert" 2>/dev/null)
fi

pbcopy < "$key"
echo "1. The PRIVATE key is copied. Add it on GitHub as a secret named SILK_UPDATE_KEY:"
echo "   https://github.com/multiporttm/SilkBrowser/settings/secrets/actions/new"
echo "   Paste it only there. Never send it in a chat or email."
read -r -p "   Press Return once the secret is saved. "
pbcopy < "$cert"
echo "2. The PUBLIC certificate is now copied. Paste it to Claude."
echo "Keep a backup of $key: without it you cannot ship updates."
