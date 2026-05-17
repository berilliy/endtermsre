import "dotenv/config";
import express from "express";
import client from "prom-client";
import fs from "fs";
import path from "path";

const app = express();
const port = Number(process.env.PORT) || 4005;
const mediaRoot = path.resolve(process.env.MEDIA_DIR || "./media");

const register = new client.Registry();
client.collectDefaultMetrics({ register });

const httpRequestsTotal = new client.Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status_code"],
  registers: [register],
});

const httpRequestDurationSeconds = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request latency in seconds",
  labelNames: ["method", "route", "status_code"],
  buckets: [0.05, 0.1, 0.3, 0.5, 1, 2, 5],
  registers: [register],
});

app.use((req, res, next) => {
  const end = httpRequestDurationSeconds.startTimer();

  res.on("finish", () => {
    const route = `${req.baseUrl}${req.route?.path || req.path}`;
    const labels = {
      method: req.method,
      route,
      status_code: String(res.statusCode),
    };

    httpRequestsTotal.inc(labels);
    end(labels);
  });

  next();
});

const allowedExtensions = new Set([".mp3", ".ogg", ".wav"]);

const getContentType = (filePath) => {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === ".mp3") return "audio/mpeg";
  if (ext === ".ogg") return "audio/ogg";
  if (ext === ".wav") return "audio/wav";
  return "application/octet-stream";
};

const resolveSafePath = (fileName) => {
  const safePath = path.resolve(mediaRoot, fileName);
  if (!safePath.startsWith(mediaRoot + path.sep)) {
    return null;
  }
  return safePath;
};

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/metrics", async (_req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

app.get("/media/tracks", async (_req, res) => {
  try {
    await fs.promises.access(mediaRoot, fs.constants.R_OK);
    const files = await fs.promises.readdir(mediaRoot);

    const tracks = files
      .filter((file) => allowedExtensions.has(path.extname(file).toLowerCase()))
      .map((file) => ({
        id: file,
        title: path.parse(file).name,
        fileName: file,
        streamUrl: `/media/stream/${encodeURIComponent(file)}`,
      }));

    res.json({ tracks });
  } catch (err) {
    res.json({ tracks: [] });
  }
});

app.get("/media/stream/:fileName", async (req, res) => {
  const fileName = decodeURIComponent(req.params.fileName);
  const safePath = resolveSafePath(fileName);

  if (!safePath || !allowedExtensions.has(path.extname(safePath).toLowerCase())) {
    return res.status(404).json({ message: "Track not found" });
  }

  try {
    const stat = await fs.promises.stat(safePath);
    const fileSize = stat.size;
    const range = req.headers.range;
    const contentType = getContentType(safePath);

    if (!range) {
      res.writeHead(200, {
        "Content-Length": fileSize,
        "Content-Type": contentType,
      });
      fs.createReadStream(safePath).pipe(res);
      return;
    }

    const match = /bytes=(\d*)-(\d*)/.exec(range);
    const start = match && match[1] ? parseInt(match[1], 10) : 0;
    const end = match && match[2] ? parseInt(match[2], 10) : fileSize - 1;

    if (start >= fileSize || end >= fileSize) {
      res.status(416).set("Content-Range", `bytes */${fileSize}`).end();
      return;
    }

    res.writeHead(206, {
      "Content-Range": `bytes ${start}-${end}/${fileSize}`,
      "Accept-Ranges": "bytes",
      "Content-Length": end - start + 1,
      "Content-Type": contentType,
    });

    fs.createReadStream(safePath, { start, end }).pipe(res);
  } catch (err) {
    res.status(500).json({ message: "Unable to stream file" });
  }
});

app.listen(port, (err) => {
  if (err) {
    console.log(err);
    return;
  }

  console.log(`Media service running on port ${port}`);
});
