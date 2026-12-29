BEGIN;
CREATE TABLE homework_templates (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 teacher_id uuid NOT NULL REFERENCES users(id),
 definition jsonb NOT NULL,
 spec jsonb NOT NULL,
 dataset jsonb,
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX homework_templates_owner ON homework_templates(teacher_id,created_at);
GRANT SELECT, INSERT ON homework_templates TO catarium_app;
COMMIT;
