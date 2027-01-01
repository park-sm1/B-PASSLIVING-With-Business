# B·PASS Living

부산에 머무는 출장자·워케이셔너를 위한 생활 패스 프로토타입 (팀 디역비)

배포: https://b-passliving-with-business.onrender.com

## 실행
```
npm install
npm start   # http://localhost:3000
```

## 지도
카카오맵을 쓴다. 키가 없으면 OpenStreetMap 지도로 자동 전환된다.
- 카카오 개발자사이트에서 JavaScript 키를 받고, 그 키에 사이트 주소를 도메인으로 등록한다
- Render 환경변수에 `KAKAO_MAP_KEY` 로 넣는다

## 구조
- `public/index.html`: 화면 마크업과 기능 (로그인, 패스 구매, 바우처, 지도, 16개 언어)
- `public/css/site.css`: 디자인 전체. 색과 글꼴은 맨 위 `:root`에서 바꾼다
- 사진: Unsplash 원본 주소를 그대로 불러온다. `index.html`의 `DAY`(하루 화면), `DRIFT`(지나가는 사진), `PASSES`, `ROUTES`에서 사진 번호를 바꾼다
- `public/js/kakao-map.js`: 카카오맵 연결
- `public/brand/`: 로고 (SVG), 앱 아이콘, 공유 이미지
- `public/fonts/`: Wanted Sans, Mr De Haviland (SIL OFL 1.1), `public/vendor/`: Leaflet 1.9.4 (BSD-2), Lenis 1.3.32 (MIT)

## 로고
B는 표 모양으로 잘린 패스, 가운뎃점은 표에서 펀치로 뚫려 나온 동그라미.
색: 짙은 올리브 `#12150A`, 크림 `#FFEDCA`, 점은 적갈색 `#C9592C`. 어두운 바탕에는 `logo-white.svg`, 한 가지 색만 쓸 때는 `logo-black.svg`.
