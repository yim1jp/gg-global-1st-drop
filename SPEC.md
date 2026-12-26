# SPEC — GG GLOBAL 1st Drop (박하랑 작가 협업) 정품 안내·인증 웹

## Why (존재 이유)
GG GLOBAL의 첫 번째 한정판 프로젝트로, 수화(수어) 모양을 작품 모티브로 하는 **박하랑 작가**의 팝업스토어 **200개 한정 아트 인형키링(예상가 ₩100,000)** 케이스에 부착할 **공식 안내 + 정품 진위 판별 웹**을 구축한다. 향후 유명 아이돌 IP 대규모 드롭으로 확장할 수 있는 기반 구조를 처음부터 깔끔하게 잡는다.

## Core Features (핵심 기능)
1. **방식 A — 공식 안내 페이지 (`index.html`)**: 공통 QR 스캔 시 열리는 1st Drop 갤러리/아카이브 안내 페이지.
2. **방식 B — 개별 정품 인증 페이지 (`verify.html`)**: 고유 난수 QR(`?code=GG-HR1-XXXX-XXXX`) 자동 조회 및 시리얼 직접 입력 지원. 최초 정품 / 재조회(복제 주의) / 미등록 / 차단 상태를 명확히 구분 표시.
3. **무료 DB 연동 (`backend/Code.gs`)**: Google Sheets + Apps Script 기반. `LockService`로 동시 조회 카운트 꼬임 방지.
4. **3개 국어 병기 (KO / EN / JA)**: 상단 실시간 언어 전환 + 브라우저 언어 자동 감지.
5. **에셋 교체 친화 구조 (`assets/site-config.js`)**: 추후 로고·제품 사진·SNS/문의 링크·API URL만 교체하면 전체 페이지에 즉시 반영.
6. **200개 난수 코드 발급기 (`scripts/generate_codes.py`)**: 혼동 문자(`0/O/1/I/L`)를 제외한 CSPRNG 고유 코드 200개 생성 및 Google Sheets용 CSV + 인쇄 매핑 파일 출력.

## Non-Goals (하지 않을 것)
- 결제/장바구니/회원가입 기능 (팝업스토어 현장 판매 전용)
- 유료 클라우드 DB/서버 구축 (현재 1st Drop은 무료 Google Sheets 연동으로 운영)
- 실제 발급된 200개 원본 시리얼 CSV의 Git 커밋 (`.gitignore`로 차단)

## Done Criteria (완료 기준)
- `index.html` 및 `verify.html`이 모바일/데스크톱에서 오류 없이 렌더링되고 KO/EN/JA 3개 국어가 누락 없이 전환됨.
- 데모 모드에서 최초 정품 / 재조회(복제 주의) / 미등록 / 차단 상태가 정상 동작함.
- `scripts/generate_codes.py` 단위 테스트(중복 0건, 200개 정확성, 형식 검증) 통과.
- `backend/Code.gs`와 연동 가이드(`README.md`)가 배포 가능한 상태로 제공됨.
