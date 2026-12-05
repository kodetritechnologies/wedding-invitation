import { NextRequest, NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import Client, { ShagunType } from "@/models/Client";
import { getAuthUser } from "@/lib/auth";

interface ImportRowInput {
  name?: unknown;
  phone?: unknown;
  email?: unknown;
  address?: unknown;
  notes?: unknown;
  shagunAmount?: unknown;
  shagunType?: unknown;
  shagunNote?: unknown;
  invitationSent?: unknown;
}

const VALID_SHAGUN_TYPES: ShagunType[] = ["cash", "upi", "gift", "both"];

function parseShagunType(raw: unknown): ShagunType {
  const val = String(raw || "").trim().toLowerCase();
  if (val === "cash + gift" || val === "cash+gift" || val === "both") return "both";
  if (VALID_SHAGUN_TYPES.includes(val as ShagunType)) return val as ShagunType;
  return "cash";
}

function parseInvitationSent(raw: unknown): boolean {
  if (typeof raw === "boolean") return raw;
  const val = String(raw || "").trim().toLowerCase();
  return val === "sent" || val === "yes" || val === "true" || val === "1";
}

// POST /api/customer/clients/import - Bulk import families from CSV rows
export async function POST(req: NextRequest) {
  try {
    const auth = getAuthUser(req);
    if (!auth) {
      return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const rows: ImportRowInput[] = Array.isArray(body?.rows) ? body.rows : [];

    if (rows.length === 0) {
      return NextResponse.json(
        { success: false, error: "No rows provided to import." },
        { status: 400 }
      );
    }

    if (rows.length > 500) {
      return NextResponse.json(
        { success: false, error: "Maximum 500 rows can be imported at once." },
        { status: 400 }
      );
    }

    const docsToInsert: Record<string, unknown>[] = [];
    let skippedCount = 0;

    for (const row of rows) {
      const name = typeof row.name === "string" ? row.name.trim() : String(row.name || "").trim();
      if (!name) {
        skippedCount++;
        continue;
      }

      const phone = row.phone ? String(row.phone).trim() : undefined;
      const email = row.email ? String(row.email).trim().toLowerCase() : undefined;
      const address = row.address ? String(row.address).trim() : undefined;
      const notes = row.notes ? String(row.notes).trim() : undefined;
      const shagunNote = row.shagunNote ? String(row.shagunNote).trim() : undefined;
      const parsedAmount = Number(String(row.shagunAmount ?? "0").replace(/[^\d.]/g, ""));
      const shagunAmount = Number.isFinite(parsedAmount) ? Math.max(0, parsedAmount) : 0;
      const shagunType = parseShagunType(row.shagunType);
      const invitationSent = parseInvitationSent(row.invitationSent);

      docsToInsert.push({
        customerId: auth.userId,
        name,
        phone: phone || undefined,
        email: email || undefined,
        address: address || undefined,
        notes: notes || undefined,
        shagunAmount,
        shagunType,
        shagunNote: shagunNote || undefined,
        shagunReceivedAt: shagunAmount > 0 || shagunNote ? new Date() : undefined,
        invitationSent,
        invitationSentAt: invitationSent ? new Date() : undefined,
        status: "active",
      });
    }

    if (docsToInsert.length === 0) {
      return NextResponse.json(
        { success: false, error: "No valid rows found (Family Name is required)." },
        { status: 400 }
      );
    }

    await dbConnect();
    await Client.insertMany(docsToInsert);

    return NextResponse.json(
      {
        success: true,
        importedCount: docsToInsert.length,
        skippedCount,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to import CSV";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
