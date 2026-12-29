import { getServerSession } from "next-auth";
import sharp from "sharp";
import { z } from "zod";
import { authOptions } from "@/lib/server/auth";
import { db } from "@/lib/server/db";
import { studyContext } from "@/lib/server/study";

const fail = (status: number) => Response.json({ ok: false }, { status });
export async function GET() {
  const user = (await getServerSession(authOptions))?.user;
  if (!user) return fail(401);
  const {
    rows: [profile],
  } = await db().query(
    'select surname,given_name as "givenName",patronymic,university_group as "universityGroup",avatar from user_profiles where user_id=$1',
    [user.id],
  );
  const course =
    user.role === "student" ? (await studyContext(user.id)).active?.name : null;
  return Response.json(
    {
      ...profile,
      universityGroup: profile?.universityGroup || course || "",
      avatar: profile?.avatar
        ? "data:image/webp;base64," + profile.avatar.toString("base64")
        : null,
      course: course ?? null,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}

const field = z
  .string()
  .trim()
  .max(80)
  .regex(/^[^\p{Cc}]*$/u);
const schema = z.object({
  surname: field.min(1),
  givenName: field.min(1),
  patronymic: field,
  universityGroup: field.max(64),
});
export async function POST(req: Request) {
  const user = (await getServerSession(authOptions))?.user;
  if (!user) return fail(401);
  if (req.headers.get("X-Profile-Upload") !== "1") return fail(403);
  const size = Number(req.headers.get("content-length"));
  if (!size || size > 5 * 1024 * 1024 + 16384) return fail(413);
  const form = await req.formData().catch(() => null);
  if (!form) return fail(400);
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success) return fail(400);
  const { surname, givenName, patronymic, universityGroup } = parsed.data;
  const file = form.get("avatar");
  let image: Buffer | null = null;
  if (file instanceof File && file.size) {
    if (file.size > 5 * 1024 * 1024) return fail(413);
    try {
      const photo = sharp(Buffer.from(await file.arrayBuffer()), {
        limitInputPixels: 25000000,
      });
      const meta = await photo.metadata();
      if (
        !["jpeg", "png", "webp"].includes(meta.format) ||
        (meta.pages ?? 1) > 1
      )
        return fail(415);
      image = await photo
        .rotate()
        .resize(256, 256, { fit: "cover" })
        .webp({ quality: 86 })
        .toBuffer();
    } catch {
      return fail(415);
    }
  }
  await db().query(
    `insert into user_profiles(user_id,surname,given_name,patronymic,university_group,avatar) values($1,$2,$3,$4,$5,$6)
 on conflict(user_id) do update set surname=excluded.surname,given_name=excluded.given_name,patronymic=excluded.patronymic,university_group=excluded.university_group,
 avatar=case when $7 then null else coalesce(excluded.avatar,user_profiles.avatar) end`,
    [
      user.id,
      surname,
      givenName,
      patronymic,
      user.role === "student" ? universityGroup : "",
      image,
      form.get("remove") === "1",
    ],
  );
  return Response.json({ ok: true });
}
