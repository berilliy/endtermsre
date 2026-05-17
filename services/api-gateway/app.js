import "dotenv/config";
import express from "express";
import cors from "cors";
import client from "prom-client";
import { createProxyMiddleware } from "http-proxy-middleware";

const app = express();
const port = Number(process.env.PORT) || 8080;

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

app.use(express.json({ limit: "1mb" }));

const allowedOrigins = (
  process.env.FRONTEND_ORIGIN ||
  "http://localhost:5173,http://localhost,http://127.0.0.1"
)
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: allowedOrigins,
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization", "x-custom-header"],
  })
);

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

const createProxy = (target) =>
  createProxyMiddleware({
    target,
    changeOrigin: true,
    proxyTimeout: 30000,
    timeout: 30000,
    onError: (err, _req, res) => {
      res.status(502).json({
        message: "Upstream service unavailable",
        error: err.message,
      });
    },
  });

app.use(
  "/auth",
  createProxy(process.env.AUTH_SERVICE_URL || "http://auth-service:4001")
);
app.use(
  "/user",
  createProxy(process.env.USER_SERVICE_URL || "http://user-service:4002")
);
app.use(
  "/reviews",
  createProxy(process.env.REVIEW_SERVICE_URL || "http://review-service:4003")
);
app.use(
  "/catalog",
  createProxy(process.env.CATALOG_SERVICE_URL || "http://catalog-service:4004")
);
app.use(
  "/media",
  createProxy(process.env.MEDIA_SERVICE_URL || "http://media-service:4005")
);
app.use(
  "/notifications",
  createProxy(
    process.env.NOTIFICATION_SERVICE_URL || "http://notification-service:4006"
  )
);

app.listen(port, (err) => {
  if (err) {
    console.log(err);
    return;
  }

  console.log(`API gateway running on port ${port}`);
});
