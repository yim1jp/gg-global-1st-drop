/**
 * GG GLOBAL — 1st Drop 정품 인증 백엔드 (Google Sheets + Apps Script)
 *
 * [시트 구성]
 * 시트 이름: codes
 * 1행 헤더: code | edition_no | product_name | status | scan_count | first_scanned_at | last_scanned_at | owner_name | registered_at | memo
 *
 * [중복 등록 방지]
 * - owner_name이 비어 있는 최초 1회 인증 시에만 성함과 등록 일시가 기록됩니다.
 * - 이미 등록된 코드는 다른 이름으로 다시 요청해도 기존 owner_name이 절대 덮어쓰이지 않고
 *   already_verified (duplicateBlocked: true) 응답과 함께 최초 등록자 성함을 반환합니다.
 *
 * [배포 방법]
 * 1. Google Sheets에서 새 스프레드시트를 만들고 시트 이름을 `codes`로 변경합니다.
 * 2. `scripts/generate_codes.py`로 생성한 `out/codes_master.csv` 내용을 시트에 가져옵니다(A1부터).
 * 3. 상단 메뉴 [확장 프로그램] -> [Apps Script]를 열고 이 파일 내용을 붙여넣습니다.
 * 4. [배포] -> [새 배포] -> 유형: 웹 앱
 *    - 실행 사용자: 나(Me)
 *    - 액세스 권한: 모든 사용자(Anyone)
 * 5. 발급된 `/exec` URL을 `assets/site-config.js`의 `verification.apiEndpoint`에 입력하고
 *    `demoMode: false`로 변경합니다.
 *
 * [확장성 메모]
 * 추후 유명 아이돌 IP 등 대규모 드롭(수만 건 이상)으로 전환할 경우
 * 프론트엔드는 그대로 두고 이 API 계약({ ok, state, code, editionNo, productName, scanCount, firstScannedAt, lastScannedAt })만
 * Cloudflare Workers(D1) 또는 Firebase/Supabase로 교체하면 됩니다.
 */

const SHEET_NAME = "codes";
const CODE_PATTERN = /^GG-[A-Z0-9]{2,6}-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

function doGet(e) {
  const rawCode = (e && e.parameter && e.parameter.code) || "";
  const rawName = (e && e.parameter && e.parameter.ownerName) || "";
  const mode = String((e && e.parameter && e.parameter.mode) || "verify").trim().toLowerCase();
  const code = normalizeCode_(rawCode);
  const ownerName = normalizeOwnerName_(rawName);

  if (!code || !CODE_PATTERN.test(code)) {
    return jsonResponse_({
      ok: false,
      state: "invalid",
      code: code,
    });
  }

  // 동시 스캔/등록 시 조회 횟수 누락 및 중복 등록을 방지하기 위한 스크립트 락
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) {
    return jsonResponse_({
      ok: false,
      state: "error",
      code: code,
      message: "busy",
    });
  }

  try {
    const sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEET_NAME);
    if (!sheet) {
      return jsonResponse_({
        ok: false,
        state: "error",
        code: code,
        message: "sheet_not_found",
      });
    }

    const lastRow = sheet.getLastRow();
    if (lastRow < 2) {
      return jsonResponse_({
        ok: false,
        state: "not_found",
        code: code,
      });
    }

    // A: code, B: edition_no, C: product_name, D: status, E: scan_count,
    // F: first_scanned_at, G: last_scanned_at, H: owner_name, I: registered_at
    const values = sheet.getRange(2, 1, lastRow - 1, 9).getValues();
    let rowIndex = -1;
    let rowData = null;

    for (let i = 0; i < values.length; i++) {
      if (normalizeCode_(values[i][0]) === code) {
        rowIndex = i + 2;
        rowData = values[i];
        break;
      }
    }

    if (rowIndex === -1) {
      return jsonResponse_({
        ok: false,
        state: "not_found",
        code: code,
      });
    }

    const editionNo = String(rowData[1] || "").padStart(3, "0");
    const productName = String(rowData[2] || "Park Harang × GG GLOBAL Art Keyring");
    const status = String(rowData[3] || "active").trim().toLowerCase();
    const prevCount = Number(rowData[4] || 0);
    const prevFirst = rowData[5] ? toIso_(rowData[5]) : "";
    const prevOwner = String(rowData[7] || "").trim();
    const prevRegisteredAt = rowData[8] ? toIso_(rowData[8]) : prevFirst;

    if (status === "blocked") {
      return jsonResponse_({
        ok: false,
        state: "blocked",
        code: code,
        editionNo: editionNo,
        productName: productName,
      });
    }

    const isAlreadyRegistered = Boolean(prevOwner) || prevCount >= 1;

    // QR 자동 진입 시 상태를 먼저 읽는 check 모드 (조회수 증가 없음)
    if (mode === "check") {
      if (isAlreadyRegistered) {
        return jsonResponse_({
          ok: true,
          state: "already_verified",
          duplicateBlocked: true,
          code: code,
          editionNo: editionNo,
          productName: productName,
          ownerName: prevOwner,
          registeredAt: prevRegisteredAt,
          scanCount: prevCount,
          firstScannedAt: prevFirst,
          lastScannedAt: rowData[6] ? toIso_(rowData[6]) : prevFirst,
        });
      }
      return jsonResponse_({
        ok: true,
        state: "name_required",
        code: code,
        editionNo: editionNo,
        productName: productName,
        scanCount: prevCount,
      });
    }

    // 이미 등록된 코드는 중복 등록 차단 (기존 성함 절대 보존)
    if (isAlreadyRegistered) {
      const nowIso = new Date().toISOString();
      const nextCount = prevCount + 1;
      sheet.getRange(rowIndex, 5).setValue(nextCount);
      sheet.getRange(rowIndex, 7).setValue(nowIso);

      return jsonResponse_({
        ok: true,
        state: "already_verified",
        duplicateBlocked: true,
        code: code,
        editionNo: editionNo,
        productName: productName,
        ownerName: prevOwner,
        registeredAt: prevRegisteredAt,
        scanCount: nextCount,
        firstScannedAt: prevFirst,
        lastScannedAt: nowIso,
      });
    }

    // 최초 등록 시에는 성함 필수
    if (!ownerName) {
      return jsonResponse_({
        ok: false,
        state: "name_required",
        code: code,
        editionNo: editionNo,
        productName: productName,
        scanCount: 0,
      });
    }

    const nowIso = new Date().toISOString();
    const nextCount = 1;
    sheet.getRange(rowIndex, 5, 1, 5).setValues([[nextCount, nowIso, nowIso, ownerName, nowIso]]);

    return jsonResponse_({
      ok: true,
      state: "first_verified",
      code: code,
      editionNo: editionNo,
      productName: productName,
      ownerName: ownerName,
      registeredAt: nowIso,
      scanCount: nextCount,
      firstScannedAt: nowIso,
      lastScannedAt: nowIso,
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      state: "error",
      code: code,
    });
  } finally {
    lock.releaseLock();
  }
}

function normalizeOwnerName_(val) {
  return String(val || "")
    .replace(/[\r\n\t<>]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 30);
}

function normalizeCode_(val) {
  return String(val || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9-]/g, "");
}

function toIso_(value) {
  if (value instanceof Date) {
    return value.toISOString();
  }
  return String(value);
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload)).setMimeType(
    ContentService.MimeType.JSON
  );
}
