import { db } from "./db";
import { runPlan } from "./curriculum";
import { releaseTransaction } from "./homework-release";
import { today } from "./study";
export async function calendarPass() {
  await db().query(
    "update course_packet set status='expired',payload=null where status='checked' and expires_at<=now()",
  );
  const groups = await db()
    .query(`select g.id,g.teacher_id from course_plans p join study_groups g on p.group_id=g.id join study_terms t on t.id=g.term join users u on u.id=g.teacher_id
 where p.phase='active' and ${today} between t.starts and t.ends and u.role='teacher' and not u.blocked
 and exists(select 1 from jsonb_array_elements(p.steps) s where not (s ? 'work' or s ? 'skipped')) order by g.id`);
  for (const group of groups.rows) {
    try {
      await releaseTransaction((c) =>
        runPlan(c, group.teacher_id, null, group.id),
      );
    } catch {
      console.error("Calendar group failed", group.id);
    }
  }
}
export function startCalendar() {
  const state = globalThis as typeof globalThis & {
    courseTimer?: NodeJS.Timeout;
  };
  if (state.courseTimer) return;
  let running = false;
  async function tick() {
    if (running) return;
    running = true;
    try {
      await calendarPass();
    } catch {
      console.error("Calendar pass failed");
    } finally {
      running = false;
    }
  }
  state.courseTimer = setInterval(tick, 60000);
  state.courseTimer.unref();
  void tick();
}
