/*
  Warnings:

  - You are about to drop the column `subjectId` on the `TestQuestion` table. All the data in the column will be lost.
  - Added the required column `testSetId` to the `TestQuestion` table without a default value. This is not possible if the table is not empty.

*/
-- CreateTable
CREATE TABLE "TestSet" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "title" TEXT NOT NULL,
    "subjectId" INTEGER NOT NULL,
    CONSTRAINT "TestSet_subjectId_fkey" FOREIGN KEY ("subjectId") REFERENCES "Subject" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_TestQuestion" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "text" TEXT NOT NULL,
    "isMultiple" BOOLEAN NOT NULL DEFAULT false,
    "explanation" TEXT,
    "testSetId" INTEGER NOT NULL,
    CONSTRAINT "TestQuestion_testSetId_fkey" FOREIGN KEY ("testSetId") REFERENCES "TestSet" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_TestQuestion" ("explanation", "id", "isMultiple", "text") SELECT "explanation", "id", "isMultiple", "text" FROM "TestQuestion";
DROP TABLE "TestQuestion";
ALTER TABLE "new_TestQuestion" RENAME TO "TestQuestion";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
