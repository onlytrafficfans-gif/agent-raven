import type { PrismaClient } from "@prisma/client";

export const databaseLatencyWarningMs = 250;

export async function verifyDatabaseReadiness(database: Pick<PrismaClient, "$queryRaw">): Promise<void> {
  // Verify core tables and read access in one round trip without reading records.
  await database.$queryRaw`
    SELECT "id" FROM "User"
    UNION ALL SELECT "id" FROM "Session"
    UNION ALL SELECT "id" FROM "Membership"
    UNION ALL SELECT "id" FROM "ProspectCompany"
    LIMIT 0
  `;
}

export type DatabaseHealth = {
  status: "operational" | "degraded" | "unavailable";
  latencyMs: number;
  warningThresholdMs: number;
};

export function classifyDatabaseHealth(input: {
  available: boolean;
  latencyMs: number;
  warningThresholdMs?: number;
}): DatabaseHealth {
  const warningThresholdMs = input.warningThresholdMs ?? databaseLatencyWarningMs;
  const latencyMs = Math.max(0, Math.round(input.latencyMs));
  return {
    status: !input.available ? "unavailable" : latencyMs >= warningThresholdMs ? "degraded" : "operational",
    latencyMs,
    warningThresholdMs,
  };
}
