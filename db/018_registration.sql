CREATE TABLE IF NOT EXISTS registration_codes (
  challenge text PRIMARY KEY,
  proof text NOT NULL,
  expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS registration_codes_expiry ON registration_codes(expires_at);
GRANT SELECT,INSERT,UPDATE,DELETE ON registration_codes TO catarium_app;

CREATE TABLE IF NOT EXISTS user_profiles (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  surname text NOT NULL CHECK(length(surname) BETWEEN 1 AND 80),
  given_name text NOT NULL CHECK(length(given_name) BETWEEN 1 AND 80),
  patronymic text NOT NULL DEFAULT '' CHECK(length(patronymic)<=80),
  university_group text NOT NULL DEFAULT '' CHECK(length(university_group)<=64),
  avatar bytea CHECK(octet_length(avatar)<=524288)
);
GRANT SELECT,INSERT,UPDATE ON user_profiles TO catarium_app;
