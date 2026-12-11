-- Additive nullable ordering metadata for saved roster arrangements.
-- Existing interns retain NULL and continue to use the current fallback order.
ALTER TABLE "Intern" ADD COLUMN IF NOT EXISTS "rosterOrder" INTEGER;
