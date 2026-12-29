import { createHash } from "node:crypto";
import type { PoolClient } from "pg";
import { StudyError } from "./study";

type Decision = {
  work: string;
  assignment: string;
  attempt: number;
  revision: number;
  action: "grade" | "return";
  grade?: number;
  comment: string;
};
export async function lockAttempt(
  c: PoolClient,
  work: string,
  assignment: string,
  group: string,
) {
  await c.query(
    "insert into homework_attempt_locks(homework_id,assignment_id,group_id) values ($1,$2,$3) on conflict do nothing",
    [work, assignment, group],
  );
  await c.query(
    "update homework_attempt_locks set group_id=group_id where homework_id=$1 and assignment_id=$2",
    [work, assignment],
  );
}

// Called only after checking the teacher's relationship to this group.
export async function decisionCommand(
  c: PoolClient,
  actor: string,
  requestId: string,
  data: Decision,
) {
  const { work, assignment, attempt, revision, action, comment, grade } = data;
  const commandHash = createHash("sha256")
    .update(
      JSON.stringify([
        work,
        assignment,
        attempt,
        revision,
        comment,
        grade ?? null,
      ]),
    )
    .digest("hex");
  const key = [actor, action, requestId];
  await c.query("select pg_advisory_xact_lock(hashtext($1))", [key.join("/")]);
  const {
    rows: [prior],
  } = await c.query(
    "select command_hash,attempt,revision from homework_decisions where actor=$1 and operation=$2 and request_id=$3",
    key,
  );
  if (prior && prior.command_hash !== commandHash)
    throw new StudyError(
      409,
      "Эта команда уже выполнена с другими параметрами.",
    );
  const result = { ok: true, requestId, attempt, revision: revision + 1 };
  return {
    previous: prior ? result : null,
    async record() {
      const { rowCount } = await c.query(
        `with changed as (
          update homework_attempts set revision=revision+1,state=$5,comment=$6,grade=$7,reviewed_at=homework_action_time()
          where homework_id=$1 and assignment_id=$2 and attempt=$3 and revision=$4 and state='submitted'
          returning homework_id,assignment_id,attempt,revision,reviewed_at,grade)
          insert into homework_decisions(actor,operation,request_id,command_hash,homework_id,assignment_id,attempt,previous_revision,revision,recorded_at,grade)
          select $8,$9,$10,$11,homework_id,assignment_id,attempt,$4,revision,reviewed_at,grade from changed`,
        [
          work,
          assignment,
          attempt,
          revision,
          action === "grade" ? "graded" : "returned",
          comment,
          grade ?? null,
          ...key,
          commandHash,
        ],
      );
      if (rowCount !== 1)
        throw new StudyError(409, "Работа уже изменилась. Обновите страницу.");
      return result;
    },
  };
}
