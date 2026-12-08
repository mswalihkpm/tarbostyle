import { NextRequest, NextResponse } from "next/server";
import { getWhatsAppBusinessNumber } from "@/lib/supabase-server";
import { buildWhatsAppUrl } from "@/lib/format";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const message = typeof body?.message === "string" ? body.message : "";
    const whatsappNumber = await getWhatsAppBusinessNumber();

    if (!whatsappNumber) {
      return NextResponse.json(
        { error: "WhatsApp business number is not configured in Admin Settings." },
        { status: 400 }
      );
    }

    const url = buildWhatsAppUrl(whatsappNumber, message);
    return NextResponse.json({ url });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
