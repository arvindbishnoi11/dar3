const http = require("node:http"),
  fs = require("node:fs"),
  path = require("node:path");
const types = {
  ".js": "text/javascript",
  ".html": "text/html",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".bin": "application/octet-stream",
};
const server = http.createServer((req, res) => {
  let file;
  try {
    file =
      decodeURIComponent(new URL(req.url, "http://localhost").pathname).slice(
        1,
      ) || "index.html";
  } catch {
    res.writeHead(400).end();
    return;
  }
  const type = types[path.extname(file)];
  if (
    !type ||
    (![
      "index.html",
      "three.min.js",
      "ward.js",
      "scan.jpg",
      "mira.bin",
    ].includes(file) &&
      file !==
        "assets/horror houce&modular kits/modular-kit-horror-housev2-update/textures/LATEST_UPDATEV2_Modular_Kit_BaseColor.png")
  ) {
    res.writeHead(404).end();
    return;
  }
  fs.readFile(path.join(__dirname, file), (error, data) => {
    if (error) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": type });
    res.end(data);
  });
});
server.listen(0, "127.0.0.1", () => {
  const url = "http://127.0.0.1:" + server.address().port;
  console.log(
    "Hollow Ward is running at " +
      url +
      "  Keep this window open while playing.",
  );
  if (process.platform === "win32")
    require("node:child_process").execFile("cmd.exe", ["/c", "start", "", url]);
});
