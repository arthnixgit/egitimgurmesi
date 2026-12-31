-- Additive only: the column is nullable and the index is new, so existing rows
-- keep rendering exactly as before and no data is rewritten.

-- When set, a scheduled job publishes the package at this moment and clears
-- the field. NULL means "no scheduled publish", which is every existing row.
ALTER TABLE "products" ADD COLUMN "publishAt" TIMESTAMP(3);

-- The publishing job asks one question every minute: which drafts are due?
CREATE INDEX "products_publishStatus_publishAt_idx" ON "products"("publishStatus", "publishAt");
