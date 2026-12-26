# GG GLOBAL × 박하랑 — 1st Drop 공식 안내 및 정품 인증 웹

수화(수어) 모양을 모티브로 작업하는 **박하랑 작가**의 팝업스토어 **200개 한정 아트 인형키링(예상가 ₩100,000)**을 위한 공식 안내 페이지(방식 A)와 개별 고유 난수 정품 인증 시스템(방식 B)입니다.

---

## 1. 파일 구성

- `index.html` — 방식 A: 박스 공통 QR용 공식 안내 페이지 (KO / EN / JA)
- `verify.html` — 방식 B: 케이스 개별 QR용 정품 진위 확인 페이지 (`?code=...` 자동 조회)
- `assets/site-config.js` — **이미지, 로고, 공식 SNS/문의 링크, 구글 시트 API URL 중앙 설정**
- `assets/i18n.js` — 한국어 / 영어 / 일본어 3개 국어 사전
- `assets/styles.css` — 모바일 퍼스트 갤러리 에디토리얼 스타일
- `assets/app.js` — 언어 전환, 에셋 슬롯, 정품 인증(데모/실제 API) 로직
- `backend/Code.gs` — 무료 Google Sheets + Apps Script 백엔드 (`LockService` 동시성 보호)
- `scripts/generate_codes.py` — 200개 고유 난수 코드 & 인쇄용 QR 매핑 생성기
- `tests/verify_project.py` — 코드 생성기·다국어·필수 파일 자동 검증 테스트

---

## 2. 로컬에서 바로 미리보기

별도 설치 없이 `index.html` 또는 `verify.html`을 브라우저로 열어도 동작합니다. (현재 `demoMode: true` 상태)

```powershell
python -m http.server 8080
```

- 공식 안내 페이지: `http://localhost:8080/index.html`
- 정품 인증 페이지: `http://localhost:8080/verify.html`

> 데모 모드에서는 **최초 정품 / 미조회 정품 / 복제 주의(재조회) / 차단 / 미등록** 모든 상태를 클릭 한 번으로 테스트할 수 있습니다.

---

## 3. 샘플 이미지 · 로고 · 공식 링크 교체 방법

1. 받으신 이미지를 `assets/images/` 폴더에 저장합니다 (`assets/images/README.md` 참고).
2. `assets/site-config.js`의 `assets`와 `links`에 경로/URL만 채워 넣습니다.
   - 비워둔 이미지 슬롯은 자동으로 고급 플레이스홀더로 보입니다.
   - 비워둔 SNS/문의 링크는 버튼이 숨겨지고, URL을 넣으면 자동으로 나타납니다.

---

## 4. 무료 Google Sheets 정품 DB 연동 방법

1. Google Sheets에서 새 문서를 만들고 하단 시트 이름을 **`codes`** 로 변경합니다.
2. 아래 명령으로 200개 고유 난수 코드를 발급합니다 (`out/` 폴더는 `.gitignore`로 보호됨).
   ```powershell
   python scripts/generate_codes.py --count 200 --prefix GG-HR1 --base-url https://내도메인/verify.html --common-url https://내도메인/index.html
   ```
   - QR PNG 이미지까지 한 번에 만들려면: `pip install qrcode[pil]` 후 다시 실행
3. 생성된 `out/codes_master.csv`를 Google Sheets의 **`codes` 시트 A1**부터 가져옵니다.
4. 시트 메뉴 **[확장 프로그램] → [Apps Script]** 에 `backend/Code.gs` 내용을 붙여넣고 저장합니다.
5. **[배포] → [새 배포] → 웹 앱** 선택:
   - 실행 사용자: **나(Me)**
   - 액세스 권한: **모든 사용자(Anyone)**
6. 발급된 `/exec` URL을 `assets/site-config.js`에 입력합니다:
   ```js
   verification: {
     apiEndpoint: "https://script.google.com/macros/s/....../exec",
     demoMode: false,
     ...
   }
   ```
7. GitHub Pages / Vercel / Cloudflare Pages에 정적 파일만 배포하면 완료됩니다.

---

## 5. 향후 유명 아이돌 대규모 드롭 확장 설계

프론트엔드(`verify.html` + `assets/app.js`)는 단일 API 응답 계약(`ok`, `state`, `code`, `editionNo`, `productName`, `scanCount`, `firstScannedAt`, `lastScannedAt`)에만 의존합니다. 추후 수만~수십만 개 규모로 확장할 때 UI를 다시 만들 필요 없이 **백엔드만 Cloudflare Workers(D1) 또는 Firebase/Supabase로 교체**하면 됩니다.
