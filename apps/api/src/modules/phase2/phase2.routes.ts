import { Router, Request, Response } from "express";
import crypto from "crypto";

export const phase2Router = Router();

/**
 * POST /api/v1/phase2/auto-quote
 * Smart Lead Matching: generates instant quotes from workers' pre-set Rate Cards.
 */
phase2Router.post("/auto-quote", (req: Request, res: Response) => {
  const { jobId, category } = req.body as { jobId?: string; category?: string };
  if (!jobId || !category) {
    res.status(400).json({ error: "jobId and category are required" });
    return;
  }

  res.json({
    jobId,
    category,
    autoQuotes: [
      { workerId: "wrk_101", name: "Kamrul Hasan", quotedPrice: 750, etaMins: 35, rating: 4.9 },
      { workerId: "wrk_102", name: "Rafiqul Islam", quotedPrice: 700, etaMins: 45, rating: 4.7 },
    ],
  });
});

/**
 * POST /api/v1/phase2/jobs/:id/replace-worker
 * Worker Replacement Guarantee: auto-assigns next top-rated worker at the same rate.
 */
phase2Router.post("/jobs/:id/replace-worker", (req: Request, res: Response) => {
  const jobId = String(req.params.id);
  const { cancelledWorkerId, agreedPrice } = req.body as {
    cancelledWorkerId?: string;
    agreedPrice?: number;
  };

  res.json({
    jobId,
    previousWorkerId: cancelledWorkerId || "wrk_101",
    replacementWorker: {
      workerId: "wrk_103",
      name: "Tariqul Alam",
      rating: 4.85,
      guaranteedPrice: agreedPrice || 800,
      etaMins: 25,
    },
    status: "REPLACED_AT_SAME_RATE",
  });
});

/**
 * POST /api/v1/phase2/video-inspection/session
 * Video Quote / Live Video Inspection (WebRTC / Agora).
 */
phase2Router.post("/video-inspection/session", (req: Request, res: Response) => {
  const { jobId, customerId, workerId } = req.body as {
    jobId?: string;
    customerId?: string;
    workerId?: string;
  };

  const channelName = `kaajbd_inspect_${jobId || Date.now()}`;
  const sessionToken = crypto.randomBytes(24).toString("hex");

  res.status(201).json({
    channelName,
    sessionToken,
    provider: "webrtc_agora",
    participants: [customerId || "cust_1", workerId || "wrk_101"],
    expiresInSeconds: 1800,
  });
});
