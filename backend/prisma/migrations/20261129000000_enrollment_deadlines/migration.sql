-- Per-enrolment study window with reminder deduplication.
ALTER TABLE "Enrollment"
  ADD COLUMN "startAt" TIMESTAMP(3),
  ADD COLUMN "dueAt" TIMESTAMP(3),
  ADD COLUMN "reminderStage" INTEGER NOT NULL DEFAULT 0;

CREATE INDEX "Enrollment_dueAt_idx" ON "Enrollment"("dueAt");
