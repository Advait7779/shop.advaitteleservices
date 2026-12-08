BEGIN;

ALTER TABLE "storefront_view_counters"
ADD COLUMN "displayOffset" INTEGER NOT NULL DEFAULT 0;

UPDATE "storefront_view_counters"
SET "displayOffset" = 101744 - "recorded"
WHERE "id" = 'storefront';

COMMIT;
