"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.geoRouter = void 0;
const express_1 = require("express");
const address_normalizer_1 = require("../webhooks/normalizers/address.normalizer");
exports.geoRouter = (0, express_1.Router)();
exports.geoRouter.get("/lookup", async (req, res, next) => {
    try {
        const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
        const type = typeof req.query.type === "string" ? req.query.type : "all";
        const districtFilter = typeof req.query.districtId === "string" ? req.query.districtId.toLowerCase() : "";
        const registry = await (0, address_normalizer_1.loadPostalRegistry)();
        const filtered = registry.filter((entry) => {
            if (districtFilter && entry.District.toLowerCase() !== districtFilter)
                return false;
            if (!q)
                return true;
            if (type === "district")
                return entry.District.toLowerCase().includes(q);
            if (type === "thana")
                return entry.Thana.toLowerCase().includes(q);
            return (entry.District.toLowerCase().includes(q) ||
                entry.Thana.toLowerCase().includes(q) ||
                entry.PostCode.includes(q));
        });
        res.json({ success: true, count: filtered.length, data: filtered.slice(0, 50) });
    }
    catch (err) {
        next(err);
    }
});
