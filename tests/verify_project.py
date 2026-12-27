"""GG GLOBAL 1st Drop 자동 검증 테스트."""

from __future__ import annotations

import csv
import re
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "scripts"))

import generate_codes  # noqa: E402


CODE_RE = re.compile(r"^GG-HR1-[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$")


class TestGenerateCodes(unittest.TestCase):
    def test_200_unique_valid_codes(self) -> None:
        codes = generate_codes.generate_unique_codes(200, "GG-HR1")
        self.assertEqual(len(codes), 200)
        self.assertEqual(len(set(codes)), 200)
        for code in codes:
            self.assertRegex(code, CODE_RE)
            for forbidden in ("0", "O", "1", "I", "L"):
                # 접두사 GG-HR1 이후 난수 구간에만 혼동 문자 금지 검사
                suffix = code[len("GG-HR1-") :]
                self.assertNotIn(forbidden, suffix)

    def test_csv_export_schema(self) -> None:
        codes = generate_codes.generate_unique_codes(5, "GG-HR1")
        with tempfile.TemporaryDirectory() as tmp:
            master = Path(tmp) / "codes_master.csv"
            mapping = generate_codes.write_master_csv(
                codes,
                master,
                "Park Harang × GG GLOBAL Art Keyring",
                "https://example.com/verify.html",
            )
            self.assertTrue(master.exists())
            self.assertTrue(mapping.exists())

            with master.open("r", encoding="utf-8-sig") as f:
                rows = list(csv.reader(f))
            self.assertEqual(rows[0], generate_codes.HEADERS)
            self.assertEqual(len(rows) - 1, 5)
            self.assertEqual(rows[1][1], "001")
            self.assertEqual(rows[1][3], "active")
            self.assertEqual(rows[1][4], "0")

            with mapping.open("r", encoding="utf-8-sig") as f:
                map_rows = list(csv.reader(f))
            self.assertEqual(map_rows[0], ["edition_no", "code", "verify_url"])
            self.assertEqual(len(map_rows) - 1, 5)
            self.assertIn("?code=" + codes[0], map_rows[1][2])


class TestProjectIntegrity(unittest.TestCase):
    def test_required_files_exist(self) -> None:
        required = [
            "SPEC.md",
            "README.md",
            ".gitignore",
            "index.html",
            "verify.html",
            "assets/site-config.js",
            "assets/i18n.js",
            "assets/styles.css",
            "assets/app.js",
            "backend/Code.gs",
            "scripts/generate_codes.py",
        ]
        for rel in required:
            self.assertTrue((ROOT / rel).exists(), f"Missing file: {rel}")

    def test_html_local_assets_exist(self) -> None:
        for html_name in ("index.html", "verify.html"):
            text = (ROOT / html_name).read_text(encoding="utf-8")
            refs = re.findall(r'(?:src|href)="(\./[^"]+)"', text)
            self.assertGreater(len(refs), 0)
            for ref in refs:
                target = ROOT / ref.lstrip("./").split("#")[0].split("?")[0]
                self.assertTrue(target.exists(), f"{html_name} references missing {ref}")

    def test_i18n_keys_match_across_ko_en_ja(self) -> None:
        text = (ROOT / "assets/i18n.js").read_text(encoding="utf-8")
        blocks: dict[str, set[str]] = {}
        for lang in ("ko", "en", "ja"):
            match = re.search(rf"\b{lang}:\s*\{{(.*?)\n  \}},", text, re.DOTALL)
            self.assertIsNotNone(match, f"Language block missing: {lang}")
            keys = set(re.findall(r"^\s{4}([a-zA-Z0-9_]+):", match.group(1), re.MULTILINE))
            blocks[lang] = keys

        self.assertEqual(blocks["ko"], blocks["en"], f"KO/EN mismatch: {blocks['ko'] ^ blocks['en']}")
        self.assertEqual(blocks["ko"], blocks["ja"], f"KO/JA mismatch: {blocks['ko'] ^ blocks['ja']}")
        self.assertGreaterEqual(len(blocks["ko"]), 60)

    def test_gitignore_protects_serials(self) -> None:
        gi = (ROOT / ".gitignore").read_text(encoding="utf-8")
        self.assertIn("out/", gi)
        self.assertIn("codes_master*.csv", gi)


if __name__ == "__main__":
    unittest.main()
