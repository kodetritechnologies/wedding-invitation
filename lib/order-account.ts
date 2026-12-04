import Customer from "@/models/Customer";
import { IOrder } from "@/models/Order";


export async function linkOrCreateCustomerAccount(order: IOrder) {
  const normalizedEmail = order.customer?.email?.toLowerCase().trim();

  if (!normalizedEmail || !normalizedEmail.includes("@")) {
    throw new Error("Customer email is required to create or link an account.");
  }

  let account = await Customer.findOne({ email: normalizedEmail });

  if (!account) {
    account = await Customer.create({
      name: order.customer?.name || "Customer",
      email: normalizedEmail,
    });
  }

  order.customerId = account._id as any;
  await order.save();

  return account;
}
