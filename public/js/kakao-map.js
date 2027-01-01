/* 카카오맵을 기존 지도 코드가 쓰는 모양(Leaflet과 같은 이름)으로 감싼다.
   키는 js/config.js 또는 서버 환경변수 KAKAO_MAP_KEY 에서 온다. 키가 없거나 불러오지 못하면 null 을 돌려주고 OpenStreetMap 지도를 쓴다. */
window.loadKakaoMap = async function () {
  let key = (window.BPASS_CONFIG || {}).kakaoMapKey || "";
  /* 서버(Render)로 띄웠을 때만 환경변수에서 받는다 */
  if (!key && !/\.github\.io$/.test(location.hostname)) try { key = (await (await fetch("/api/config")).json()).kakaoMapKey || "" } catch (e) {}
  if (!key) return null;
  const ok = await new Promise(done => {
    const s = document.createElement("script"), t = setTimeout(() => done(false), 8000);
    s.src = "https://dapi.kakao.com/v2/maps/sdk.js?appkey=" + encodeURIComponent(key) + "&libraries=services&autoload=false";
    s.onload = () => { if (!window.kakao || !kakao.maps) { clearTimeout(t); return done(false) } kakao.maps.load(() => { clearTimeout(t); done(true) }) };
    s.onerror = () => { clearTimeout(t); done(false) };
    document.head.appendChild(s);
  });
  if (!ok) return null;
  const M = kakao.maps, LL = a => new M.LatLng(a[0], a[1]), lev = z => Math.max(1, Math.min(12, 19 - z));
  const esc = s => { const d = document.createElement("i"); d.textContent = s; return d.innerHTML };
  /* 글자·아이콘을 얹는 표시 */
  function overlay(ll, html, ay, size) {
    const el = document.createElement("div"); el.className = "km"; el.innerHTML = html;
    if (size) { el.style.width = size[0] + "px"; el.style.height = size[1] + "px" }
    const o = new M.CustomOverlay({ position: LL(ll), content: el, xAnchor: .5, yAnchor: ay, clickable: true, zIndex: 2 });
    let tip = null;
    const me = {
      addTo(m) { o.setMap(m.k || m._m.k); return me }, remove() { o.setMap(null) },
      setIcon(i) { el.innerHTML = i.html + (tip ? tip.outerHTML : ""); tip = el.querySelector(".kmtip") },
      bindTooltip(x) { me.unbindTooltip(); tip = document.createElement("span"); tip.className = "kmtip"; tip.innerHTML = x; el.appendChild(tip); return me },
      unbindTooltip() { const q = el.querySelector(".kmtip"); if (q) q.remove(); tip = null; return me },
      setLatLng(a) { o.setPosition(LL(a)); return me },
      on(ev, f) { el.addEventListener(ev, e => { e.stopPropagation(); f(e) }); if (ev === "click") { el.tabIndex = 0; el.setAttribute("role", "button"); el.addEventListener("keydown", e => { if (e.key === "Enter") f(e) }) } return me }
    };
    el.addEventListener("mouseenter", () => o.setZIndex(9)); el.addEventListener("mouseleave", () => o.setZIndex(2));
    return me;
  }
  return {
    map(id, at, z) {
      const box = document.getElementById(id); box.innerHTML = "";
      const k = new M.Map(box, { center: LL(at), level: lev(z), scrollwheel: false });
      k.addControl(new M.ZoomControl(), M.ControlPosition.RIGHT);
      return {
        k, kakao: true,
        invalidateSize() { k.relayout() },
        setView(a, zz) { k.setLevel(lev(zz)); k.setCenter(LL(a)) },
        fitBounds(pts) { const b = new M.LatLngBounds(); pts.forEach(p => b.extend(LL(p))); k.setBounds(b, 60, 60, 60, 60); if (k.getLevel() < 3) k.setLevel(3) },
        removeLayer(l) { l.remove() },
        on(ev, f) { M.event.addListener(k, ev, f) }
      };
    },
    divIcon: o => ({ html: o.html }),
    marker: (ll, o) => overlay(ll, o.icon.html, 1, [38, 46]),
    circleMarker: ll => overlay(ll, '<span class="kmdot"></span>', .5, [22, 22]),
    circle(ll, o) { const c = new M.Circle({ center: LL(ll), radius: o.radius, strokeWeight: 1.5, strokeColor: o.color, strokeOpacity: .8, fillColor: o.fillColor, fillOpacity: o.fillOpacity }); return { addTo(m) { c.setMap(m.k) }, remove() { c.setMap(null) } } },
    layerGroup(a) { const g = { addTo(m) { a.forEach(x => x.addTo(m)); return g }, remove() { a.forEach(x => x.remove()) } }; return g },
    /* 실제 장소 찾기 */
    places: (() => {
      const P = new M.services.Places(), S = M.services;
      const CAT = { cafe: ["c", "CE7"], food: ["c", "FD6"], stay: ["c", "AD5"], gym: ["k", "헬스장"], work: ["k", "공유오피스"] };
      const KIND = { CE7: "cafe", FD6: "food", AD5: "stay" };
      const conv = (r, kind) => r.map(x => ({ id: "k" + x.id, n: x.place_name, ll: [+x.y, +x.x], k: kind || KIND[x.category_group_code] || "spot", sub: (x.category_name || "").split(">").pop().trim(), url: (x.place_url || "").replace(/^http:/, "https:"), g: { "addr:full": x.road_address_name || x.address_name, phone: x.phone } }));
      const run = (fn, q, opt, kind) => new Promise((ok, no) => P[fn](q, (r, st) => st === S.Status.OK ? ok(conv(r, kind)) : st === S.Status.ZERO_RESULT ? ok([]) : no(st), opt));
      return {
        near(cat, ll) {
          const opt = { location: LL(ll), radius: 1000, sort: S.SortBy.DISTANCE }, one = c => run(CAT[c][0] === "c" ? "categorySearch" : "keywordSearch", CAT[c][1], opt, c);
          return CAT[cat] ? one(cat) : Promise.all([one("cafe"), one("food")]).then(a => a.flat());
        },
        find: q => run("keywordSearch", q, { bounds: new M.LatLngBounds(new M.LatLng(34.95, 128.75), new M.LatLng(35.4, 129.35)) })
      };
    })()
  };
};
