import { createClient, getUser } from "@/lib/supabase/server";
import type { ProjectRow } from "@/lib/proyectos/types";
import ProjectForm from "@/app/components/ProjectForm";
import ProjectsTabs, { type ProjectWithUrl } from "@/app/components/ProjectsTabs";
import Link from "next/link";

const PROJECT_COLUMNS =
  "id, user_id, author_name, title, description, category, link_url, file_path, file_name, created_at, vote_count";

export default async function ProyectosPage() {
  const user = await getUser();
  const supabase = await createClient();

  const [{ data: recomendadosData }, { data: todosData }, { data: votes }] = await Promise.all([
    supabase
      .from("projects")
      .select(PROJECT_COLUMNS)
      .gt("vote_count", 0)
      .order("vote_count", { ascending: false })
      .order("created_at", { ascending: false })
      .limit(12)
      .returns<ProjectRow[]>(),
    supabase
      .from("projects")
      .select(PROJECT_COLUMNS)
      .order("created_at", { ascending: false })
      .returns<ProjectRow[]>(),
    user
      ? supabase.from("project_votes").select("project_id").eq("user_id", user.id)
      : Promise.resolve({ data: [] as { project_id: string }[] }),
  ]);

  const withFileUrl = (rows: ProjectRow[] | null): ProjectWithUrl[] =>
    (rows ?? []).map((project) => ({
      ...project,
      fileUrl: project.file_path
        ? supabase.storage.from("project-files").getPublicUrl(project.file_path).data.publicUrl
        : null,
    }));

  return (
    <div className="mx-auto flex min-h-screen max-w-3xl flex-col gap-8 px-6 pb-24 pt-10">
      <div className="flex flex-col items-center gap-3 text-center">
        <h1 className="text-2xl font-semibold text-zinc-50 sm:text-3xl">Proyectos</h1>
        <p className="max-w-xl text-sm text-zinc-400">
          Apuntes, libros y recursos que la comunidad comparte. Sube un archivo, pega un enlace o
          simplemente cuenta de qué trata.
        </p>
      </div>

      {user ? (
        <ProjectForm />
      ) : (
        <div className="glass flex flex-col items-center gap-3 rounded-2xl px-6 py-6 text-center">
          <p className="text-sm text-zinc-400">Inicia sesión para poder publicar contenido.</p>
          <Link
            href="/login"
            className="rounded-full bg-gradient-to-r from-orange-400 to-amber-500 px-5 py-2 text-sm font-semibold text-black transition hover:brightness-110"
          >
            Iniciar sesión
          </Link>
        </div>
      )}

      <ProjectsTabs
        recomendados={withFileUrl(recomendadosData)}
        todos={withFileUrl(todosData)}
        userId={user?.id ?? null}
        votedIds={(votes ?? []).map((v) => v.project_id)}
      />
    </div>
  );
}
