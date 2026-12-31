import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from "@nestjs/common";
import { AuditActorType, ContentStatus } from "@ega/db";
import { PrismaService } from "../database/prisma.service";

/**
 * A minute is the finest granularity the wizard offers, and it keeps a server
 * that was asleep from needing to catch up with anything clever: a due package
 * publishes on the first tick after it comes back.
 */
export const SCHEDULED_PUBLISH_INTERVAL_MS = 60 * 1000;

/**
 * Publishes packages whose scheduled moment has arrived.
 *
 * Built on a plain interval rather than @nestjs/schedule: the API has no
 * scheduler today, and one dependency-free timer is easier to reason about and
 * to test than a new package and its decorators. The API runs as a single PM2
 * process, so there is no second instance racing for the same rows.
 *
 * The job is deliberately dull. Publish-readiness is enforced when the
 * schedule is accepted, so the only question left here is whether the package
 * is still a draft that is due.
 */
@Injectable()
export class ScheduledPublishService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(ScheduledPublishService.name);
  private timer: NodeJS.Timeout | null = null;
  private running = false;

  constructor(private readonly prisma: PrismaService) {}

  onModuleInit() {
    this.timer = setInterval(() => {
      void this.publishDuePackages();
    }, SCHEDULED_PUBLISH_INTERVAL_MS);

    // Never hold the process open for the sake of this timer.
    this.timer.unref?.();
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /**
   * Returns how many packages were published, so a caller - or a test - can
   * assert on the outcome rather than on log output.
   */
  async publishDuePackages(now: Date = new Date()): Promise<number> {
    // Overlap protection: a slow tick must not be joined by the next one.
    if (this.running) {
      return 0;
    }

    this.running = true;

    try {
      const due = await this.prisma.product.findMany({
        where: {
          publishStatus: ContentStatus.DRAFT,
          publishAt: { not: null, lte: now }
        },
        select: {
          id: true,
          name: true,
          category: {
            select: {
              isActive: true,
              parentCategory: { select: { isActive: true } }
            }
          }
        }
      });

      let published = 0;

      for (const product of due) {
        /*
         * The one thing that can have changed since the schedule was accepted:
         * the category it sits under was switched off. Publishing into an
         * inactive branch of the catalogue would hide the package anyway.
         */
        const categoryUsable =
          product.category?.isActive === true && product.category.parentCategory?.isActive === true;

        if (!categoryUsable) {
          await this.cancelSchedule(
            product.id,
            `"${product.name}" zamanlanmış yayına alınamadı: kategorisi pasif durumda.`
          );
          continue;
        }

        await this.prisma.$transaction(async (tx) => {
          await tx.product.update({
            where: { id: product.id },
            data: {
              publishStatus: ContentStatus.PUBLISHED,
              publishAt: null
            }
          });

          await tx.auditLog.create({
            data: {
              actorType: AuditActorType.SYSTEM,
              action: "commerce.product.scheduled-publish",
              entityType: "Product",
              entityId: product.id,
              summary: `"${product.name}" zamanlanmış yayına alındı.`
            }
          });
        });

        published += 1;
        this.logger.log(`Scheduled publish completed for product ${product.id}.`);
      }

      return published;
    } catch (error) {
      // A failed tick must never take the API down; the next one retries.
      this.logger.error(
        "Scheduled publish sweep failed.",
        error instanceof Error ? error.stack : undefined
      );
      return 0;
    } finally {
      this.running = false;
    }
  }

  /**
   * Clears a schedule that can no longer be honoured and records why, rather
   * than retrying it every minute for ever.
   */
  private async cancelSchedule(productId: string, summary: string) {
    await this.prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id: productId },
        data: { publishAt: null }
      });

      await tx.auditLog.create({
        data: {
          actorType: AuditActorType.SYSTEM,
          action: "commerce.product.scheduled-publish-cancelled",
          entityType: "Product",
          entityId: productId,
          summary
        }
      });
    });

    this.logger.warn(summary);
  }
}
