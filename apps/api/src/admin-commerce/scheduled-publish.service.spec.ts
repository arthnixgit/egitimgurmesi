import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { AuditActorType, ContentStatus } from "@ega/db";
import { ScheduledPublishService } from "./scheduled-publish.service";

type ProductRow = {
  id: string;
  name: string;
  category: { isActive: boolean; parentCategory: { isActive: boolean } | null } | null;
};

type Recorded = {
  updates: Array<{ id: string; data: Record<string, unknown> }>;
  audits: Array<Record<string, unknown>>;
};

/**
 * The scheduler writes to the live catalogue on a timer, with nobody watching.
 * These cover what it must and must not do when it fires.
 */
describe("scheduled package publishing", () => {
  it("publishes a due draft and clears its schedule", async () => {
    const { service, recorded } = createService([
      { id: "p1", name: "YKS Aylık", category: { isActive: true, parentCategory: { isActive: true } } }
    ]);

    assert.equal(await service.publishDuePackages(), 1);
    assert.deepEqual(recorded.updates, [
      { id: "p1", data: { publishStatus: ContentStatus.PUBLISHED, publishAt: null } }
    ]);
    assert.equal(recorded.audits[0].action, "commerce.product.scheduled-publish");
    assert.equal(recorded.audits[0].actorType, AuditActorType.SYSTEM);
  });

  it("does not publish into a category that has been switched off", async () => {
    // The one thing that can change between accepting a schedule and firing it.
    const { service, recorded } = createService([
      { id: "p2", name: "LGS Tam", category: { isActive: false, parentCategory: { isActive: true } } }
    ]);

    assert.equal(await service.publishDuePackages(), 0);
    assert.deepEqual(recorded.updates, [{ id: "p2", data: { publishAt: null } }]);
    assert.equal(recorded.audits[0].action, "commerce.product.scheduled-publish-cancelled");
  });

  it("cancels rather than retrying a package whose parent category is off", async () => {
    const { service, recorded } = createService([
      { id: "p3", name: "KPSS", category: { isActive: true, parentCategory: { isActive: false } } }
    ]);

    assert.equal(await service.publishDuePackages(), 0);
    assert.match(String(recorded.audits[0].summary), /pasif/);
  });

  it("does nothing when nothing is due", async () => {
    const { service, recorded } = createService([]);

    assert.equal(await service.publishDuePackages(), 0);
    assert.deepEqual(recorded.updates, []);
  });

  it("asks only for drafts whose moment has passed", async () => {
    const seen: Array<Record<string, unknown>> = [];
    const { service } = createService([], seen);
    const now = new Date("2027-03-01T10:00:00.000Z");

    await service.publishDuePackages(now);

    assert.deepEqual(seen[0], {
      publishStatus: ContentStatus.DRAFT,
      publishAt: { not: null, lte: now }
    });
  });

  it("survives a database failure instead of taking the API down with it", async () => {
    const service = new ScheduledPublishService({
      product: {
        findMany: async () => {
          throw new Error("connection lost");
        }
      }
    } as never);

    assert.equal(await service.publishDuePackages(), 0);
  });
});

function createService(due: ProductRow[], seenWhere: Array<Record<string, unknown>> = []) {
  const recorded: Recorded = { updates: [], audits: [] };

  const tx = {
    product: {
      update: async ({ where, data }: { where: { id: string }; data: Record<string, unknown> }) => {
        recorded.updates.push({ id: where.id, data });
        return {};
      }
    },
    auditLog: {
      create: async ({ data }: { data: Record<string, unknown> }) => {
        recorded.audits.push(data);
        return {};
      }
    }
  };

  const prisma = {
    product: {
      findMany: async ({ where }: { where: Record<string, unknown> }) => {
        seenWhere.push(where);
        return due;
      }
    },
    $transaction: async (run: (client: typeof tx) => Promise<unknown>) => run(tx)
  };

  return { service: new ScheduledPublishService(prisma as never), recorded };
}
