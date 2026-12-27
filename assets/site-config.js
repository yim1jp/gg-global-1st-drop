/**
 * GG GLOBAL — 1st Drop 사이트 설정 (에셋 · 링크 · API 중앙 관리)
 *
 * 이미지, 로고, SNS 링크, 구글 Apps Script 배포 URL을 받으신 뒤
 * 이 파일만 수정하면 index.html / verify.html 전체에 즉시 반영됩니다.
 */
window.SITE_CONFIG = {
  brand: {
    name: "GG GLOBAL",
    dropLabel: "1ST DROP",
    editionTotal: 200,
    priceKRW: "₩100,000",
    releaseYear: "2026",
    artistName: {
      ko: "박하랑",
      en: "Park Harang",
      ja: "パク・ハラン",
    },
  },

  /**
   * 이미지 교체 경로
   * 비워두면("") 고급 갤러리 플레이스홀더 프레임이 표시됩니다.
   * 예시: heroKeyring: "./assets/images/hero-keyring.jpg"
   */
  assets: {
    logo: "",
    brandCharacter: "./assets/images/brand-character.png",
    heroKeyring: "./assets/images/상품이미지/IMG_1584.PNG",
    detailCase: "./assets/images/상품이미지/IMG_1585.PNG",
    detailCraft: "./assets/images/상품이미지/IMG_1586.JPG",
    detailCert: "./assets/images/상품이미지/IMG_1583.JPG",
    artistMotif: "./assets/images/park-harang/2025/07_호작도_34711.jpg",
  },

  /**
   * 공식 SNS · 문의 링크 (확인 후 URL 입력 시 자동으로 버튼이 나타납니다)
   */
  links: {
    instagram: "https://www.instagram.com/gg_global.kr.official/",
    website: "",
    kakao: "",
    email: "gg-global@naver.com",
  },

  /**
   * 정품 인증 API 설정
   * - apiEndpoint: Google Apps Script 웹 앱 배포 URL (끝이 /exec 로 끝나는 주소)
   * - demoMode: true일 때는 브라우저 내장 시뮬레이터(localStorage)로
   *             최초 조회 / 재조회(복제 주의) / 미등록 / 차단 상태를 바로 테스트할 수 있습니다.
   *             실제 배포 시 apiEndpoint를 입력하고 demoMode를 false로 변경하세요.
   */
  verification: {
    apiEndpoint: "https://script.google.com/macros/s/AKfycbzsnDEna6QMs5MVrjBY8wfw5WLBntxjlrI119k1RdLXiX7meFoUd5ak4JFOKwmtJ3W07w/exec",
    demoMode: false,
    codePattern: /^GG-[A-Z0-9]{2,6}-[A-Z0-9]{4}-[A-Z0-9]{4}$/,
    demoCodes: {
      "GG-HR1-7K4M-9P2X": { editionNo: "001", productName: "Park Harang × GG GLOBAL Art Keyring" },
      "GG-HR1-3N8W-5Q6R": { editionNo: "042", productName: "Park Harang × GG GLOBAL Art Keyring" },
      "GG-HR1-8T2H-4V9C": {
        editionNo: "128",
        productName: "Park Harang × GG GLOBAL Art Keyring",
        preScanned: 3,
        ownerName: "김민수",
        firstScannedAt: "2026-12-26T14:20:10+09:00",
        registeredAt: "2026-12-26T14:20:10+09:00",
      },
      "GG-HR1-9X9X-0B0B": { editionNo: "199", productName: "Park Harang × GG GLOBAL Art Keyring", blocked: true },
    },
  },
};
