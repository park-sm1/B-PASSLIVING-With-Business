# B·PASS Living

부산에 머무는 출장자·워케이셔너를 위한 생활 패스 프로토타입 (팀 디역비)

사이트: https://park-sm1.github.io/B-PASSLIVING-With-Business/

GitHub Pages로 열린다. `main`에 올리면 1~2분 뒤 자동으로 바뀐다. CSS나 JS를 고쳤다면 올리기 전에 `npm run stamp`를 실행한다 (안 하면 방문자에게 최대 10분쯤 예전 파일이 섞여 보인다).

## 실행
```
npm install
npm start   # http://localhost:3000
```

## 방향
부산 출장을 일정부터 정산까지 돕는 도구가 먼저이고, 패스는 그 일정에서 이득일 때만 권한다.
- 일정: 기간·숙소·목적을 고르면 초안을 만들고, 지도에서 찾은 실제 장소를 넣는다. 캘린더 파일과 공유 링크로 내보낸다
- 오늘: 일정이 있으면 홈이 오늘 화면으로 바뀐다 (할 일, 패스, 바우처, 빠른 경비 입력)
- 경비: 금액과 영수증 사진을 기록하고 인쇄용 내역서와 CSV로 내보낸다
- 이득 계산: 같은 일정을 패스 없이 / 3일권 / 7일권으로 비교한다. 단가는 예상값(`DEF()`의 `pw`, `pg`)
- 일정과 경비는 브라우저(localStorage)에만 저장된다

## 지도
카카오맵을 쓴다. 키가 없으면 OpenStreetMap 지도로 자동 전환된다.
- 카카오 개발자사이트에서 JavaScript 키를 받고, 그 키에 사이트 주소를 도메인으로 등록한다
- `public/js/config.js`의 `kakaoMapKey`에 넣는다 (서버로 띄울 때는 환경변수 `KAKAO_MAP_KEY`도 된다)

## 구조
- `public/index.html`: 화면 마크업과 기능 (로그인, 패스 구매, 바우처, 지도, 16개 언어)
- `public/css/site.css`: 디자인 전체. 색과 글꼴은 맨 위 `:root`에서 바꾼다
- 사진: Unsplash 원본 주소를 그대로 불러온다. `index.html`의 `DAY`(하루 화면), `DRIFT`(지나가는 사진), `PASSES`, `ROUTES`에서 사진 번호를 바꾼다
- `public/js/kakao-map.js`: 카카오맵 연결
- `public/js/text-trip.js`: 일정·오늘·경비 문구 (16개 언어)
- `public/sw.js`: 연결이 끊겨도 열리게 하는 보관
- `public/brand/`: 로고 (SVG), 앱 아이콘, 공유 이미지
- `public/fonts/`: Wanted Sans, Mr De Haviland (SIL OFL 1.1), `public/vendor/`: Leaflet 1.9.4 (BSD-2), Lenis 1.3.32 (MIT)

## 로고
B는 표 모양으로 잘린 패스, 가운뎃점은 표에서 펀치로 뚫려 나온 동그라미.
색: 짙은 올리브 `#12150A`, 크림 `#FFEDCA`, 점은 적갈색 `#C9592C`. 어두운 바탕에는 `logo-white.svg`, 한 가지 색만 쓸 때는 `logo-black.svg`.
