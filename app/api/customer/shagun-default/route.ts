import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Customer from "@/models/Customer";
import SiteSettings from "@/models/SiteSettings";
import { getAuthUser } from "@/lib/auth";

// GET /api/customer/shagun-default - Get customer's default Shagun QR/UPI and global fallback
export async function GET(req: NextRequest) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const [customer, siteSettings] = await Promise.all([
      Customer.findById(auth.userId).select("defaultShagun").lean(),
      SiteSettings.findOne().select("defaultShagun").lean(),
    ]);

    const customerDefault = {
      qrUrl: customer?.defaultShagun?.qrUrl?.trim() || "",
      upiId: customer?.defaultShagun?.upiId?.trim() || "",
      label: customer?.defaultShagun?.label?.trim() || "Shagun & Blessings",
    };

    const siteDefault = {
      qrUrl: siteSettings?.defaultShagun?.qrUrl?.trim() || "",
      upiId: siteSettings?.defaultShagun?.upiId?.trim() || "",
      label: siteSettings?.defaultShagun?.label?.trim() || "Shagun & Blessings",
    };

    const hasCustomerDefault = Boolean(customerDefault.qrUrl || customerDefault.upiId);
    const effectiveDefault = hasCustomerDefault ? customerDefault : siteDefault;

    return NextResponse.json({
      success: true,
      customerDefault,
      siteDefault,
      effectiveDefault,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load default Shagun";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}

// PUT /api/customer/shagun-default - Save customer's default Shagun QR/UPI
export async function PUT(req: NextRequest) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => ({}));
    const qrUrl = typeof body.qrUrl === "string" ? body.qrUrl.trim() : "";
    const upiId = typeof body.upiId === "string" ? body.upiId.trim() : "";
    const label =
      typeof body.label === "string" && body.label.trim()
        ? body.label.trim()
        : "Shagun & Blessings";

    await dbConnect();

    const updated = await Customer.findByIdAndUpdate(
      auth.userId,
      {
        $set: {
          defaultShagun: { qrUrl, upiId, label },
        },
      },
      { new: true, strict: false }
    )
      .select("defaultShagun")
      .lean();

    if (!updated) {
      return NextResponse.json({ success: false, error: "Customer not found" }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      customerDefault: {
        qrUrl: updated.defaultShagun?.qrUrl || "",
        upiId: updated.defaultShagun?.upiId || "",
        label: updated.defaultShagun?.label || "Shagun & Blessings",
      },
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to save default Shagun";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
