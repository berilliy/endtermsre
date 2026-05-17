import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import client from "prom-client";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { body, validationResult } from "express-validator";

const app = express();
const port = Number(process.env.PORT) || 4001;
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

const registerValidation = [
  body("email", "Wrong email format").isEmail(),
  body("password", "Password must have 6 characters").isLength({
    min: 6,
    max: 100,
  }),
  body("nickname", "Nickname must have 4 characters").isLength({
    min: 4,
    max: 30,
  }),
  body("avatarUrl", "Wrong avatar URL").optional().isURL(),
];

const loginValidation = [
  body("email", "Wrong email format").isEmail(),
  body("password", "Password must have 6 characters").isLength({ min: 6 }),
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

app.post(
  "/auth/register",
  registerValidation,
  handleValidationErrors,
  async (req, res) => {
    try {
      const password = req.body.password;
      const salt = await bcrypt.genSalt(10);
      const hash = await bcrypt.hash(password, salt);

      const doc = new User({
        email: req.body.email,
        nickname: req.body.nickname,
        avatarUrl: req.body.avatarUrl,
        passwordHash: hash,
      });

      const user = await doc.save();

      const token = jwt.sign({ _id: user._id }, jwtSecret, {
        expiresIn: "30d",
      });

      const { passwordHash, ...userData } = user._doc;

      res.json({
        ...userData,
        token,
      });
    } catch (err) {
      console.log(err);
      res.status(500).json({
        message: "Unable to register. Try later.",
      });
    }
  }
);

app.post(
  "/auth/login",
  loginValidation,
  handleValidationErrors,
  async (req, res) => {
    try {
      const user = await User.findOne({ email: req.body.email });

      if (!user) {
        return res.status(400).json({
          message: "Wrong email or password",
        });
      }

      const isValidPass = await bcrypt.compare(
        req.body.password,
        user._doc.passwordHash
      );

      if (!isValidPass) {
        return res.status(400).json({
          message: "Wrong email or password",
        });
      }

      const token = jwt.sign({ _id: user._id }, jwtSecret, {
        expiresIn: "30d",
      });

      const { passwordHash, ...userData } = user._doc;

      res.json({
        ...userData,
        token,
      });
    } catch (err) {
      console.log(err);
      res.status(500).json({
        message: "Unable to login. Try later.",
      });
    }
  }
);

app.get("/auth/me", checkAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId);

    if (!user) {
      return res.status(404).json({ message: "Unable to find user" });
    }

    const { passwordHash, ...userData } = user._doc;

    res.json({
      ...userData,
    });
  } catch (err) {
    console.log(err);
    res.status(500).json({
      message: "Unable to get profile. Try later.",
    });
  }
});

app.listen(port, (err) => {
  if (err) {
    console.log(err);
    return;
  }

  console.log(`Auth service running on port ${port}`);
});
