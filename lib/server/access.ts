import { decode } from "next-auth/jwt";
import { createHash } from "node:crypto";
import { db } from "./db";

export async function validSession(params: Parameters<typeof decode>[0]) {
  const token = await decode(params);
  if (!token?.id) return null;
  const result = await db().query(
    "select 1 from users where id=$1 and not blocked and session_version=$2 and role=$3",
    [token.id, token.version ?? 1, token.role],
  );
  return result.rowCount ? token : null;
}
// Shared across application processes. Do not retain login names in counters.
export async function allowed(
  action: string,
  identifier: string,
  limit: number,
) {
  const key = bucket(action, identifier);
  const { rows } = await db().query(
    `insert into auth_limits values($1,1,now()+interval '10 minutes')
 on conflict(bucket) do update set hits=case when auth_limits.expires_at<=now() then 1 else auth_limits.hits+1 end,
 expires_at=case when auth_limits.expires_at<=now() then excluded.expires_at else auth_limits.expires_at end returning hits`,
    [key],
  );
  return rows[0].hits <= limit;
}

function bucket(action: string, identifier: string) {
  return (
    action +
    ":" +
    createHash("sha256").update(identifier.trim().toLowerCase()).digest("hex")
  );
}
export async function clearFailures(login: string) {
  await db().query("DELETE FROM auth_limits WHERE bucket=$1", [
    bucket("login", login),
  ]);
}
