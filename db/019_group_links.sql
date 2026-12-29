-- Keep legacy invite references for existing assignments only.
ALTER TABLE study_groups ADD COLUMN IF NOT EXISTS invite_code text NOT NULL
  DEFAULT replace(gen_random_uuid()::text,'-','') UNIQUE;
ALTER TABLE study_assignments ALTER COLUMN invite_id DROP NOT NULL;
