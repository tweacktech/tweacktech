-- Saved browser-IDE projects for registered learners.
CREATE TABLE "IdeProject" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "template" TEXT NOT NULL DEFAULT 'starter',
    "nodes" JSONB NOT NULL,
    "fileCount" INTEGER NOT NULL DEFAULT 0,
    "byteSize" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "IdeProject_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "IdeProject_userId_updatedAt_idx" ON "IdeProject"("userId", "updatedAt");

ALTER TABLE "IdeProject"
    ADD CONSTRAINT "IdeProject_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id")
    ON DELETE CASCADE ON UPDATE CASCADE;
