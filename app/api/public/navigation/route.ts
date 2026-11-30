import { NextResponse } from "next/server";
import { dbConnect } from "@/lib/dbConnect";
import NavItem from "@/models/NavItem";

export async function GET() {
  try {
    await dbConnect();

    const rawNavItems = await NavItem.find({
      status: "active",
      href: { $nin: ["/pricing", "/pricing/"] },
    })
      .sort({ order: 1, createdAt: 1 })
      .lean();

    const navItems = rawNavItems.map((item: any) =>
      Array.isArray(item.dropdownItems)
        ? {
            ...item,
            dropdownItems: item.dropdownItems.filter(
              (sub: { href?: string }) => sub.href !== "/pricing" && sub.href !== "/pricing/"
            ),
          }
        : item
    );

    return NextResponse.json({
      success: true,
      navItems,
    });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Failed to load navigation items";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
