-- AlterTable: Product (bilingual DE SEO fields)
ALTER TABLE "Product"
  ADD COLUMN IF NOT EXISTS "metaTitleDe" TEXT,
  ADD COLUMN IF NOT EXISTS "metaDescriptionDe" TEXT;
