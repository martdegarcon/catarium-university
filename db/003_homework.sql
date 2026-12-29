BEGIN;
ALTER TABLE study_assignments ADD UNIQUE(id,group_id);
CREATE TABLE homework (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 group_id uuid NOT NULL REFERENCES study_groups(id),
 template text NOT NULL,
 spec jsonb NOT NULL,
 note text NOT NULL,
 due_at timestamptz NOT NULL,
 published_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(id,group_id), UNIQUE(group_id,template,due_at)
);
CREATE TABLE homework_attempts (
 homework_id uuid NOT NULL,
 assignment_id uuid NOT NULL,
 group_id uuid NOT NULL,
 attempt integer NOT NULL CHECK(attempt>0),
 revision integer NOT NULL DEFAULT 1,
 answers jsonb NOT NULL,
 method text NOT NULL,
 analysis text NOT NULL,
 state text NOT NULL CHECK(state IN ('draft','submitted','returned','graded')),
 submitted_at timestamptz,
 reviewed_at timestamptz,
 comment text,
 method_points integer CHECK(method_points BETWEEN 0 AND 2),
 analysis_points integer CHECK(analysis_points BETWEEN 0 AND 2),
 grade integer CHECK(grade BETWEEN 0 AND 10),
 PRIMARY KEY(homework_id,assignment_id,attempt),
 FOREIGN KEY(homework_id,group_id) REFERENCES homework(id,group_id),
 FOREIGN KEY(assignment_id,group_id) REFERENCES study_assignments(id,group_id),
 CHECK((state='draft')=(submitted_at IS NULL)),
 CHECK((state='graded')=(grade IS NOT NULL)),
 CHECK((state IN ('graded','returned'))=(reviewed_at IS NOT NULL))
);
GRANT SELECT,INSERT ON homework,homework_attempts TO catarium_app;
GRANT UPDATE(revision,answers,method,analysis,state,submitted_at,reviewed_at,comment,method_points,analysis_points,grade) ON homework_attempts TO catarium_app;
COMMIT;
