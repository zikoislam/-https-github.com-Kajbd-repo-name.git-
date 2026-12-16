import { Router, Request, Response } from "express";
import { z } from "zod";

export const aiRouter = Router();

const estimateSchema = z.object({
  category: z.string().min(1),
  description: z.string().min(3),
  area: z.string().optional(),
});

aiRouter.post("/estimate-price", (req: Request, res: Response) => {
  const parsed = estimateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid input", details: parsed.error.flatten() });
    return;
  }
  const { category, description } = parsed.data;
  const isUrgent = /urgent|emergency|leak|spark|broken/i.test(description);
  const baseMin = isUrgent ? 500 : 300;
  const baseMax = isUrgent ? 1500 : 900;

  res.json({
    category,
    estimatedMin: baseMin,
    estimatedMax: baseMax,
    currency: "BDT",
    confidence: 0.86,
    note: isUrgent ? "Urgent issue detected; includes priority estimate." : "Standard market estimate.",
  });
});

aiRouter.post("/diagnose-image", (req: Request, res: Response) => {
  const { imageUrl, description } = req.body as { imageUrl?: string; description?: string };
  if (!imageUrl && !description) {
    res.status(400).json({ error: "imageUrl or description is required" });
    return;
  }
  res.json({
    detectedCategory: "ac-repair",
    probableIssue: "Cooling coil / gas pressure check required",
    suggestedPackage: "AC Jet Wash & Gas Check",
    estimatedRange: { min: 600, max: 1200, currency: "BDT" },
  });
});

aiRouter.post("/translate-chat", (req: Request, res: Response) => {
  const { originalText, sourceLang, targetLang } = req.body as {
    originalText?: string;
    sourceLang?: string;
    targetLang?: string;
  };
  if (!originalText || !targetLang) {
    res.status(400).json({ error: "originalText and targetLang are required" });
    return;
  }
  res.json({
    originalText,
    sourceLang: sourceLang || "auto",
    targetLang,
    translatedText: `[${targetLang}] ${originalText}`,
  });
});
