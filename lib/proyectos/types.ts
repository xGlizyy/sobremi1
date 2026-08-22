export type ProjectCategory = "apuntes" | "libro" | "otro";

export type ProjectRow = {
  id: string;
  user_id: string;
  author_name: string;
  title: string;
  description: string | null;
  category: ProjectCategory;
  link_url: string | null;
  file_path: string | null;
  file_name: string | null;
  created_at: string;
  vote_count: number;
};

export const CATEGORY_LABEL: Record<ProjectCategory, string> = {
  apuntes: "Apuntes",
  libro: "Libro",
  otro: "Otro",
};

export const CATEGORY_STYLE: Record<ProjectCategory, { icon: string; badge: string }> = {
  apuntes: {
    icon: "border-sky-400/30 bg-sky-400/10 text-sky-300",
    badge: "border-sky-400/30 bg-sky-400/10 text-sky-300",
  },
  libro: {
    icon: "border-violet-400/30 bg-violet-400/10 text-violet-300",
    badge: "border-violet-400/30 bg-violet-400/10 text-violet-300",
  },
  otro: {
    icon: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
    badge: "border-emerald-400/30 bg-emerald-400/10 text-emerald-300",
  },
};
