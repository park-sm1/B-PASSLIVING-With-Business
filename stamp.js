// 올리기 전에 `npm run stamp`: CSS와 JS 주소 뒤에 내용으로 만든 번호를 붙인다.
// 번호가 바뀌면 브라우저가 저장해 둔 예전 파일을 쓰지 않는다.
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const dir = path.join(__dirname, "public");
for (const f of fs.readdirSync(dir).filter(f => f.endsWith(".html"))) {
  const p = path.join(dir, f), s = fs.readFileSync(p, "utf8");
  const out = s.replace(/((?:href|src)=")((?:css|js|vendor|fonts)\/[^"?]+\.(?:css|js))(?:\?v=\w+)?"/g, (m, a, u) =>
    a + u + "?v=" + crypto.createHash("sha1").update(fs.readFileSync(path.join(dir, u))).digest("hex").slice(0, 8) + '"');
  if (out !== s) fs.writeFileSync(p, out);
}
