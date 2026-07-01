-- CreateTable
CREATE TABLE "Deck" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "playerId" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "moxfieldUrl" TEXT,
    "commanderId" INTEGER,
    "commander2Id" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "Deck_playerId_fkey" FOREIGN KEY ("playerId") REFERENCES "Player" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Deck_commanderId_fkey" FOREIGN KEY ("commanderId") REFERENCES "Commander" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Deck_commander2Id_fkey" FOREIGN KEY ("commander2Id") REFERENCES "Commander" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);
