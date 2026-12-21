import express from "express";
import { ObjectId } from "mongodb";
import { z } from "zod";
import { fileURLToPath } from "node:url";

const fields = z
  .strictObject({
    title: z.string().trim().min(5).max(100),
    service: z.string().trim().min(2).max(40),
    severity: z.enum(["Critical", "High", "Low"]),
    details: z.string().trim().min(5).max(1000),
    owner: z.string().trim().max(50),
    status: z.enum(["Open", "Investigating", "Resolved"]),
    resolution: z.string().trim().max(500),
  })
  .superRefine((data, ctx) => {
    if (data.status === "Resolved" && data.resolution.length < 5)
      ctx.addIssue({
        code: "custom",
        path: ["resolution"],
        message: "Describe the fix in at least 5 characters.",
      });
  });

export function createApp(records) {
  const app = express();
  app.use(express.json({ limit: "16kb" }));
  app.use(
    express.static(fileURLToPath(new URL("../client/dist/", import.meta.url))),
  );
  const path = "/api/incidents";
  app.param("id", (req, res, next, id) => {
    if (!/^[a-f0-9]{24}$/i.test(id))
      return res.status(400).json({ error: "Invalid incident ID." });
    req.recordId = new ObjectId(id);
    next();
  });
  function validate(req, res, next) {
    const parsed = fields.safeParse(req.body);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      return res
        .status(400)
        .json({ error: (issue.path[0] || "Request") + ": " + issue.message });
    }
    req.fields = parsed.data;
    next();
  }
  app.get(path, async (req, res) => {
    res.json(await records.find().sort({ updatedAt: -1, _id: -1 }).toArray());
  });
  app.post(path, validate, async (req, res) => {
    const now = new Date();
    const record = { ...req.fields, createdAt: now, updatedAt: now };
    const result = await records.insertOne(record);
    res.status(201).json({ ...record, _id: result.insertedId });
  });
  app.put(path + "/:id", validate, async (req, res) => {
    const record = await records.findOneAndUpdate(
      { _id: req.recordId },
      { $set: { ...req.fields, updatedAt: new Date() } },
      { returnDocument: "after" },
    );
    if (!record)
      return res
        .status(404)
        .json({ error: "Incident no longer exists. Refresh the page." });
    res.json(record);
  });
  app.delete(path + "/:id", async (req, res) => {
    const result = await records.deleteOne({ _id: req.recordId });
    if (!result.deletedCount)
      return res
        .status(404)
        .json({ error: "Incident already removed. Refresh the page." });
    res.sendStatus(204);
  });
  app.use((req, res) => res.status(404).json({ error: "Route not found." }));
  app.use((err, req, res, next) => {
    if (err.status === 413)
      return res.status(413).json({ error: "Request too large." });
    if (err.status === 400)
      return res.status(400).json({ error: "Invalid JSON." });
    console.error(err.name);
    res
      .status(503)
      .json({ error: "Service unavailable. Check MongoDB and try again." });
  });
  return app;
}
