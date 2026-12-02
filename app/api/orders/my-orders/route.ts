import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Order from "@/models/Order";
import Admin from "@/models/Admin";
import { getAuthUser } from "@/lib/auth";

// GET /api/orders/my-orders - List paid template orders belonging to the logged-in user
export async function GET(req: NextRequest) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const account = await Admin.findById(auth.userId).select("email phone").lean();
    const matchConditions: Record<string, unknown>[] = [{ userId: auth.userId }];

    if (
      account?.email &&
      !account.email.endsWith("@guest.vivahvaani.in") &&
      !account.email.endsWith("@guest.Mangal Patrika.in")
    ) {
      matchConditions.push({ customerEmail: account.email.toLowerCase().trim() });
    }
    if (account?.phone) {
      matchConditions.push({ customerPhone: account.phone.trim() });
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
