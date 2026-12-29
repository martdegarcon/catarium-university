import type { Locale } from "../../../dictionaries";

export type NewsItem = {
  mention?: { name: string; id: string };
  comments?: { id: string; author: string; text: string; leader?: string }[];
  editorialSources?: {
    outlet: string;
    author: string;
    title: string;
    content: string;
    focus: string;
    evidence: string;
    question: string;
  }[];
  voices?: {
    expert: string;
    comment: string;
    leader: import("@/lib/opinion-leaders").LeaderId;
    name: string;
    quote: string;
  };
  bulletin?: string;
  question?: string;
  evidence?: string;
  story?: number;
  currentDay?: number;
  links?: { path: string; label: string }[];
  id: number;
  language: Locale;
  title: string;
  content: string;
  tags?: string[];
  category: string;
  image_url: string;
  published_at: string;
  reading_time?: string;
  author?: string; // Автор новости
  status?: "hot" | "archive" | "scheduled"; // Статус новости
  day_number?: number; // Номер дня в расписании пользователя
  sorted_order?: number;
  is_hot?: boolean;
};
