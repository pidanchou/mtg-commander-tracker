-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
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
    "deckId" INTEGER,
    "deckNameSnapshot" TEXT,
    "deckUrlSnapshot" TEXT,
    "eloBefore" INTEGER,
    "eloAfter" INTEGER,
    "eloDelta" INTEGER,
    CONSTRAINT "GamePlayer_deckId_fkey" FOREIGN KEY ("deckId") REFERENCES "Deck" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "GamePlayer_gameId_fkey" FOREIGN KEY ("gameId") REFERENCES "Game" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "GamePlayer_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "GamePlayer_commanderId_fkey" FOREIGN KEY ("commanderId") REFERENCES "Commander" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "GamePlayer_commander2Id_fkey" FOREIGN KEY ("commander2Id") REFERENCES "Commander" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
INSERT INTO "new_GamePlayer" ("commander2Id", "commander2ImageSnapshot", "commander2NameSnapshot", "commanderId", "commanderImageSnapshot", "commanderNameSnapshot", "eloAfter", "eloBefore", "eloChange", "eloDelta", "gameId", "id", "playerId", "rank") SELECT "commander2Id", "commander2ImageSnapshot", "commander2NameSnapshot", "commanderId", "commanderImageSnapshot", "commanderNameSnapshot", "eloAfter", "eloBefore", "eloChange", "eloDelta", "gameId", "id", "playerId", "rank" FROM "GamePlayer";
DROP TABLE "GamePlayer";
ALTER TABLE "new_GamePlayer" RENAME TO "GamePlayer";
CREATE UNIQUE INDEX "GamePlayer_gameId_playerId_key" ON "GamePlayer"("gameId", "playerId");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
