ALTER TABLE "products"
ADD COLUMN "availableStock" INTEGER,
ADD CONSTRAINT "products_available_stock_nonnegative" CHECK ("availableStock" >= 0);

ALTER TABLE "orders"
ADD COLUMN "checkoutOwnerId" TEXT,
ADD COLUMN "reservedStock" JSONB,
ADD COLUMN "stockHoldUntil" TIMESTAMP(3),
ADD COLUMN "stockReleasedAt" TIMESTAMP(3),
ADD COLUMN "gatewayCreateStartedAt" TIMESTAMP(3),
ADD COLUMN "nextPaymentCheckAt" TIMESTAMP(3);

CREATE UNIQUE INDEX "orders_checkoutOwnerId_key" ON "orders"("checkoutOwnerId");
CREATE INDEX "orders_status_nextPaymentCheckAt_idx" ON "orders"("status", "nextPaymentCheckAt");

CREATE TABLE "captured_payment_events" (
  "paymentId" TEXT NOT NULL PRIMARY KEY,
  "gatewayOrderId" TEXT NOT NULL,
  "amount" INTEGER NOT NULL,
  "currency" TEXT NOT NULL,
  "state" TEXT NOT NULL DEFAULT 'PENDING',
  "nextAttemptAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX "captured_payment_events_state_nextAttemptAt_idx"
ON "captured_payment_events"("state", "nextAttemptAt");
