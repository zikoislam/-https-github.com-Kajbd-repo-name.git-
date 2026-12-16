import { z } from "zod";

export const bdPhoneSchema = z
  .string()
  .regex(/^(\+8801|01)[3-9]\d{8}$/, "Invalid Bangladesh mobile number");

export const otpSendSchema = z.object({
  phone: bdPhoneSchema,
});

export const otpVerifySchema = z.object({
  phone: bdPhoneSchema,
  otp: z.string().regex(/^\d{4}$/, "OTP must be 4 digits"),
  role: z.enum(["customer", "worker"]).default("customer"),
  fullName: z.string().min(2).max(120).optional(),
});

export const jobCreateSchema = z.object({
  title: z.string().min(3).max(200),
  description: z.string().min(10).max(2000),
  urgency: z.enum(["normal", "urgent"]).default("normal"),
  lat: z.number().min(-90).max(90),
  lng: z.number().min(-180).max(180),
});

export const bidCreateSchema = z.object({
  bidAmountBdt: z.number().int().min(100, "Minimum job price is 100 BDT"),
  note: z.string().max(500).optional(),
});
