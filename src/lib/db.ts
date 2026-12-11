import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as typeof globalThis & {
  prisma?: PrismaClient;
  prismaConnection?: Promise<void>;
};

export const prisma = globalForPrisma.prisma ?? new PrismaClient();
globalForPrisma.prisma = prisma;

export async function connectToDatabase() {
  if (!process.env.DATABASE_URL) {
    throw new Error("DATABASE_URL is not configured. Add it to your .env.local file.");
  }
  if (!globalForPrisma.prismaConnection) {
    globalForPrisma.prismaConnection = prisma.$connect().catch((error: unknown) => {
      globalForPrisma.prismaConnection = undefined;
      throw error;
    });
  }
  await globalForPrisma.prismaConnection;
  return prisma;
}
