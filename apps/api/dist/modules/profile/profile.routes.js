"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.profileRouter = void 0;
const express_1 = require("express");
const bcrypt_1 = __importDefault(require("bcrypt"));
const mssql_1 = __importDefault(require("mssql"));
const zod_1 = require("zod");
const connection_1 = require("../../database/connection");
const auth_middleware_1 = require("../../core/middlewares/auth.middleware");
const app_error_1 = require("../../core/errors/app.error");
exports.profileRouter = (0, express_1.Router)();
const updateProfileSchema = zod_1.z.object({
    email: zod_1.z.string().trim().email("Invalid email address").max(150),
});
const changePasswordSchema = zod_1.z.object({
    currentPassword: zod_1.z.string().min(1, "Current password is required"),
    newPassword: zod_1.z.string().min(8, "New password must be at least 8 characters").max(100),
});
exports.profileRouter.get("/", auth_middleware_1.authenticateJwt, async (req, res, next) => {
    try {
        const pool = await (0, connection_1.getPool)();
        const result = await pool
            .request()
            .input("UserId", mssql_1.default.UniqueIdentifier, req.user.sub)
            .query(`SELECT Id, TenantId, Email, Role, IsActive, CreatedAt FROM dbo.Users WHERE Id = @UserId`);
        if (!result.recordset.length) {
            throw new app_error_1.AuthenticationError("User not found");
        }
        res.json({ success: true, profile: result.recordset[0] });
    }
    catch (err) {
        next(err);
    }
});
exports.profileRouter.patch("/", auth_middleware_1.authenticateJwt, async (req, res, next) => {
    try {
        const parsed = updateProfileSchema.safeParse(req.body);
        if (!parsed.success) {
            throw new app_error_1.ValidationError(parsed.error.issues[0]?.message || "Invalid profile data");
        }
        const { email } = parsed.data;
        const pool = await (0, connection_1.getPool)();
        const existing = await pool
            .request()
            .input("TenantId", mssql_1.default.UniqueIdentifier, req.user.tenantId)
            .input("Email", mssql_1.default.NVarChar(150), email)
            .input("UserId", mssql_1.default.UniqueIdentifier, req.user.sub)
            .query(`
        SELECT Id FROM dbo.Users
        WHERE TenantId = @TenantId AND Email = @Email AND Id <> @UserId
      `);
        if (existing.recordset.length > 0) {
            throw new app_error_1.ConflictError("Email is already in use by another user in this tenant");
        }
        const updated = await pool
            .request()
            .input("UserId", mssql_1.default.UniqueIdentifier, req.user.sub)
            .input("Email", mssql_1.default.NVarChar(150), email)
            .query(`
        UPDATE dbo.Users
        SET Email = @Email
        OUTPUT INSERTED.Id, INSERTED.TenantId, INSERTED.Email, INSERTED.Role, INSERTED.IsActive, INSERTED.CreatedAt
        WHERE Id = @UserId
      `);
        if (!updated.recordset.length) {
            throw new app_error_1.AuthenticationError("User not found");
        }
        res.json({ success: true, profile: updated.recordset[0] });
    }
    catch (err) {
        next(err);
    }
});
exports.profileRouter.patch("/password", auth_middleware_1.authenticateJwt, async (req, res, next) => {
    try {
        const parsed = changePasswordSchema.safeParse(req.body);
        if (!parsed.success) {
            throw new app_error_1.ValidationError(parsed.error.issues[0]?.message || "Invalid password payload");
        }
        const { currentPassword, newPassword } = parsed.data;
        const pool = await (0, connection_1.getPool)();
        const userRes = await pool
            .request()
            .input("UserId", mssql_1.default.UniqueIdentifier, req.user.sub)
            .query(`SELECT Id, PasswordHash FROM dbo.Users WHERE Id = @UserId`);
        const user = userRes.recordset[0];
        if (!user) {
            throw new app_error_1.AuthenticationError("User not found");
        }
        const valid = await bcrypt_1.default.compare(currentPassword, user.PasswordHash);
        if (!valid) {
            throw new app_error_1.ValidationError("Current password is incorrect");
        }
        const newHash = await bcrypt_1.default.hash(newPassword, 10);
        await pool
            .request()
            .input("UserId", mssql_1.default.UniqueIdentifier, req.user.sub)
            .input("PasswordHash", mssql_1.default.NVarChar(255), newHash)
            .query(`UPDATE dbo.Users SET PasswordHash = @PasswordHash WHERE Id = @UserId`);
        res.json({ success: true, message: "Password updated successfully" });
    }
    catch (err) {
        next(err);
    }
});
