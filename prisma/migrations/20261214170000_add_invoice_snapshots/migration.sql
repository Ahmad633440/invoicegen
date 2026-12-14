ALTER TABLE "Invoice"
ADD COLUMN "data" JSONB,
ALTER COLUMN "advance" SET DATA TYPE DECIMAL(65,30)
USING "advance"::DECIMAL(65,30);

ALTER TABLE "InvoiceItem"
ALTER COLUMN "quantity" SET DATA TYPE DECIMAL(65,30)
USING "quantity"::DECIMAL(65,30);

CREATE INDEX "Invoice_userId_createdAt_idx"
ON "Invoice"("userId", "createdAt");
