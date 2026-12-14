import fs from "node:fs";
import express from "express";
import swaggerUi from "swagger-ui-express";
import dotenv from "dotenv";
import mongoose from "mongoose";
import partsRouter from "./routes/parts.js";

dotenv.config();

try {
  await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
} catch (error) {
  console.error("MongoDB connection failed:", error.message);
  process.exit(1);
}

const app = express();
const port = process.env.PORT || 4000;
const spec = JSON.parse(fs.readFileSync("./swagger.json", "utf8"));
delete spec.host; // use whatever address the docs were opened on

app.use((req, res, next) => {
  const frontendOrigin = process.env.FRONTEND_URL || "http://localhost:3001";
  if (req.headers.origin === frontendOrigin) {
    res.setHeader("Access-Control-Allow-Origin", frontendOrigin);
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, PATCH, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  }
  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});
app.use(express.json());
app.use("/docs", swaggerUi.serve, swaggerUi.setup(spec));

app.get("/", (req, res) => {
  /* #swagger.responses[200] = { description: "OK" } */
  res.json({ message: "API is running" });
});

app.use("/", partsRouter);

app.use((err, req, res, next) => {
  if (err.code === 11000) {
    return res.status(409).json({ message: `${Object.keys(err.keyValue)[0]} already exists` });
  }
  const status = err.name === "ValidationError" ? 400 : err.status || 500;
  res.status(status).json({ message: err.message });
});

app.listen(port, () => {
  console.log(`Server is running on http://localhost:${port}`);
});