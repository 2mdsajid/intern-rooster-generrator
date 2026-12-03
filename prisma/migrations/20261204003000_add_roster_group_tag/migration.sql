ALTER TABLE "Intern" ADD COLUMN "rosterGroupTag" TEXT;

CREATE INDEX "Intern_region_rosterGroupTag_idx" ON "Intern"("region", "rosterGroupTag");
