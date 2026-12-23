require("dotenv").config();
const express = require("express"),
  cors = require("cors"),
  morgan = require("morgan"),
  mongoose = require("mongoose");
const routes = require("./routes/links");
const app = express();
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true }));
app.use(express.json({ limit: "1mb" }));
app.use(morgan("tiny"));
app.get("/api/health", (_, res) =>
  res.json({ ok: true, service: "SaveLinks" }),
);
app.use("/api/links", routes);
app.use((err, req, res, next) => {
  console.error("API Error:", err);
  let status = 500, message = "Server error";
  if (err.name === "CastError") { status = 400; message = "Invalid id"; }
  else if (err.name === "ValidationError") { status = 400; message = Object.values(err.errors).map(x => x.message).join(", "); }
  else if (err.status) { status = err.status; message = err.message; }
  res.status(status).json({ error: message });
});
mongoose
  .connect(process.env.MONGODB_URI)
  .then(() =>
    app.listen(process.env.PORT || 5000, () =>
      console.log("SaveLinks API running"),
    ),
  )
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
