import { randomUUID } from "node:crypto";
import nextEnv from "@next/env";
import { PrismaClient } from "@prisma/client";
import { describe, expect, it } from "vitest";
import { db } from "@/lib/db";
import { verifyDatabaseReadiness } from "@/lib/health";

nextEnv.loadEnvConfig(process.cwd());

describe("PostgreSQL readiness", () => {
  it("passes against the migrated database", async () => {
    await expect(verifyDatabaseReadiness(db)).resolves.toBeUndefined();
  });

  it("rejects a reachable database with an unmigrated schema", async () => {
    const databaseUrl = new URL(process.env.DATABASE_URL!);
    databaseUrl.searchParams.set("schema", `readiness_${randomUUID().replaceAll("-", "")}`);
    const database = new PrismaClient({ datasourceUrl: databaseUrl.href });

    try {
      await expect(database.$queryRaw`SELECT 1`).resolves.toHaveLength(1);
      await expect(verifyDatabaseReadiness(database)).rejects.toMatchObject({
        code: "P2010",
        meta: { code: "42P01" },
      });
    } finally {
      await database.$disconnect();
    }
  });
});
