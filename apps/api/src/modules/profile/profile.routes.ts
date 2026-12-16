import { Router, Request, Response, NextFunction } from "express";
import bcrypt from "bcrypt";
import sql from "mssql";
import { z } from "zod";
import { getPool } from "../../database/connection";
import { authenticateJwt } from "../../core/middlewares/auth.middleware";
import { AuthenticationError, ConflictError, ValidationError } from "../../core/errors/app.error";

export const profileRouter = Router();

const updateProfileSchema = z.object({
  email: z.string().trim().email("Invalid email address").max(150),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z.string().min(8, "New password must be at least 8 characters").max(100),
});

profileRouter.get("/", authenticateJwt, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pool = await getPool();
    const result = await pool
      .request()
      .input("UserId", sql.UniqueIdentifier, req.user!.sub)
      .query(`SELECT Id, TenantId, Email, Role, IsActive, CreatedAt FROM dbo.Users WHERE Id = @UserId`);

    if (!result.recordset.length) {
      throw new AuthenticationError("User not found");
    }

    res.json({ success: true, profile: result.recordset[0] });
  } catch (err) {
    next(err);
  }
});

profileRouter.patch("/", authenticateJwt, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message || "Invalid profile data");
    }

    const { email } = parsed.data;
    const pool = await getPool();

    const existing = await pool
      .request()
      .input("TenantId", sql.UniqueIdentifier, req.user!.tenantId)
      .input("Email", sql.NVarChar(150), email)
      .input("UserId", sql.UniqueIdentifier, req.user!.sub)
      .query(`
        SELECT Id FROM dbo.Users
        WHERE TenantId = @TenantId AND Email = @Email AND Id <> @UserId
      `);

    if (existing.recordset.length > 0) {
      throw new ConflictError("Email is already in use by another user in this tenant");
    }

    const updated = await pool
      .request()
      .input("UserId", sql.UniqueIdentifier, req.user!.sub)
      .input("Email", sql.NVarChar(150), email)
      .query(`
        UPDATE dbo.Users
        SET Email = @Email
        OUTPUT INSERTED.Id, INSERTED.TenantId, INSERTED.Email, INSERTED.Role, INSERTED.IsActive, INSERTED.CreatedAt
        WHERE Id = @UserId
      `);

    if (!updated.recordset.length) {
      throw new AuthenticationError("User not found");
    }

    res.json({ success: true, profile: updated.recordset[0] });
  } catch (err) {
    next(err);
  }
});

profileRouter.patch("/password", authenticateJwt, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const parsed = changePasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message || "Invalid password payload");
    }

    const { currentPassword, newPassword } = parsed.data;
    const pool = await getPool();

    const userRes = await pool
      .request()
      .input("UserId", sql.UniqueIdentifier, req.user!.sub)
      .query(`SELECT Id, PasswordHash FROM dbo.Users WHERE Id = @UserId`);

    const user = userRes.recordset[0];
    if (!user) {
      throw new AuthenticationError("User not found");
    }

    const valid = await bcrypt.compare(currentPassword, user.PasswordHash);
    if (!valid) {
      throw new ValidationError("Current password is incorrect");
    }

    const newHash = await bcrypt.hash(newPassword, 10);
    await pool
      .request()
      .input("UserId", sql.UniqueIdentifier, req.user!.sub)
      .input("PasswordHash", sql.NVarChar(255), newHash)
      .query(`UPDATE dbo.Users SET PasswordHash = @PasswordHash WHERE Id = @UserId`);

    res.json({ success: true, message: "Password updated successfully" });
  } catch (err) {
    next(err);
  }
});
