"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.costGuideRouter = void 0;
const express_1 = require("express");
exports.costGuideRouter = (0, express_1.Router)();
const COST_GUIDE_DATA = {
    "ac-repair": { min: 500, max: 1200, currency: "BDT" },
    "plumbing": { min: 300, max: 800, currency: "BDT" },
    "electrical": { min: 250, max: 700, currency: "BDT" },
    "cleaning": { min: 600, max: 1500, currency: "BDT" },
    "carpentry": { min: 400, max: 1200, currency: "BDT" },
};
/**
 * GET /api/v1/cost-guide?category=ac-repair&area=mirpur
 * Returns area-based average cost range for price transparency.
 */
exports.costGuideRouter.get("/cost-guide", (req, res) => {
    const category = String(req.query.category || "ac-repair").toLowerCase();
    const area = String(req.query.area || "Dhaka");
    const guide = COST_GUIDE_DATA[category] || { min: 300, max: 1000, currency: "BDT" };
    res.json({
        category,
        area,
        minAvgPrice: guide.min,
        maxAvgPrice: guide.max,
        currency: guide.currency,
    });
});
/**
 * GET /api/v1/workers/express?category=electrical&lat=23.81&lng=90.36
 * Same-Day Express (<2h) filter: returns online workers within 3-5 km.
 */
exports.costGuideRouter.get("/workers/express", (req, res) => {
    const category = String(req.query.category || "general");
    res.json({
        filter: "express_under_2h",
        category,
        radiusKm: 5,
        workers: [
            {
                id: "wrk_101",
                name: "Kamrul Hasan",
                baseRate: 400,
                currency: "BDT",
                ratingAvg: 4.9,
                totalJobsDone: 142,
                isOnline: true,
                ecoFriendlyBadge: true,
                distanceKm: 1.8,
            },
            {
                id: "wrk_102",
                name: "Rafiqul Islam",
                baseRate: 350,
                currency: "BDT",
                ratingAvg: 4.7,
                totalJobsDone: 89,
                isOnline: true,
                ecoFriendlyBadge: false,
                distanceKm: 3.2,
            },
        ],
    });
});
