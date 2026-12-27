"""GG GLOBAL — 200개 한정판 고유 난수 시리얼 코드 & 인쇄용 QR 일괄 생성기.

사용 예시:
  python scripts/generate_codes.py --base-url https://your-domain.example/verify.html --count 200 --prefix GG-HR1

참고:
  - 표준 라이브러리만으로 Google Sheets 가져오기용 CSV(`out/codes_master.csv`)를 생성합니다.
  - 실제 발급된 `out/` 폴더는 `.gitignore`에 의해 Git 커밋에서 제외됩니다.
  - `qrcode[pil]` 패키지가 설치되어 있으면 인쇄용 PNG QR 이미지(`out/qr_png/`)와
    공통 안내용 QR(`out/common_qr.png`)도 함께 생성합니다.
    (설치: `pip install qrcode[pil]`)
"""

from __future__ import annotations

import argparse
import csv
import secrets
from pathlib import Path

# 사람이 헷갈리기 쉬운 문자(0/O, 1/I/L)를 제외한 안전한 대문자+숫자 알파벳
ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"
HEADERS = [
    "code",
    "edition_no",
    "product_name",
    "status",
    "scan_count",
    "first_scanned_at",
    "last_scanned_at",
    "owner_name",
    "registered_at",
    "memo",
]


def generate_segment(length: int = 4) -> str:
    return "".join(secrets.choice(ALPHABET) for _ in range(length))


def generate_unique_codes(count: int, prefix: str) -> list[str]:
    if count <= 0:
        raise ValueError("count must be positive")
    normalized_prefix = prefix.strip().upper().rstrip("-")
    seen: set[str] = set()
    codes: list[str] = []
    while len(codes) < count:
        candidate = f"{normalized_prefix}-{generate_segment(4)}-{generate_segment(4)}"
        if candidate not in seen:
            seen.add(candidate)
            codes.append(candidate)
    return codes


def write_master_csv(codes: list[str], output_path: Path, product_name: str, base_url: str) -> Path:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    with output_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(HEADERS)
        for idx, code in enumerate(codes, start=1):
            edition_no = f"{idx:03d}"
            writer.writerow([code, edition_no, product_name, "active", 0, "", "", "", "", ""])

    mapping_path = output_path.with_name("qr_print_mapping.csv")
    clean_base = base_url.strip()
    sep = "&" if "?" in clean_base else "?"
    with mapping_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["edition_no", "code", "verify_url"])
        for idx, code in enumerate(codes, start=1):
            writer.writerow([f"{idx:03d}", code, f"{clean_base}{sep}code={code}"])
    return mapping_path


def try_generate_qr_images(codes: list[str], base_url: str, common_url: str, out_dir: Path) -> bool:
    try:
        import qrcode  # type: ignore
    except ImportError:
        return False

    qr_dir = out_dir / "qr_png"
    qr_dir.mkdir(parents=True, exist_ok=True)

    clean_base = base_url.strip()
    sep = "&" if "?" in clean_base else "?"
    for idx, code in enumerate(codes, start=1):
        url = f"{clean_base}{sep}code={code}"
        img = qrcode.make(url)
        img.save(qr_dir / f"{idx:03d}_{code}.png")

    if common_url:
        common_img = qrcode.make(common_url.strip())
        common_img.save(out_dir / "common_qr.png")
    return True


def main() -> None:
    parser = argparse.ArgumentParser(description="GG GLOBAL 1st Drop serial & QR generator")
    parser.add_argument("--count", type=int, default=200, help="발급할 고유 코드 수량 (기본: 200)")
    parser.add_argument("--prefix", type=str, default="GG-HR1", help="코드 접두사 (기본: GG-HR1)")
    parser.add_argument(
        "--product-name",
        type=str,
        default="Park Harang × GG GLOBAL Art Keyring",
        help="시트에 기록할 제품명",
    )
    parser.add_argument(
        "--base-url",
        type=str,
        default="https://example.com/verify.html",
        help="배포된 verify.html 주소",
    )
    parser.add_argument(
        "--common-url",
        type=str,
        default="https://example.com/index.html",
        help="박스 뒷면 공통 QR용 index.html 주소",
    )
    parser.add_argument("--out-dir", type=str, default="out", help="출력 폴더 (기본: out)")
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    codes = generate_unique_codes(args.count, args.prefix)
    master_csv = out_dir / "codes_master.csv"
    mapping_csv = write_master_csv(codes, master_csv, args.product_name, args.base_url)

    print(f"[OK] 고유 코드 {len(codes)}개 발급 완료: {master_csv}")
    print(f"[OK] 인쇄 매핑 CSV 생성 완료: {mapping_csv}")

    qr_created = try_generate_qr_images(codes, args.base_url, args.common_url, out_dir)
    if qr_created:
        print(f"[OK] 인쇄용 QR PNG 이미지 생성 완료: {out_dir / 'qr_png'}")
    else:
        print("[INFO] 'qrcode' 패키지가 없어 CSV만 생성했습니다.")
        print("       PNG QR 이미지까지 한 번에 만들려면: pip install qrcode[pil]")


if __name__ == "__main__":
    main()
