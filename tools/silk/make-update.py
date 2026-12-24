#!/usr/bin/env python3
# This Source Code Form is subject to the terms of the Mozilla Public
# License, v. 2.0. If a copy of the MPL was not distributed with this
# file, You can obtain one at http://mozilla.org/MPL/2.0/.

"""Turns a packaged build into a signed complete update and its update.xml.

Runs on Linux from the top of the source tree, for every platform."""

import argparse
import configparser
import hashlib
import os
import shutil
import struct
import subprocess
import tarfile
import tempfile
import zipfile
from pathlib import Path
from xml.sax.saxutils import quoteattr

CHANNEL = "oneprivada-silk"
CERT = Path("browser/branding/oneprivada-silk/update-cert.der")
RSA_PKCS1_SHA384 = 2
SIGNATURE_SIZE = 512
MAR_INCLUDES = [
    "-Imodules/libmar/src",
    "-Iother-licenses/nsis/Contrib/CityHash/cityhash",
]


def build_mar_tool(workdir):
    objects = []
    sources = [
        "modules/libmar/tool/mar.c",
        "modules/libmar/src/mar_create.c",
        "modules/libmar/src/mar_extract.c",
        "modules/libmar/src/mar_read.c",
        "other-licenses/nsis/Contrib/CityHash/cityhash/city.cpp",
    ]
    for source in sources:
        compiler = "g++" if source.endswith(".cpp") else "gcc"
        obj = workdir / (Path(source).stem + ".o")
        subprocess.check_call(
            [compiler, "-O2", "-c", source, "-o", obj]
            + MAR_INCLUDES
            + [
                "-DNO_SIGN_VERIFY",
                f'-DMAR_CHANNEL_ID="{CHANNEL}"',
                '-DMOZ_APP_VERSION="0"',
            ]
        )
        objects.append(obj)
    mar = workdir / "mar"
    subprocess.check_call(["g++", *objects, "-o", mar])
    return mar


def unpack(package, dest):
    if zipfile.is_zipfile(package):
        with zipfile.ZipFile(package) as archive:
            archive.extractall(dest)
    else:
        with tarfile.open(package) as archive:
            archive.extractall(dest, filter="tar")
    tops = [p for p in dest.iterdir() if p.is_dir()]
    if len(tops) != 1:
        raise SystemExit(f"Expected one directory in {package}, found {tops}")
    return tops[0]


def read_application_ini(app):
    ini = app / "application.ini"
    if not ini.is_file():
        ini = app / "Contents/Resources/application.ini"
    parser = configparser.ConfigParser(interpolation=None)
    parser.read(ini)
    return parser["App"]


def add_signature(unsigned, key, workdir):
    """Returns `unsigned`, a MAR without signatures, with one signature added."""
    magic, index_offset, size, count = struct.unpack_from(">4sIQI", unsigned)
    if magic != b"MAR1" or size != len(unsigned) or count != 0:
        raise SystemExit("Expected an unsigned MAR file")

    shift = 8 + SIGNATURE_SIZE
    index = bytearray(unsigned[index_offset:])
    entry = 4
    while entry < len(index):
        (offset,) = struct.unpack_from(">I", index, entry)
        struct.pack_into(">I", index, entry, offset + shift)
        entry = index.index(b"\0", entry + 12) + 1

    head = struct.pack(">4sIQI", magic, index_offset + shift, size + shift, 1)
    head += struct.pack(">II", RSA_PKCS1_SHA384, SIGNATURE_SIZE)
    # The signature covers the whole file apart from the signature itself.
    tail = unsigned[20:index_offset] + bytes(index)

    signed_data = workdir / "signed-data"
    signed_data.write_bytes(head + tail)
    signature = subprocess.check_output([
        "openssl",
        "dgst",
        "-sha384",
        "-sign",
        key,
        signed_data,
    ])
    if len(signature) != SIGNATURE_SIZE:
        raise SystemExit("The update key must be a 4096-bit RSA key")
    verify(signed_data, signature, workdir)
    return head + signature + tail


def verify(signed_data, signature, workdir):
    """Fails unless the key matches the certificate built into the updater."""
    public_key = workdir / "public.pem"
    public_key.write_bytes(
        subprocess.check_output([
            "openssl",
            "x509",
            "-inform",
            "der",
            "-in",
            CERT,
            "-pubkey",
            "-noout",
        ])
    )
    (workdir / "signature").write_bytes(signature)
    subprocess.check_call([
        "openssl",
        "dgst",
        "-sha384",
        "-verify",
        public_key,
        "-signature",
        workdir / "signature",
        signed_data,
    ])


def attrs(values):
    return " ".join(f"{k}={quoteattr(v)}" for k, v in values.items())


def main():
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("--package", required=True, type=Path)
    args.add_argument("--key", required=True, type=Path)
    args.add_argument("--target", required=True, help="The updater's BUILD_TARGET")
    args.add_argument("--release", required=True, help="Silk release number")
    args.add_argument("--url-base", required=True)
    args.add_argument("--out", required=True, type=Path)
    args = args.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory() as tmp:
        workdir = Path(tmp)
        (workdir / "unpacked").mkdir()
        app = unpack(args.package, workdir / "unpacked")
        ini = read_application_ini(app)
        unsigned = workdir / "unsigned.mar"
        env = dict(
            os.environ,
            MAR=str(build_mar_tool(workdir)),
            MAR_CHANNEL_ID=CHANNEL,
            MOZ_PRODUCT_VERSION=ini["Version"],
        )
        subprocess.check_call(
            [
                shutil.which("bash"),
                "tools/update-packaging/make_full_update.sh",
                unsigned,
                app,
                ini["Name"].lower(),
            ],
            env=env,
        )
        data = add_signature(unsigned.read_bytes(), args.key, workdir)

    name = f"silk-{args.release}-{args.target}.complete.mar"
    (args.out / name).write_bytes(data)
    update = {
        "type": "minor",
        "displayVersion": f"Silk {args.release}",
        "appVersion": ini["Version"],
        "platformVersion": ini["Version"],
        "buildID": ini["BuildID"],
        "detailsURL": "https://silk-browser.pages.dev/",
    }
    patch = {
        "type": "complete",
        "URL": f"{args.url_base}/{name}",
        "hashFunction": "sha512",
        "hashValue": hashlib.sha512(data).hexdigest(),
        "size": str(len(data)),
    }
    (args.out / f"update-{args.target}.xml").write_text(
        f'<?xml version="1.0"?>\n<updates>\n  <update {attrs(update)}>\n'
        f"    <patch {attrs(patch)}/>\n  </update>\n</updates>\n"
    )


if __name__ == "__main__":
    main()
