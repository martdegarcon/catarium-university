CREATE TABLE IF NOT EXISTS homework_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  homework_id uuid NOT NULL,
  assignment_id uuid NOT NULL,
  attempt integer NOT NULL,
  name text NOT NULL CHECK (length(name) BETWEEN 1 AND 220),
  content bytea NOT NULL CHECK (octet_length(content) BETWEEN 1 AND 20971520),
  FOREIGN KEY (homework_id, assignment_id, attempt)
    REFERENCES homework_attempts(homework_id, assignment_id, attempt) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS homework_files_attempt ON homework_files(homework_id,assignment_id,attempt);
GRANT SELECT, INSERT, DELETE ON homework_files TO catarium_app;
