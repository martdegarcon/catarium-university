import type { Pool, PoolClient } from "pg";
import type {
  Politician,
  PoliticalParty,
  Ministry,
  DatasetGender,
  DatasetProvince,
} from "@/app/[lang]/(dashboard)/politics/model/types";
type Entry = {
  position?: { name: string };
  position_uuid?: string;
  uuid: string;
  politician_uuid: string;
  is_active: boolean;
  university_uuid?: string;
  university?: { name: string; is_foreign?: boolean | null };
  political_party?: { name: string };
  ministry?: { name: string };
  ministry_uuid?: string;
  political_party_uuid?: string;
};
export type Person = Omit<
  Politician,
  | "career"
  | "connections"
  | "gender"
  | "province"
  | "parties"
  | "government"
  | "education"
  | "ministries"
> & {
  gender: string;
  cohort: number;
  source_row: number;
  parties: Entry[];
  ministries: Entry[];
  government: Entry[];
  education: Entry[];
};
export type Country = {
  labels?: import("./catalog-runtime").Editorial;
  people: Person[];
  parties: PoliticalParty[];
  ministries: Ministry[];
  genders: DatasetGender[];
  regions: DatasetProvince[];
};
// One statement gives all groups sharing a term the same point-in-time reference.
export async function snapshot(c: Pool | PoolClient): Promise<Country> {
  const {
    rows: [country],
  } = await c.query(`
 select array(select to_jsonb(s) from (
 select p.*,g.name as gender,floor(extract(year from p.birthday)/10)::int as cohort,
 array(select to_jsonb(m)-'politician_uuid'||jsonb_build_object('political_party',a,'position',pos) from political_party_member m join political_party a on a.uuid=m.political_party_uuid left join political_party_position pos on pos.uuid=m.position_uuid where m.politician_uuid=p.uuid order by m.uuid) as parties,
 array(select to_jsonb(m)-'politician_uuid'||jsonb_build_object('ministry',a,'position',pos) from ministry_member m join ministry a on a.uuid=m.ministry_uuid left join ministry_position pos on pos.uuid=m.position_uuid where m.politician_uuid=p.uuid order by m.uuid) as ministries,
 array(select to_jsonb(m)-'politician_uuid'||jsonb_build_object('position',pos) from government m left join government_position pos on pos.uuid=m.position_uuid where m.politician_uuid=p.uuid order by m.uuid) as government,
 array(select to_jsonb(e)-'politician_uuid'||jsonb_build_object('university',u) from politician_education e join dataset_university u on u.uuid=e.university_uuid where e.politician_uuid=p.uuid order by e.sequence_number) as education
 from politician p join dataset_gender g on g.uuid=p.gender_uuid order by p.uuid) s) people,
 array(select to_jsonb(a) from political_party a order by name) parties,
 array(select to_jsonb(a) from ministry a order by name) ministries,
 array(select to_jsonb(a) from dataset_gender a) genders,
 array(select to_jsonb(a) from dataset_province a) regions`);
  const { readSettings } = await import("./catalog-runtime");
  const { editorial } = await readSettings(c);
  if (editorial) {
    const labels = Object.fromEntries(
      Object.entries(editorial).filter(([name]) =>
        [
          "Parties",
          "Ministries",
          "Genders",
          "MinistryOffices",
          "GovernmentOffices",
          "Bills",
        ].includes(name),
      ),
    );
    if (Object.keys(labels).length) country.labels = labels;
  }
  return country;
}
