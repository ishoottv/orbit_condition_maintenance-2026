import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import type { Role } from "@/lib/constants";

export async function POST(request: Request) {
  const formData = await request.formData();
  const role = String(formData.get("role") || "ADMIN") as Role;
  const cookieStore = await cookies();

  cookieStore.set("jetglow_demo_role", role, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 8
  });

  const destination =
    role === "CLIENT_VIEWER" ? "/client-portal" : role === "PENDING_APPROVAL" ? "/pending-approval" : "/dashboard";

  return NextResponse.redirect(new URL(destination, request.url), 303);
}
