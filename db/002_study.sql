BEGIN;
-- Public registration cannot set a privileged role.
ALTER TABLE users ADD COLUMN role text NOT NULL DEFAULT 'student' CHECK(role IN ('teacher','student'));
REVOKE INSERT ON users FROM catarium_app;
GRANT INSERT(login,email,password_hash,language) ON users TO catarium_app;

CREATE TABLE study_terms (
  id text PRIMARY KEY CHECK(id ~ '^[0-9]{4}-[12]$'),
  starts date NOT NULL, ends date NOT NULL CHECK(ends >= starts),
  snapshot jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE study_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  teacher_id uuid NOT NULL REFERENCES users(id),
  term text NOT NULL REFERENCES study_terms(id),
  name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 63),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(teacher_id,term,name), UNIQUE(id,term)
);
CREATE TABLE study_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES study_groups(id),
  seat integer NOT NULL CHECK(seat>0),
  code text NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text,'-',''),
  UNIQUE(group_id,seat), UNIQUE(id,group_id)
);
CREATE TABLE study_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES users(id),
  term text NOT NULL,
  group_id uuid NOT NULL,
  invite_id uuid NOT NULL UNIQUE,
  variant_no integer NOT NULL CHECK(variant_no>0),
  signature text NOT NULL,
  changes jsonb NOT NULL CHECK(jsonb_typeof(changes)='array'),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY(group_id,term) REFERENCES study_groups(id,term),
  FOREIGN KEY(invite_id,group_id) REFERENCES study_invites(id,group_id),
  UNIQUE(student_id,term), UNIQUE(term,signature), UNIQUE(term,variant_no)
);
GRANT SELECT, INSERT ON study_terms,study_groups,study_invites,study_assignments TO catarium_app;
GRANT UPDATE(code) ON study_invites TO catarium_app;
COMMIT;
