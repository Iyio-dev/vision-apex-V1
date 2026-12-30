import express from "express";
import { fileURLToPath } from "node:url";

export const app = express();
app.disable("x-powered-by");
app.get("/api/health", (_, res) => res.json({ status: "ok" }));
app.use(express.static(fileURLToPath(new URL("../dist/", import.meta.url))));
