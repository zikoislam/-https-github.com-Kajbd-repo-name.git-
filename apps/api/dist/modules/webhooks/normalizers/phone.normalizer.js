"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeBdPhone = normalizeBdPhone;
const app_error_1 = require("../../../core/errors/app.error");
const BENGALI_DIGITS = {
    "০": "0",
    "১": "1",
    "২": "2",
    "৩": "3",
    "৪": "4",
    "৫": "5",
    "৬": "6",
    "৭": "7",
    "৮": "8",
    "৯": "9",
};
function normalizeBdPhone(rawPhone) {
    const ascii = rawPhone.replace(/[০-৯]/g, (ch) => BENGALI_DIGITS[ch] ?? ch);
    const cleaned = ascii.replace(/[\s\-()]/g, "");
    let normalized = cleaned;
    if (normalized.startsWith("8801")) {
        normalized = "+" + normalized;
    }
    else if (normalized.startsWith("01")) {
        normalized = "+88" + normalized;
    }
    else if (normalized.startsWith("1") && normalized.length === 10) {
        normalized = "+880" + normalized;
    }
    if (!/^\+8801[3-9]\d{8}$/.test(normalized)) {
        throw new app_error_1.ValidationError("INVALID_PHONE_FORMAT: Unrecoverable Bangladesh mobile number");
    }
    return normalized;
}
