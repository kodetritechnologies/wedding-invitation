import { NextRequest, NextResponse } from "next/server";

const ALLOWED_HOSTS = new Set([
  "maps.app.goo.gl",
  "goo.gl",
  "maps.google.com",
  "www.google.com",
  "google.com",
]);

function extractLatLng(raw: string): { lat: number; lng: number } | null {
  const decoded = raw.replace(/%2C/gi, ",");
  const m =
    decoded.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/) ||
    decoded.match(/[?&](?:q|ll|center)=(-?\d+\.\d+),(-?\d+\.\d+)/) ||
    decoded.match(/\/maps\/(?:search|place)\/(-?\d+\.\d+),(-?\d+\.\d+)/) ||
    decoded.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/) ||
    decoded.match(/\[null,null,(-?\d+\.\d+),(-?\d+\.\d+)\]/);
  if (!m) return null;
  const lat = Number.parseFloat(m[1]);
  const lng = Number.parseFloat(m[2]);
  if (Number.isFinite(lat) && Number.isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180) {
    return { lat, lng };
  }
  return null;
}

export async function GET(req: NextRequest) {
  const rawUrl = req.nextUrl.searchParams.get("url")?.trim();
  if (!rawUrl) {
    return NextResponse.json({ success: false, error: "Missing url" }, { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return NextResponse.json({ success: false, error: "Invalid url" }, { status: 400 });
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return NextResponse.json({ success: false, error: "Unsupported protocol" }, { status: 400 });
  }

  if (!ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
    return NextResponse.json({ success: false, error: "Unsupported map host" }, { status: 400 });
  }

  const direct = extractLatLng(rawUrl);
  if (direct) {
    return NextResponse.json({ success: true, ...direct, resolvedUrl: rawUrl });
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 5000);
    const res = await fetch(parsed.toString(), {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0",
      },
    }).finally(() => clearTimeout(timer));

    const finalUrl = res.url || rawUrl;
    const coords = extractLatLng(finalUrl);
    if (coords) {
      return NextResponse.json({ success: true, ...coords, resolvedUrl: finalUrl });
    }

    // Some Google Maps responses embed coordinates in the HTML meta/og:image if not in URL
    const html = await res.text().catch(() => "");
    const htmlCoords = extractLatLng(html);
    if (htmlCoords) {
      return NextResponse.json({ success: true, ...htmlCoords, resolvedUrl: finalUrl });
    }

    return NextResponse.json({ success: false, resolvedUrl: finalUrl });
  } catch {
    return NextResponse.json({ success: false, error: "Failed to resolve map link" }, { status: 200 });
  }
}
