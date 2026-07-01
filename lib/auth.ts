import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Role } from "@/lib/constants";

export async function getCurrentUser() {
  const cookieStore = await cookies();
  const demoRole = cookieStore.get("jetglow_demo_role")?.value;
  if (demoRole) {
    const email =
      demoRole === "CLIENT_VIEWER"
        ? "client@demo-flight.example"
        : demoRole === "TECHNICIAN"
          ? "tech@jetglow.example"
          : demoRole === "PENDING_APPROVAL"
            ? "pending@jetglow.example"
            : "admin@jetglow.example";
    return prisma.user.findUnique({
      where: { email },
      include: { client: true }
    });
  }

  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY) return null;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user?.email) return null;

  const dbUser = await prisma.user.findUnique({
    where: { email: user.email },
    include: { client: true }
  });

  if (dbUser) return dbUser;

  const name =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : typeof user.user_metadata?.name === "string"
        ? user.user_metadata.name
        : user.email.split("@")[0];

  return prisma.user.create({
    data: {
      supabaseUserId: user.id,
      name,
      email: user.email,
      role: "PENDING_APPROVAL"
    },
    include: { client: true }
  });
}

export async function requireUser(allowedRoles?: Role[]) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (user.role === "PENDING_APPROVAL") redirect("/pending-approval");

  if (allowedRoles && !allowedRoles.includes(user.role as Role)) {
    redirect(user.role === "CLIENT_VIEWER" ? "/client-portal" : "/dashboard");
  }

  return user;
}

export function canManageData(role: Role) {
  return role === "ADMIN" || role === "TECHNICIAN";
}
