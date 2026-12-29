import { tables, type Table } from "./homework-builder";
export type Value = string | string[] | number | null | undefined;
export type DataRow = Record<string, Value>;
export const isSourceTable = (name: Table): boolean =>
  name !== "storyLinks" && name !== "connections";
export const names: Table[] = (Object.keys(tables) as Table[]).filter(
  isSourceTable,
);
export function textCell(v: Value) {
  return Array.isArray(v) ? v.join(" | ") : String(v ?? "");
}
export type Field = { name: string; kind: string; unit: string };
export function describe(rows: DataRow[]): Field[] {
  return Object.keys(rows[0] ?? {}).map((name) => {
    const v = rows.find((r) => r[name] != null)?.[name];
    const kind =
      typeof v === "number"
        ? "Число"
        : Array.isArray(v)
          ? "Список"
          : name.startsWith("ID ")
            ? "Ключ"
            : name.startsWith("Дата")
              ? "Дата"
              : "Текст";
    const unit =
      /зарплат|прибыл|баланс|капитал|расходы|предложение по закону/i.test(name)
        ? "KAT"
        : /день/i.test(name)
          ? "учебный день"
          : /возраст|^лет$/.test(name.toLowerCase())
            ? "лет"
            : /длина текста/i.test(name)
              ? "символов"
              : /минут/i.test(name)
                ? "мин"
                : /сотрудники|женщин|политиков/i.test(name) && kind === "Число"
                  ? "чел."
                  : kind === "Дата"
                    ? "ГГГГ-ММ-ДД"
                    : kind === "Список"
                      ? "разделитель |"
                      : kind === "Ключ"
                        ? "внутри варианта"
                        : "";
    return { name, kind, unit };
  });
}
export type PageData = {
  day: number;
  limit: number;
  term: string;
  variant: number;
  fields: Field[];
  rows: DataRow[];
  total: number;
  page: number;
  count: number;
};
