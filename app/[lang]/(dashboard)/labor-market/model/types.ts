import type { Locale } from "../../../dictionaries";

// Все значения в БД хранятся в KAT
export type Company = {
  implementation?: {
    story: number;
    setup: number;
    payroll: number;
    label: string;
    close: number;
    cost: number;
    title: string;
    opens: number;
    listing: string | null;
  };
  id: string;
  name: string;
  name_ru?: string;
  name_en?: string;
  name_zh?: string;
  description?: string;
  description_ru?: string;
  description_en?: string;
  description_zh?: string;
  logo_url?: string;
  employee_count?: number | null;
  average_salary?: number | null; // В KAT
  founded_year?: number | null;
  authorized_capital?: number | null; // В KAT
  net_profit?: number | null; // В KAT
  balance?: number | null; // В KAT
  created_at: string;
  updated_at: string;
};

export type Vacancy = {
  image?: string;
  policyStory?: number;
  closes?: number;
  law?: { story: number; amount: number } | null;
  discussionStory?: number | null;
  projectDay?: number | null;
  id: string;
  company_id: string;
  title: string;
  title_ru?: string;
  title_en?: string;
  title_zh?: string;
  description: string;
  description_ru?: string;
  description_en?: string;
  description_zh?: string;
  salary_min?: number | null; // В KAT
  salary_max?: number | null; // В KAT
  location?: string;
  location_ru?: string;
  location_en?: string;
  location_zh?: string;
  employment_type?: string;
  requirements?: string[] | null;
  created_at: string;
  updated_at: string;
  company?: Company;
};

export type LaborMarketNews = {
  bulletin?: string;
  day_number: number;
  outlet?: string;
  links?: { path: string; label: string }[];
  id: string;
  language: Locale;
  title: string;
  content: string;
  tags: string[];
  category?: string;
  image_url?: string;
  published_at: string;
  reading_time?: string;
  author?: string;
};

export type LaborMarketTab = "home" | "news" | "companies" | "vacancies";
