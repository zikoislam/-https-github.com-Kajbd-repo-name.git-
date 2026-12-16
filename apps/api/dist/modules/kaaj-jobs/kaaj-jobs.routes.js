"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.kaajJobsRouter = void 0;
const express_1 = require("express");
const zod_1 = require("zod");
exports.kaajJobsRouter = (0, express_1.Router)();
const createJobSchema = zod_1.z.object({
    customerId: zod_1.z.string().min(1),
    bookingType: zod_1.z.enum(["catalog", "direct_book", "open_bid", "recurring"]),
    title: zod_1.z.string().min(3),
    description: zod_1.z.string().min(3),
    urgency: zod_1.z.enum(["normal", "urgent"]).default("normal"),
    agreedPrice: zod_1.z.number().min(100),
    currency: zod_1.z.string().default("BDT"),
    lat: zod_1.z.number(),
    lng: zod_1.z.number(),
    checklist: zod_1.z.array(zod_1.z.object({ item: zod_1.z.string(), done: zod_1.z.boolean().default(false) })).optional(),
});
const jobsStore = new Map();
exports.kaajJobsRouter.post("/jobs", (req, res) => {
    const parsed = createJobSchema.safeParse(req.body);
    if (!parsed.success) {
        res.status(400).json({ error: "Invalid job payload", details: parsed.error.flatten() });
        return;
    }
    const jobId = `job_${Date.now()}`;
    const releaseOtp = String(Math.floor(1000 + Math.random() * 9000));
    const job = {
        id: jobId,
        ...parsed.data,
        status: parsed.data.bookingType === "open_bid" ? "bidding" : "assigned",
        releaseOtp,
        geoMatchRadiusKm: 5,
        createdAt: new Date().toISOString(),
    };
    jobsStore.set(jobId, job);
    res.status(201).json({ job, geoAlertSentWithinMs: 120 });
});
exports.kaajJobsRouter.post("/jobs/:id/complete", (req, res) => {
    const job = jobsStore.get(String(req.params.id));
    if (!job) {
        res.status(404).json({ error: "Job not found" });
        return;
    }
    const { releaseOtp, afterPhotos, checklistCompleted } = req.body;
    if (!afterPhotos?.length || !checklistCompleted) {
        res.status(400).json({ error: "After photos and digital checklist completion are required" });
        return;
    }
    if (releaseOtp !== job.releaseOtp) {
        res.status(400).json({ error: "Invalid 4-digit Release OTP" });
        return;
    }
    const price = Number(job.agreedPrice || 0);
    const commissionRate = job.urgency === "urgent" ? 0.15 : 0.1;
    const commissionAmount = Math.round(price * commissionRate);
    job.status = "completed";
    res.json({
        jobId: job.id,
        status: "completed",
        agreedPrice: price,
        commissionRate,
        commissionDeducted: commissionAmount,
    });
});
