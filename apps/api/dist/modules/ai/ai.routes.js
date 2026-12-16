"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
exports.aiRouter = (0, express_1.Router)();
const estimateSchema = zod_1.z.object({
    category: zod_1.z.string().min(1),
    description: zod_1.z.string().min(3),
    area: zod_1.z.string().optional(),
});
exports.aiRouter.post("/estimate-price", (req, res) => {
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
exports.aiRouter.post("/diagnose-image", (req, res) => {
    const { imageUrl, description } = req.body;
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
exports.aiRouter.post("/translate-chat", (req, res) => {
    const { originalText, sourceLang, targetLang } = req.body;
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
