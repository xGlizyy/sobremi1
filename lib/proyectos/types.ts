export type ProjectCategory = "apuntes" | "libro" | "otro";

export type ProjectRow = {
  id: string;
  user_id: string;
  author_email: string;
  title: string;
  description: string | null;
  category: ProjectCategory;
  link_url: string | null;
  file_path: string | null;
  file_name: string | null;
  created_at: string;
};

export const CATEGORY_LABEL: Record<ProjectCategory, string> = {
  apuntes: "Apuntes",
  libro: "Libro",
  otro: "Otro",
};
