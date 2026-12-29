const express = require("express");
const connectDB = require("./config/database");
const app = express();
const cors = require("cors");
const cookieParser = require("cookie-parser");

const allowedOrigins = [
  ...(process.env.NODE_ENV === "production" ? [] : ["http://localhost:5173", "http://localhost:4173"]),
  process.env.CLIENT_URL,
].filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      callback(null, !origin || allowedOrigins.includes(origin));
    },
    credentials: true,
    exposedHeaders: ["X-DevTinder-Session"],
    methods: ["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "X-DevTinder-Request"],
  })
);
app.use((req, res, next) => {
  const origin = req.get("Origin");
  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({ message: "Origin not allowed" });
  }
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      req.get("X-DevTinder-Request") !== "1") {
    return res.status(403).json({ message: "Request verification failed." });
  }
  res.set("Cache-Control", "no-store");
  next();
});
app.use(express.json());
app.use(cookieParser());

const authRouter = require("./routes/auth");
const profileRouter = require("./routes/profile");
const requestRouter = require("./routes/requests");
const userRouter = require("./routes/user");

app.use("/", authRouter);
app.use("/", profileRouter);
app.use("/", requestRouter);
app.use("/", userRouter);
app.use("/", require("./routes/conversations"));

const PORT = process.env.PORT || 3000;

async function start() {
  if (process.env.NODE_ENV === "production" && !process.env.CLIENT_URL) {
    console.error("Set CLIENT_URL to the HTTPS frontend origin.");
    process.exitCode = 1;
    return;
  }
  if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
    console.error("Set JWT_SECRET to a randomly generated secret of at least 32 bytes.");
    process.exitCode = 1;
    return;
  }

  try {
    await connectDB();
    const relationships = require("./models/connectionRequest");
    if (await relationships.exists({ pairKey: { $exists: false } })) {
      console.error("Run npm run migrate:relationships with the API stopped before starting this version.");
      await require("mongoose").disconnect();
      process.exitCode = 1;
      return;
    }
    await relationships.createIndexes();
    await Promise.all([require("./models/user").init(), require("./models/session").init(), require("./models/message").init(), require("./models/report").init()]);
    app.listen(PORT, () => console.log("Server listening on port " + PORT));
  } catch {
    console.error("Database connection failed. Check MONGODB_URI and database access.");
    process.exitCode = 1;
  }
}

if (require.main === module) start();
module.exports = app;
