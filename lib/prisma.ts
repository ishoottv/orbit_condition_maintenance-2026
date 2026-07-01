import { PrismaClient } from "@prisma/client";
import { demoPrisma } from "@/lib/demo-prisma";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = (process.env.DATABASE_URL
  ? globalForPrisma.prisma ??
    new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"]
    })
  : demoPrisma) as PrismaClient;

if (process.env.NODE_ENV !== "production" && process.env.DATABASE_URL) globalForPrisma.prisma = prisma;
