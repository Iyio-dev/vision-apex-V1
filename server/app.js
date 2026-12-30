import { generation } from "./generation.js";
import { reviews } from "./reviews.js";
import { cloud } from "./cloud.js";
import { suggestions } from "./suggestions.js";
import express from "express";
import { fileURLToPath } from "node:url";

export const app = express();
app.disable("x-powered-by");
app.use("/api/v1/cloud", cloud(process.env.VISION64_DB_PATH));
app.use("/api/v1/generate", generation());
app.use("/api/v1/review", reviews());
app.use("/api/v1/suggest", suggestions());
app.get("/api/health", (_, res) => res.json({ status: "ok" }));
app.use(express.static(fileURLToPath(new URL("../dist/", import.meta.url))));
