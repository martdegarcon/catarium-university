-- Scenario intervals are local to one teaching group. The end is exclusive.
CREATE TABLE IF NOT EXISTS campus.scenarios (
  group_id uuid NOT NULL REFERENCES study_groups ON DELETE CASCADE,
  scenario text NOT NULL CHECK (scenario = 'economic_crisis'),
  starts integer NOT NULL CHECK (starts BETWEEN 1 AND 180),
  ends integer CHECK (ends BETWEEN starts AND 181),
  PRIMARY KEY (group_id, scenario, starts)
);
ALTER TABLE campus.scenarios ALTER COLUMN ends SET NOT NULL;
DO $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM pg_constraint WHERE conrelid='campus.scenarios'::regclass AND conname='scenario_duration') THEN
  ALTER TABLE campus.scenarios ADD CONSTRAINT scenario_duration CHECK (ends = starts + 7);
 END IF;
END $$;
REVOKE UPDATE(ends) ON campus.scenarios FROM catarium_app;
GRANT SELECT, INSERT ON campus.scenarios TO catarium_app;
