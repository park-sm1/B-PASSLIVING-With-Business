# B·PASS Living

부산에 머무는 출장자·워케이셔너를 위한 생활 패스 프로토타입 (팀 디역비)

배포: https://b-passliving-with-business.onrender.com

## 실행
```
npm install
npm start   # http://localhost:3000
```

## 구조
- `public/index.html`: 화면 마크업과 기능 (로그인, 패스 구매, 바우처, 지도, 16개 언어)
- `public/css/site.css`: 디자인 전체. 색과 글꼴은 맨 위 `:root`에서 바꾼다
- `public/js/busan.js`: 첫 화면의 부산 풍경. 스크롤 위치에 따라 시간과 장소가 바뀐다
- `public/brand/`: 로고 (SVG), 앱 아이콘, 공유 이미지
- `public/fonts/`: Wanted Sans (SIL OFL 1.1), `public/vendor/`: Leaflet 1.9.4 (BSD-2)

## 로고
B는 표 모양으로 잘린 패스, 가운뎃점은 표에서 펀치로 뚫려 나온 동그라미이자 부산의 해.
색: 깊은 바다 `#0B2A3C`, 해 `#FFB703`. 어두운 바탕에는 `logo-white.svg`, 한 가지 색만 쓸 때는 `logo-black.svg`.
