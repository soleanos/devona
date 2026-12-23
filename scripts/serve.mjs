import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
createServer(async (req, res) => {
  const file =
    new URL(req.url, "http://localhost").pathname.slice(1) || "index.html";
  if (
    !/^(index\.html|devona\.js|src\/style\.css|assets\/[\w./-]+)$/.test(file) ||
    file.includes("..")
  )
    return res.writeHead(404).end();
  try {
    const data = await readFile(file);
    res.setHeader(
      "Content-Type",
      {
        ".html": "text/html; charset=utf-8",
        ".css": "text/css",
        ".js": "text/javascript",
        ".webp": "image/webp",
        ".mp3": "audio/mpeg",
        ".mp4": "video/mp4",
        ".ttf": "font/ttf",
      }[extname(file)],
    );
    res.end(data);
  } catch {
    res.writeHead(404).end();
  }
}).listen(4200, "127.0.0.1", () => console.log("http://127.0.0.1:4200"));
