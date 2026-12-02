#!/usr/bin/env python3
"""행정표준코드관리시스템에서 법정동코드 전체자료 ZIP을 받아 TXT로 저장."""
from __future__ import annotations

import pathlib
import urllib.request
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "source" / "법정동코드_전체자료.txt"
URL = "https://www.code.go.kr/etc/codeFullDown.do"
BODY = b"codeseId=\xeb\xb2\x95\xec\xa0\x95\xeb\x8f\x99\xec\xbd\x94\xeb\x93\x9c"


def main() -> None:
    req = urllib.request.Request(
        URL,
        data=BODY,
        method="POST",
        headers={"Content-Type": "application/x-www-form-urlencoded"},
    )
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with urllib.request.urlopen(req, timeout=120) as res:
        data = res.read()
    with zipfile.ZipFile(__import__("io").BytesIO(data)) as zf:
        name = zf.namelist()[0]
        OUT.write_bytes(zf.read(name))
    print(f"saved {OUT} ({OUT.stat().st_size} bytes)")


if __name__ == "__main__":
    main()