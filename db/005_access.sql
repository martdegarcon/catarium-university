BEGIN;
ALTER TABLE users ADD COLUMN blocked boolean NOT NULL DEFAULT false, ADD COLUMN session_version integer NOT NULL DEFAULT 1;
CREATE UNIQUE INDEX users_email_ci ON users(lower(email)) WHERE email IS NOT NULL;
CREATE TABLE auth_limits (bucket text PRIMARY KEY, hits integer NOT NULL, expires_at timestamptz NOT NULL);
CREATE INDEX auth_limits_expiry ON auth_limits(expires_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON auth_limits TO catarium_app;
CREATE TABLE access_log (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, actor text NOT NULL DEFAULT session_user, subject uuid NOT NULL, action text NOT NULL, happened_at timestamptz NOT NULL DEFAULT now());
CREATE FUNCTION expire_sessions() RETURNS trigger LANGUAGE plpgsql SET search_path=pg_catalog,public AS $$
BEGIN
 NEW.session_version := OLD.session_version+1;
 RETURN NEW;
END $$;
CREATE TRIGGER invalidate_sessions BEFORE UPDATE OF password_hash,blocked,role,email ON users FOR EACH ROW EXECUTE FUNCTION expire_sessions();
-- No membership in this role for the web process. Grant to named university operators.
DO $$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='catarium_operator') THEN CREATE ROLE catarium_operator NOLOGIN; END IF; END $$;
GRANT USAGE ON SCHEMA public TO catarium_operator;
GRANT SELECT(id,login,email,role,blocked),INSERT(login,email,role,password_hash),UPDATE(blocked) ON users TO catarium_operator;
GRANT SELECT,DELETE,INSERT ON password_reset_tokens TO catarium_operator;
GRANT INSERT(subject,action), SELECT ON access_log TO catarium_operator;
GRANT SELECT(expires_at),DELETE ON auth_limits TO catarium_operator;
COMMIT;
