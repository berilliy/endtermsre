import "dotenv/config";
import express from "express";
import client from "prom-client";
import { randomUUID } from "crypto";

const app = express();
const port = Number(process.env.PORT) || 4006;
const notifications = [];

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

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/metrics", async (_req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

app.post("/notifications", (req, res) => {
  const { type = "info", message, userId } = req.body || {};

  if (!message) {
    return res.status(400).json({ message: "message is required" });
  }

  const entry = {
    id: randomUUID(),
    type,
    message,
    userId: userId || null,
    createdAt: new Date().toISOString(),
  };

  notifications.push(entry);

  res.status(201).json(entry);
});

app.get("/notifications", (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 20;
  const recent = notifications.slice(-limit).reverse();

  res.json({ notifications: recent });
});

app.listen(port, (err) => {
  if (err) {
    console.log(err);
    return;
  }

  console.log(`Notification service running on port ${port}`);
});
