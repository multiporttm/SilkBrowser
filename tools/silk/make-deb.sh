#!/bin/bash
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.
#
# Makes a .deb for Ubuntu and Zorin OS from the built package.
# Usage: make-deb.sh <package.tar.xz> <release number> <output.deb>

set -eu -o pipefail

tarball=$1
release=$2
out=$3
srcdir=$(cd "$(dirname "$0")/../.." && pwd)
name=oneprivada-surf
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
root=$work/root

mkdir -p "$root/opt/$name" "$root/usr/bin" "$root/usr/share/applications" \
  "$root/etc/apparmor.d" "$root/DEBIAN" "$work/unpacked"
chmod 755 "$root"

tar -xf "$tarball" -C "$work/unpacked"
app=("$work"/unpacked/*)
cp -a "${app[0]}/." "$root/opt/$name/"
binary=$(sed -n 's/^RemotingName=//p' "$root/opt/$name/application.ini")
# Named by --with-app-name; a local build without it keeps "firefox".
program=oneprivada-silk
[ -x "$root/opt/$name/$program" ] || program=firefox
test -x "$root/opt/$name/$program"
ln -s "/opt/$name/$program" "$root/usr/bin/$name"

for size in 16 22 24 32 48 64 128 256; do
  icons=$root/usr/share/icons/hicolor/${size}x${size}/apps
  mkdir -p "$icons"
  cp "$srcdir/browser/branding/oneprivada-silk/default$size.png" "$icons/$name.png"
done

cat > "$root/usr/share/applications/$name.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=OnePrivada Surf
GenericName=Web Browser
Comment=A private web browser
Exec=$name %u
Icon=$name
Terminal=false
Categories=Network;WebBrowser;
MimeType=text/html;application/xhtml+xml;x-scheme-handler/http;x-scheme-handler/https;
StartupNotify=true
StartupWMClass=${binary:-$program}
Actions=new-window;new-private-window;

[Desktop Action new-window]
Name=New Window
Exec=$name --new-window

[Desktop Action new-private-window]
Name=New Private Window
Exec=$name --private-window
EOF

# Ubuntu only lets programs with a profile use the sandbox's user namespaces.
cat > "$root/etc/apparmor.d/$name" <<EOF
abi <abi/4.0>,
include <tunables/global>

profile $name /opt/$name/$program flags=(unconfined) {
  userns,

  include if exists <local/$name>
}
EOF

version=$(sed -n 's/^Version=//p' "$root/opt/$name/application.ini")
cat > "$root/DEBIAN/control" <<EOF
Package: $name
Version: $version+surf$release
Architecture: amd64
Maintainer: OnePrivada <support@multiportllc.com>
Installed-Size: $(du -sk "$root" | cut -f1)
Depends: libgtk-3-0t64 | libgtk-3-0, libasound2t64 | libasound2, libx11-xcb1, libdbus-1-3, libxtst6
Recommends: libavcodec-extra | libavcodec61 | libavcodec60
Provides: www-browser, x-www-browser
Section: web
Priority: optional
Homepage: https://silk-browser.pages.dev/
Description: OnePrivada Surf web browser
 A private web browser built from the Firefox source code.
EOF
echo "/etc/apparmor.d/$name" > "$root/DEBIAN/conffiles"

cat > "$root/DEBIAN/postinst" <<EOF
#!/bin/sh
set -e
if [ "\$1" = configure ] && [ -d /sys/kernel/security/apparmor ] &&
  command -v apparmor_parser > /dev/null; then
  apparmor_parser -r -T -W /etc/apparmor.d/$name || true
fi
EOF
chmod 755 "$root/DEBIAN/postinst"

dpkg-deb --root-owner-group -Zxz --build "$root" "$out"
