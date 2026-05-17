import "dotenv/config";
import express from "express";
import client from "prom-client";

const app = express();
const port = Number(process.env.PORT) || 4004;
const apiKey =
  process.env.LASTFM_API_KEY || "89eb74b244a1e79c252a051f0d012e0e";
const baseUrl = "https://ws.audioscrobbler.com/2.0/";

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

app.use(express.json());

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

const buildUrl = (params) => {
  const searchParams = new URLSearchParams({
    ...params,
    api_key: apiKey,
    format: "json",
  });

  return `${baseUrl}?${searchParams.toString()}`;
};

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/metrics", async (_req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

app.get("/catalog/top", async (req, res) => {
  try {
    const genre = req.query.genre || "rock";
    const page = req.query.page || "1";
    const limit = req.query.limit || "11";

    const url = buildUrl({
      method: "tag.gettopalbums",
      tag: genre,
      page,
      limit,
    });

    const response = await fetch(url);
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Unable to fetch chart data" });
  }
});

app.get("/catalog/album", async (req, res) => {
  try {
    const album = req.query.album;
    const artist = req.query.artist;

    if (!album || !artist) {
      return res
        .status(400)
        .json({ message: "album and artist are required" });
    }

    const url = buildUrl({
      method: "album.getinfo",
      album,
      artist,
    });

    const response = await fetch(url);
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Unable to fetch album data" });
  }
});

app.get("/catalog/search", async (req, res) => {
  try {
    const query = req.query.query;
    const page = req.query.page || "1";
    const limit = req.query.limit || "11";

    if (!query) {
      return res.status(400).json({ message: "query is required" });
    }

    const url = buildUrl({
      method: "album.search",
      album: query,
      page,
      limit,
    });

    const response = await fetch(url);
    const data = await response.json();
    res.json(data);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Unable to fetch search data" });
  }
});

app.listen(port, (err) => {
  if (err) {
    console.log(err);
    return;
  }

  console.log(`Catalog service running on port ${port}`);
});
