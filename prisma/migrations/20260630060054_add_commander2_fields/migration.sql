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
    "updatedAt" DATETIME NOT NULL
);
INSERT INTO "new_Commander" ("colors", "createdAt", "id", "imageUrl", "mtgchId", "name", "nameEn", "oracleId", "typeLine", "updatedAt") SELECT "colors", "createdAt", "id", "imageUrl", "mtgchId", "name", "nameEn", "oracleId", "typeLine", "updatedAt" FROM "Commander";
DROP TABLE "Commander";
ALTER TABLE "new_Commander" RENAME TO "Commander";
CREATE UNIQUE INDEX "Commander_name_key" ON "Commander"("name");
CREATE TABLE "new_GamePlayer" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "gameId" INTEGER NOT NULL,
    "playerId" INTEGER NOT NULL,
    "commanderId" INTEGER NOT NULL,
    "rank" INTEGER NOT NULL,
    "eloChange" INTEGER NOT NULL DEFAULT 0,
    "commanderNameSnapshot" TEXT,
    "commanderImageSnapshot" TEXT,
    "commander2Id" INTEGER,
    "commander2NameSnapshot" TEXT,
    "commander2ImageSnapshot" TEXT,
    "eloBefore" INTEGER,
    "eloAfter" INTEGER,
    "eloDelta" INTEGER,
    CONSTRAINT "GamePlayer_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "GamePlayer_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "GamePlayer_commanderId_fkey" FOREIGN KEY ("commanderId") REFERENCES "Commander" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "GamePlayer_commander2Id_fkey" FOREIGN KEY ("commander2Id") REFERENCES "Commander" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_GamePlayer" ("commanderId", "commanderImageSnapshot", "commanderNameSnapshot", "eloAfter", "eloBefore", "eloChange", "eloDelta", "gameId", "id", "playerId", "rank") SELECT "commanderId", "commanderImageSnapshot", "commanderNameSnapshot", "eloAfter", "eloBefore", "eloChange", "eloDelta", "gameId", "id", "playerId", "rank" FROM "GamePlayer";
DROP TABLE "GamePlayer";
ALTER TABLE "new_GamePlayer" RENAME TO "GamePlayer";
CREATE UNIQUE INDEX "GamePlayer_gameId_playerId_key" ON "GamePlayer"("gameId", "playerId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
