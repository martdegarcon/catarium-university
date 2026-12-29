"use client";
import { useState } from "react";
import { useSession } from "next-auth/react";
import { useDictionary } from "@/hooks/use-dictionary";
import { useProfile } from "@/hooks/use-profile";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { User } from "lucide-react";
export function ProfileForm() {
  const { locale } = useDictionary(),
    { data: session } = useSession();
  const { data, isError, refetch } = useProfile();
  const [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [saved, setSaved] = useState(false);
  const [photo, preview] = useState(""),
    [remove, clear] = useState(false);
  const t = (ru: string, en: string, zh: string) =>
    locale === "zh" ? zh : locale === "en" ? en : ru;
  if (isError)
    return (
      <p role="alert">
        {t(
          "Не удалось открыть профиль",
          "Unable to load profile",
          "无法加载个人资料",
        )}
      </p>
    );
  if (!data) return null;
  const student = session?.user.role === "student";
  const badImage = t(
    "Выберите фото JPG, PNG или WebP до 5 МБ и 25 Мп.",
    "Choose a JPG, PNG or WebP up to 5 MB and 25 MP.",
    "请选择不超过5 MB、2500万像素的 JPG、PNG 或 WebP 图片。",
  );
  return (
    <form
      className="space-y-4 border-y py-5"
      onChangeCapture={() => {
        setSaved(false);
        setError("");
      }}
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const values = new FormData(form);
        if (remove) values.set("remove", "1");
        if (!student) values.set("universityGroup", "");
        setBusy(true);
        setError("");
        setSaved(false);
        try {
          const r = await fetch("/api/profile", {
            method: "POST",
            headers: { "X-Profile-Upload": "1" },
            body: values,
          });
          if (!r.ok) {
            setError(
              [413, 415].includes(r.status)
                ? badImage
                : t(
                    "Проверьте данные профиля",
                    "Check profile fields",
                    "请检查个人资料",
                  ),
            );
            return;
          }
          await refetch({ throwOnError: true });
          (form.elements.namedItem("avatar") as HTMLInputElement).value = "";
          preview("");
          clear(false);
          setSaved(true);
          if (new URLSearchParams(location.search).get("profile") === "1")
            location.assign("/" + locale + (student ? "/homework" : "/study"));
        } catch {
          setError(
            t(
              "Не удалось сохранить профиль",
              "Could not save profile",
              "保存失败",
            ),
          );
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy} className="space-y-4">
        <div className="flex gap-5 items-center">
          <Avatar className="size-20">
            <AvatarImage
              src={remove ? undefined : photo || data.avatar || undefined}
              alt={t("Фото профиля", "Profile photo", "头像")}
            />
            <AvatarFallback>
              <User />
            </AvatarFallback>
          </Avatar>
          <div className="space-y-1">
            <label className="cursor-pointer font-medium underline underline-offset-4">
              {t("Загрузить фото", "Upload photo", "上传头像")}
              <input
                className="sr-only"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                name="avatar"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (
                    file.size > 5 * 1024 * 1024 ||
                    !["image/jpeg", "image/png", "image/webp"].includes(
                      file.type,
                    )
                  ) {
                    e.target.value = "";
                    preview("");
                    setError(badImage);
                    return;
                  }
                  const reader = new FileReader();
                  reader.onload = () => preview(String(reader.result));
                  reader.readAsDataURL(file);
                  clear(false);
                }}
              />
            </label>
            {(data.avatar || photo) && !remove && (
              <button
                type="button"
                className="ml-4 text-sm text-muted-foreground"
                onClick={(e) => {
                  (
                    e.currentTarget.form!.elements.namedItem(
                      "avatar",
                    ) as HTMLInputElement
                  ).value = "";
                  preview("");
                  clear(true);
                  setSaved(false);
                }}
              >
                {t("Удалить", "Remove", "移除")}
              </button>
            )}
            <p className="text-xs text-muted-foreground">
              JPG, PNG, WebP · {t("до 5 МБ", "up to 5 MB", "最大 5 MB")}
            </p>
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <label>
            {t("Фамилия", "Last name", "姓")}
            <Input
              required
              name="surname"
              maxLength={80}
              autoComplete="family-name"
              defaultValue={data.surname}
            />
          </label>
          <label>
            {t("Имя", "First name", "名")}
            <Input
              required
              name="givenName"
              maxLength={80}
              autoComplete="given-name"
              defaultValue={data.givenName}
            />
          </label>
          <label>
            {t(
              "Отчество (если есть)",
              "Middle name (optional)",
              "中间名（选填）",
            )}
            <Input
              name="patronymic"
              maxLength={80}
              autoComplete="additional-name"
              defaultValue={data.patronymic}
            />
          </label>
          {student && (
            <label>
              {t("Номер группы в вузе", "University group number", "大学班号")}
              <Input
                name="universityGroup"
                maxLength={64}
                defaultValue={data.universityGroup ?? data.course ?? ""}
              />
            </label>
          )}
        </div>
        {student && data.course && (
          <p className="text-sm text-muted-foreground">
            {t(
              "Группа курса по приглашению",
              "Invited course group",
              "受邀课程班级",
            )}{" "}
            · {data.course}
          </p>
        )}
        <div className="flex items-center gap-4">
          <Button type="submit">
            {t("Сохранить профиль", "Save profile", "保存个人资料")}
          </Button>
          {saved && (
            <span role="status">{t("Сохранено", "Saved", "已保存")}</span>
          )}
        </div>
      </fieldset>
      {error && (
        <p className="text-destructive text-sm" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}
