import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Order from "@/models/Order";
import Customer from "@/models/Customer";
import { getAuthUser } from "@/lib/auth";

// GET /api/orders/my-orders - List paid template orders belonging to the logged-in user
export async function GET(req: NextRequest) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const account = await Customer.findById(auth.userId).select("email").lean();
    const matchConditions: Record<string, unknown>[] = [{ customerId: auth.userId }];

    if (
      account?.email &&
      !account.email.endsWith("@guest.mangalpatrika.in") &&
      !account.email.endsWith("@guest.Mangal Patrika.in")
    ) {
      matchConditions.push({ "customer.email": account.email.toLowerCase().trim() });
    }

    const orders = await Order.find({
      status: "paid",
      $or: matchConditions,
    })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      orders,
    });
  } catch (error: unknown) {
    console.error("Fetch My Orders Error:", error);
    const message = error instanceof Error ? error.message : "Failed to load orders";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
