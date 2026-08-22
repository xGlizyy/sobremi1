import {
  FiBook,
  FiDownload,
  FiExternalLink,
  FiFileText,
  FiFolder,
  FiThumbsUp,
  FiTrash2,
} from "react-icons/fi";
import { createClient, getUser } from "@/lib/supabase/server";
import { deleteProject, toggleVote } from "@/lib/proyectos/actions";
import { CATEGORY_LABEL, CATEGORY_STYLE, type ProjectRow } from "@/lib/proyectos/types";
import { timeAgo } from "@/lib/proyectos/time";
import ProjectForm from "@/app/components/ProjectForm";
import Link from "next/link";

const CATEGORY_ICON = {
  apuntes: FiFileText,
  libro: FiBook,
  otro: FiFolder,
} as const;

const PROJECT_COLUMNS =
  "id, user_id, author_name, title, description, category, link_url, file_path, file_name, created_at, vote_count";

const TABS = [
  { id: "recomendados", label: "Recomendados" },
  { id: "todos", label: "Todos" },
] as const;

type Tab = (typeof TABS)[number]["id"];

export default async function ProyectosPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { tab: tabParam } = await searchParams;
  const tab: Tab = tabParam === "recomendados" ? "recomendados" : "todos";

  const user = await getUser();
  const supabase = await createClient();

  const projectsQuery =
    tab === "recomendados"
      ? supabase
          .from("projects")
          .select(PROJECT_COLUMNS)
          .gt("vote_count", 0)
          .order("vote_count", { ascending: false })
          .order("created_at", { ascending: false })
          .limit(12)
          .returns<ProjectRow[]>()
      : supabase
          .from("projects")
          .select(PROJECT_COLUMNS)
          .order("created_at", { ascending: false })
          .returns<ProjectRow[]>();

  const [{ data: projects }, { data: votes }] = await Promise.all([
    projectsQuery,
    user
      ? supabase.from("project_votes").select("project_id").eq("user_id", user.id)
      : Promise.resolve({ data: [] as { project_id: string }[] }),
  ]);

  const votedIds = new Set((votes ?? []).map((v) => v.project_id));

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

      <div className="flex gap-2 self-center rounded-full border border-white/10 p-1 text-sm">
        {TABS.map((t) => (
          <Link
            key={t.id}
            href={`/proyectos?tab=${t.id}`}
            className={`rounded-full px-4 py-1.5 font-medium transition-colors ${
              tab === t.id
                ? "bg-orange-400/10 text-orange-300"
                : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {!projects?.length ? (
        <div className="glass flex flex-col items-center gap-3 rounded-2xl px-6 py-10 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-zinc-600">
            <FiFolder />
          </span>
          <p className="max-w-xs text-sm text-white">
            {tab === "recomendados"
              ? "Todavía no hay recomendados. ¡Vota tus favoritos para que aparezcan aquí!"
              : "Todavía no hay nada publicado. ¡Sé el primero en compartir algo!"}
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {projects.map((project) => {
            const Icon = CATEGORY_ICON[project.category] ?? FiFolder;
            const style = CATEGORY_STYLE[project.category];
            const fileUrl = project.file_path
              ? supabase.storage.from("project-files").getPublicUrl(project.file_path).data.publicUrl
              : null;
            const isOwner = user?.id === project.user_id;
            const hasVoted = votedIds.has(project.id);

            return (
              <li key={project.id} className="glass glass-hover flex flex-col gap-3 rounded-2xl p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border ${style.icon}`}>
                      <Icon className="text-sm" />
                    </span>
                    <span
                      className={`rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide ${style.badge}`}
                    >
                      {CATEGORY_LABEL[project.category]}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    {user ? (
                      <form action={toggleVote}>
                        <input type="hidden" name="project_id" value={project.id} />
                        <button
                          type="submit"
                          className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                            hasVoted
                              ? "border-orange-400/40 bg-orange-400/10 text-orange-300"
                              : "border-white/10 text-white hover:border-orange-400/40 hover:text-orange-300"
                          }`}
                          aria-label={hasVoted ? "Quitar voto" : "Votar"}
                        >
                          <FiThumbsUp className="text-xs" />
                          {project.vote_count}
                        </button>
                      </form>
                    ) : (
                      <span className="flex items-center gap-1.5 rounded-full border border-white/10 px-2.5 py-1 text-xs font-medium text-white">
                        <FiThumbsUp className="text-xs" />
                        {project.vote_count}
                      </span>
                    )}
                    {isOwner && (
                      <form action={deleteProject}>
                        <input type="hidden" name="id" value={project.id} />
                        <input type="hidden" name="file_path" value={project.file_path ?? ""} />
                        <button
                          type="submit"
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-white transition hover:bg-red-400/10 hover:text-red-400"
                          aria-label={`Eliminar ${project.title}`}
                        >
                          <FiTrash2 className="text-sm" />
                        </button>
                      </form>
                    )}
                  </div>
                </div>

                <div className="space-y-1">
                  <h2 className="text-sm font-semibold text-zinc-100">{project.title}</h2>
                  {project.description && (
                    <p className="line-clamp-3 text-xs text-zinc-400">{project.description}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {fileUrl && (
                    <a
                      href={fileUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-orange-400/40 hover:text-orange-300"
                    >
                      <FiDownload className="text-xs" />
                      {project.file_name ?? "Descargar"}
                    </a>
                  )}
                  {project.link_url && (
                    <a
                      href={project.link_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-1.5 rounded-full border border-white/10 px-3 py-1.5 text-xs text-zinc-300 transition hover:border-orange-400/40 hover:text-orange-300"
                    >
                      <FiExternalLink className="text-xs" />
                      Ver enlace
                    </a>
                  )}
                </div>

                <div className="mt-auto flex items-center justify-between text-[11px] text-white">
                  <span className="truncate font-medium">{project.author_name}</span>
                  <span className="shrink-0">{timeAgo(project.created_at)}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
