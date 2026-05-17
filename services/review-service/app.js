import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import client from "prom-client";
import jwt from "jsonwebtoken";
import { body, validationResult } from "express-validator";

const app = express();
const port = Number(process.env.PORT) || 4003;
const jwtSecret = process.env.JWT_SECRET || "your_jwt_secret_here";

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

const ReviewSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
    },
    text: {
      type: String,
      required: true,
    },
    rating: {
      type: Number,
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    albumName: {
      type: String,
      required: true,
    },
    albumArtist: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", UserSchema);
const Review = mongoose.model("Review", ReviewSchema);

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

const reviewValidation = [
  body("title", "Review must have a title between 4 and 40 characters").isLength({
    min: 4,
    max: 40,
  }),
  body("text", "Review must have a text with 10 to 1500 characters").isLength({
    min: 10,
    max: 1500,
  }),
  body("rating", "Review must have a rating").isNumeric(),
  body("albumName", "Album name is required").isString(),
  body("albumArtist", "Album artist is required").isString(),
];

const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json(errors.array());
  }

  next();
};

const checkAuth = (req, res, next) => {
  const token = (req.headers.authorization || "").replace(/Bearer\s?/, "");

  if (!token) {
    return res.status(403).json({ message: "No access" });
  }

  try {
    const decoded = jwt.verify(token, jwtSecret);
    req.userId = decoded._id;
    next();
  } catch (err) {
    return res.status(403).json({ message: "No access" });
  }
};

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.get("/metrics", async (_req, res) => {
  res.set("Content-Type", register.contentType);
  res.end(await register.metrics());
});

app.get("/reviews", async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 5;
    const startIndex = (page - 1) * limit;
    const total = await Review.countDocuments();

    const reviews = await Review.find()
      .sort({ $natural: -1 })
      .skip(startIndex)
      .limit(limit)
      .populate({ path: "user", select: "-passwordHash" })
      .exec();

    res.json({
      reviews,
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Unable to get reviews. Try later." });
  }
});

app.get("/reviews/:id", async (req, res) => {
  try {
    const reviewId = req.params.id;
    const doc = await Review.findOne({ _id: reviewId })
      .populate({ path: "user", select: "-passwordHash" })
      .exec();

    if (!doc) {
      return res.status(404).json({ message: "Review not found" });
    }

    res.json(doc);
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Unable to get reviews. Try later." });
  }
});

app.post("/reviews/album", async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 5;
    const startIndex = (page - 1) * limit;

    const total = await Review.countDocuments({
      albumName: req.body.albumName,
      albumArtist: req.body.albumArtist,
    });

    const reviews = await Review.find({
      albumName: req.body.albumName,
      albumArtist: req.body.albumArtist,
    })
      .sort({ $natural: -1 })
      .skip(startIndex)
      .limit(limit)
      .populate({ path: "user", select: "-passwordHash" })
      .exec();

    if (!reviews) {
      return res.status(404).json({ message: "Reviews not found" });
    }

    res.json({
      reviews,
      pages: {
        page: Math.ceil(total / limit),
        total,
      },
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Unable to get reviews. Try later." });
  }
});

app.post("/reviews/user", async (req, res) => {
  try {
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 5;
    const startIndex = (page - 1) * limit;

    const total = await Review.countDocuments({ user: req.body.userId });

    const reviews = await Review.find({ user: req.body.userId })
      .sort({ $natural: -1 })
      .skip(startIndex)
      .limit(limit)
      .populate({ path: "user", select: "-passwordHash" })
      .exec();

    if (!reviews) {
      return res.status(404).json({ message: "Review not found" });
    }

    res.json({
      reviews,
      pages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Unable to get reviews. Try later." });
  }
});

app.post(
  "/reviews",
  reviewValidation,
  handleValidationErrors,
  checkAuth,
  async (req, res) => {
    try {
      const doc = new Review({
        title: req.body.title,
        text: req.body.text,
        rating: req.body.rating,
        albumName: req.body.albumName,
        albumArtist: req.body.albumArtist,
        user: req.userId,
      });

      const review = await doc.save();
      res.json(review);
    } catch (err) {
      console.log(err);
      res.status(500).json({ message: "Unable to post review. Try later." });
    }
  }
);

app.delete("/reviews/:id", checkAuth, async (req, res) => {
  try {
    const reviewId = req.params.id;
    const doc = await Review.findOne({ _id: reviewId });

    if (!doc) {
      return res.status(404).json({ message: "Review not found" });
    }

    await Review.findOneAndDelete({ _id: reviewId });

    res.json({ success: true });
  } catch (err) {
    console.log(err);
    res.status(500).json({ message: "Unable to delete review. Try later." });
  }
});

app.listen(port, (err) => {
  if (err) {
    console.log(err);
    return;
  }

  console.log(`Review service running on port ${port}`);
});
