import Customer from "@/models/Customer";
import { IOrder } from "@/models/Order";

/**
 * Finds an existing customer account by email or silently creates one
 * for guest checkouts, then links the order's customerId to that account.
 */
export async function linkOrCreateCustomerAccount(order: IOrder) {
  const normalizedEmail = order.customer?.email?.toLowerCase().trim();
  const rawPhone = order.customer?.phone?.trim();
  const cleanPhone = rawPhone ? rawPhone.replace(/[^0-9]/g, "") : "";

  const accountEmail =
    normalizedEmail && normalizedEmail.includes("@")
      ? normalizedEmail
      : `guest_${cleanPhone || Date.now()}@guest.vivahvaani.in`;

  let account = await Customer.findOne({ email: accountEmail });

  if (!account) {
    account = await Customer.create({
      name: order.customer?.name || "Customer",
      email: accountEmail,
    });
  }

  order.customerId = account._id as any;
  await order.save();

  return account;
}
