import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { NextRequest } from "next/server";
import Otp from "@/models/Otp";

export type UserRole = "super_admin" | "admin";

export const ALLOWED_ADMIN_EMAIL = "mangalpatrikaa@gmail.com";
export const TEST_OTP = "1234";

export function isOtpTestMode(): boolean {
  return process.env.NODE_ENV !== "production";
}

export function normalizeOtpKey(identifier: string): string {
  const trimmed = identifier.trim().toLowerCase();
  if (trimmed.includes("@")) return trimmed;
  const digits = trimmed.replace(/[^0-9]/g, "");
  return digits || trimmed;
}

export async function verifyLoginOtp(
  identifier: string,
  role: "admin" | "client",
  otp: string
): Promise<{ valid: boolean; error?: string }> {
  if (isOtpTestMode()) {
    if (otp === TEST_OTP) return { valid: true };
    return { valid: false, error: "Galat OTP! Kripya sahi OTP enter karein." };
  }

  const key = normalizeOtpKey(identifier);
  const record = await Otp.findOne({ key, role });
  if (!record || record.expiresAt.getTime() < Date.now()) {
    return { valid: false, error: "OTP expire ho gaya hai ya invalid hai. Naya OTP mangwayein." };
  }
  if (record.otp !== otp) {
    return { valid: false, error: "Galat OTP! Kripya sahi OTP enter karein." };
  }

  await Otp.deleteOne({ _id: record._id });
  return { valid: true };
}

const JWT_SECRET = process.env.JWT_SECRET || "mangalpatrika_jwt_secret_dev_key";

export interface AuthTokenPayload {
  userId: string;
  email: string;
  role: UserRole;
  name: string;
}

// Hash password with salt
export async function hashPassword(password: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(password, salt);
}

// Compare plain password with hash
export async function verifyPassword(
  plain: string,
  hashed: string
): Promise<boolean> {
  return bcrypt.compare(plain, hashed);
}

// Generate JWT token (default: 7 days validity)
export function signToken(
  payload: AuthTokenPayload,
  expiresIn: string | number = "7d"
): string {
  // @ts-expect-error jsonwebtoken types signature compatibility
  return jwt.sign(payload, JWT_SECRET, { expiresIn });
}

// Verify JWT token
export function verifyToken(token: string): AuthTokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthTokenPayload;
    return decoded;
  } catch {
    return null;
  }
}

// Extract Admin payload (checks Authorization header, admin_token, or auth_token cookie)
export function getAuthAdmin(req: NextRequest): AuthTokenPayload | null {
  // 1. Check Bearer token
  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.substring(7).trim();
    const verified = verifyToken(token);
    if (verified && verified.role === "admin") return verified;
  }

  // 2. Check cookies: admin_token first, then auth_token
  const cookieToken =
    req.cookies.get("admin_token")?.value ||
    req.cookies.get("auth_token")?.value;

  if (cookieToken) {
    const verified = verifyToken(cookieToken);
    if (verified && verified.role === "admin") return verified;
  }

  return null;
}

// Extract Super Admin payload (checks Authorization header or super_admin_token cookie)
export function getAuthSuperAdmin(req: NextRequest): AuthTokenPayload | null {
  // 1. Check Bearer token
  const authHeader = req.headers.get("authorization");
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.substring(7).trim();
    const verified = verifyToken(token);
    if (verified && verified.role === "super_admin") return verified;
  }

  // 2. Check cookie: super_admin_token
  const cookieToken = req.cookies.get("super_admin_token")?.value;
  if (cookieToken) {
    const verified = verifyToken(cookieToken);
    if (verified && verified.role === "super_admin") return verified;
  }

  return null;
}

// Generic user extraction
export function getAuthUser(req: NextRequest): AuthTokenPayload | null {
  return getAuthAdmin(req) || getAuthSuperAdmin(req);
}
