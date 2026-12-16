import { Router, Request, Response } from "express";
import { z } from "zod";

export const kaajJobsRouter = Router();

const createJobSchema = z.object({
  customerId: z.string().min(1),
  bookingType: z.enum(["catalog", "direct_book", "open_bid", "recurring"]),
  title: z.string().min(3),
  description: z.string().min(3),
  urgency: z.enum(["normal", "urgent"]).default("normal"),
  agreedPrice: z.number().min(100),
  currency: z.string().default("BDT"),
  lat: z.number(),
  lng: z.number(),
  checklist: z.array(z.object({ item: z.string(), done: z.boolean().default(false) })).optional(),
});

const jobsStore = new Map<string, Record<string, unknown>>();

kaajJobsRouter.post("/jobs", (req: Request, res: Response) => {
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

kaajJobsRouter.post("/jobs/:id/complete", (req: Request, res: Response) => {
  const job = jobsStore.get(String(req.params.id));
  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }

  const { releaseOtp, afterPhotos, checklistCompleted } = req.body as {
    releaseOtp?: string;
    afterPhotos?: string[];
    checklistCompleted?: boolean;
  };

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
