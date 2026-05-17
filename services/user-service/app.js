import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import client from "prom-client";

const app = express();
const port = Number(process.env.PORT) || 4002;

mongoose
  .connect(process.env.MONGODB_URI || "mongodb://mongo:27017/albumlog")
  .then(() => {
    console.log("DB OK");
  })
  .catch((err) => {
    console.log("DB error", err);
  });

const UserSchema = new mongoose.Schema(
  {
    nickname: {
      type: String,
      required: true,
      unique: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    avatarUrl: String,
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", UserSchema);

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

app.get("/user/:id", async (req, res) => {
  try {
    const userId = req.params.id;
    const doc = await User.findOne({ _id: userId });

    if (!doc) {
      return res.status(404).json({ message: "User not found" });
    }

    const { passwordHash, ...userData } = doc._doc;
    res.json(userData);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Unable to get user. Try later." });
  }
});

app.get("/user/search/:nickname", async (req, res) => {
  try {
    const doc = await User.find({
      nickname: { $regex: req.params.nickname, $options: "i" },
    })
      .select("-passwordHash")
      .limit(10);

    if (!doc) {
      return res.status(404).json({ message: "Users not found" });
    }

    res.json(doc);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Unable to get users. Try later." });
  }
});

app.listen(port, (err) => {
  if (err) {
    console.log(err);
    return;
  }

  console.log(`User service running on port ${port}`);
});
