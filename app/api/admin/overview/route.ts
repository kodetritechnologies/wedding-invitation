import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Customer from "@/models/Customer";
import Wedding from "@/models/Wedding";
import Client from "@/models/Client";
import Guest from "@/models/Guest";
import { requireAdmin } from "@/lib/api-guard";

export async function GET(req: NextRequest) {
  return requireAdmin(req, async () => {
    try {
      await dbConnect();

      const [totalAdmins, totalWeddings, totalClients, totalGuests, recentAdmins] =
        await Promise.all([
          Customer.estimatedDocumentCount(),
          Wedding.estimatedDocumentCount(),
          Client.estimatedDocumentCount(),
          Guest.estimatedDocumentCount(),
          Customer.find()
            .select("name email createdAt")
            .sort({ createdAt: -1 })
            .limit(50)
            .lean(),
        ]);

      return NextResponse.json({
        success: true,
        stats: {
          totalAdmins,
          totalWeddings,
          totalClients,
          totalGuests,
        },
        recentAdmins,
      });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to load overview";
      return NextResponse.json({ success: false, error: message }, { status: 500 });
    }
  });
}
