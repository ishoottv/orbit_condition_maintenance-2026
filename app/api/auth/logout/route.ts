import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  cookieStore.delete("jetglow_demo_role");
  return NextResponse.redirect(new URL("/login", request.url), 303);
}
