import { validName } from "@/lib/server/homework-files";
import { getServerSession } from "next-auth";
import { z } from "zod";
import { authOptions } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { roleOf } from "@/lib/server/study";

export async function GET(req: Request) {
  const user = (await getServerSession(authOptions))?.user.id;
  if (!user) return new Response(null, { status: 401 });
  const id = z.uuid().safeParse(new URL(req.url).searchParams.get("id"));
  if (!id.success) return new Response(null, { status: 404 });
  const role = await roleOf(user);
  if (role === "admin") return new Response(null, { status: 404 });
  const teacher = role === "teacher";
  const {
    rows: [file],
  } = await db().query(
    `select f.name,f.content from homework_files f
 join homework_attempts r using(homework_id,assignment_id,attempt)
 join study_assignments a on a.id=r.assignment_id
 join study_groups g on g.id=r.group_id
 where f.id=$1 and (case when $3 then g.teacher_id=$2 and r.submitted_at is not null
 else a.student_id=$2 and not exists(select from course_locks where work=r.homework_id and assignment=r.assignment_id) end)`,
    [id.data, user, teacher],
  );
  if (!file || !validName(file.name))
    return new Response(null, { status: 404 });
  return new Response(new Uint8Array(file.content), {
    headers: {
      "Content-Disposition":
        "attachment; filename*=UTF-8''" +
        encodeURIComponent(file.name).replace(
          /['()*]/g,
          (c) => "%" + c.charCodeAt(0).toString(16),
        ),
      "Content-Type": "application/octet-stream",
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": "private, no-store",
    },
  });
}
