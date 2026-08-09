import { NextRequest, NextResponse } from "next/server";
import { createOrder } from "@/lib/db";
import { normalizeVietnamPhone, validateAddress } from "@/lib/validator";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const address = {
      fullName: String(body.fullName || ""),
      phone: String(body.phone || ""),
      provinceCode: String(body.provinceCode || ""),
      provinceName: String(body.provinceName || ""),
      wardCode: String(body.wardCode || ""),
      wardName: String(body.wardName || ""),
      street: String(body.street || ""),
      note: String(body.note || ""),
      lat: typeof body.lat === "number" ? body.lat : null,
      lng: typeof body.lng === "number" ? body.lng : null,
    };

    const errors = validateAddress(address);
    if (errors.length) {
      return NextResponse.json(
        { success: false, message: errors[0].message, errors },
        { status: 400 }
      );
    }

    const order = await createOrder({
      ...address,
      phone: normalizeVietnamPhone(address.phone),
    });

    return NextResponse.json({ success: true, data: order });
  } catch (err) {
    return NextResponse.json(
      {
        success: false,
        message: err instanceof Error ? err.message : "Create order failed",
      },
      { status: 500 }
    );
  }
}
