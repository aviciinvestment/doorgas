import { PrismaClient } from "@prisma/client";

import { withRetries } from "@/lib/prisma-retry";

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function wrapModelDelegate(delegate: object): object {
  return new Proxy(delegate, {
    get(target, property, receiver) {
      const value = Reflect.get(target, property, receiver);
      if (typeof value !== "function") return value;

      return (...args: unknown[]) =>
        withRetries(() =>
          Promise.resolve((value as (...args: unknown[]) => unknown).apply(target, args)),
        );
    },
  });
}

const basePrisma = new PrismaClient({
  log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
});

export const prisma = new Proxy(basePrisma, {
  get(target, property, receiver) {
    const value = Reflect.get(target, property, receiver);
    if (typeof property === "string" && !property.startsWith("$") && typeof value === "object" && value !== null) {
      return wrapModelDelegate(value);
    }
    return value;
  },
}) as PrismaClient;

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
