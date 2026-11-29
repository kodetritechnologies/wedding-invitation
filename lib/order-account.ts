import crypto from "crypto";
import Admin from "@/models/Admin";
import { IOrder } from "@/models/Order";
import { hashPassword } from "@/lib/auth";

/**
 * Finds an existing customer account by email/phone or silently creates one
 * for guest checkouts, then links the order's userId to that account.
 */
export async function linkOrCreateCustomerAccount(order: IOrder) {
  const normalizedEmail = order.customerEmail?.toLowerCase().trim();
  const rawPhone = order.customerPhone?.trim();
  const cleanPhone = rawPhone ? rawPhone.replace(/[^0-9]/g, "") : "";

  const lookupOr: Record<string, unknown>[] = [];
  if (normalizedEmail && normalizedEmail.includes("@")) {
    lookupOr.push({ email: normalizedEmail });
  }
  if (rawPhone) {
    lookupOr.push({ phone: rawPhone });
  }
  if (cleanPhone && cleanPhone !== rawPhone) {
    lookupOr.push({ phone: cleanPhone });
  }

  let account = lookupOr.length > 0 ? await Admin.findOne({ $or: lookupOr }) : null;

  if (!account) {
    const accountEmail =
      normalizedEmail && normalizedEmail.includes("@")
        ? normalizedEmail
        : `guest_${cleanPhone || Date.now()}@guest.vivahvaani.in`;

    const randomPassword = crypto.randomBytes(16).toString("hex");
    const hashedPassword = await hashPassword(randomPassword);

    account = await Admin.create({
      name: order.customerName || "Customer",
      email: accountEmail,
      password: hashedPassword,
      phone: rawPhone || undefined,
      role: "admin",
      status: "active",
      isAutoCreated: true,
    });
  }

  order.userId = account._id as any;
  await order.save();

  return account;
}
