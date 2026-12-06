-- AlterTable
ALTER TABLE "Product" ADD COLUMN     "stock" JSONB NOT NULL DEFAULT '[]',
ADD COLUMN     "trackStock" BOOLEAN NOT NULL DEFAULT false;
