import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Order from "@/models/Order";
import Admin from "@/models/Admin";
import { getAuthUser } from "@/lib/auth";

// GET /api/orders/check-access?slug=...
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const slug = (searchParams.get("slug") || "").trim();

    if (!slug) {
      return NextResponse.json(
        { success: false, error: "Template slug is required" },
        { status: 400 }
      );
    }

    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ success: true, hasPurchased: false });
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

    const paidOrder = await Order.findOne({
      templateSlug: slug,
      status: "paid",
      $or: matchConditions,
    })
      .select("_id orderId")
      .lean();

    return NextResponse.json({
      success: true,
      hasPurchased: Boolean(paidOrder),
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to check access";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
