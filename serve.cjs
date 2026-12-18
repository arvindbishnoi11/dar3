const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");
const mime = {
  html: "text/html",
  css: "text/css",
  js: "application/javascript",
  ogg: "audio/ogg",
  glb: "model/gltf-binary",
  bin: "application/octet-stream",
  jpg: "image/jpeg",
  png: "image/png",
};
const server = http.createServer((req, res) => {
  let f;
  try {
    f =
      decodeURIComponent(new URL(req.url, "http://localhost").pathname).slice(
        1,
      ) || "android/legacy.html";
  } catch {
    res.writeHead(400).end();
    return;
  }
  const type = mime[path.extname(f).slice(1)];
  if (
    !type ||
    f.includes("..") ||
    f.includes("\\") ||
    !(/^(assets|media|android)\//.test(f) || /^[a-zA-Z0-9.-]+$/.test(f))
  ) {
    res.writeHead(404).end();
    return;
  }
  fs.readFile(path.join(__dirname, f), (e, data) => {
    if (e) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": type });
    res.end(data);
  });
});
server.listen(8041, "127.0.0.1", () => {
  const url = "http://127.0.0.1:8041";
  console.log("Dead Air is running at " + url);
  if (process.platform === "win32")
    require("node:child_process").execFile("cmd.exe", ["/c", "start", "", url]);
});
