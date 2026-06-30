/*
  Warnings:

  - Added the required column `updatedAt` to the `Commander` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "GamePlayer" ADD COLUMN "commanderImageSnapshot" TEXT;
ALTER TABLE "GamePlayer" ADD COLUMN "commanderNameSnapshot" TEXT;
ALTER TABLE "GamePlayer" ADD COLUMN "eloAfter" INTEGER;
ALTER TABLE "GamePlayer" ADD COLUMN "eloBefore" INTEGER;
ALTER TABLE "GamePlayer" ADD COLUMN "eloDelta" INTEGER;

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Commander" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "nameEn" TEXT,
    "mtgchId" TEXT,
    "oracleId" TEXT,
    "imageUrl" TEXT,
    "colors" TEXT,
    "typeLine" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_Commander" ("createdAt", "id", "imageUrl", "name", "updatedAt") SELECT "createdAt", "id", "imageUrl", "name", "createdAt" FROM "Commander";
DROP TABLE "Commander";
ALTER TABLE "new_Commander" RENAME TO "Commander";
CREATE UNIQUE INDEX "Commander_name_key" ON "Commander"("name");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
