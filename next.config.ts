import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /*
   * 서비스 워커 스크립트만 HTTP 캐시에서 빼 둔다 (6라운드 오프라인 트랙).
   *
   * 브라우저는 `/sw.js`를 다시 받아 바이트가 달라졌을 때만 새 워커를 설치한다. 그 한
   * 요청이 캐시에서 조용히 해결되면 캐시 전략을 고쳐 배포해도 옛 워커가 계속 도는데,
   * 이것만은 사용자 쪽에서 되돌릴 방법이 없다. 나머지(페이지·해시 자산)는 워커 안에서
   * 무효화가 성립하므로 여기서 손댈 것이 없다.
   */
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, must-revalidate" },
        ],
      },
    ];
  },
};

export default nextConfig;
