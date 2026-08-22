import { FiBook, FiDownload, FiExternalLink, FiFileText, FiFolder, FiTrash2 } from "react-icons/fi";
import { createClient, getUser } from "@/lib/supabase/server";
import { deleteProject } from "@/lib/proyectos/actions";
import { CATEGORY_LABEL, type ProjectRow } from "@/lib/proyectos/types";
import ProjectForm from "@/app/components/ProjectForm";
import Link from "next/link";

const CATEGORY_ICON = {
  apuntes: FiFileText,
  libro: FiBook,
  otro: FiFolder,
} as const;

export default async function ProyectosPage() {
  const supabase = await createClient();

  const [user, { data: projects }] = await Promise.all([
    getUser(),
    supabase
      .from("projects")
      .select(
        "id, user_id, author_email, title, description, category, link_url, file_path, file_name, created_at",
      )
      .order("created_at", { ascending: false })
      .returns<ProjectRow[]>(),
  ]);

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

      {!projects?.length ? (
        <div className="glass flex flex-col items-center gap-3 rounded-2xl px-6 py-10 text-center">
          <span className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 text-zinc-600">
            <FiFolder />
          </span>
          <p className="max-w-xs text-sm text-zinc-500">
            Todavía no hay nada publicado. ¡Sé el primero en compartir algo!
          </p>
        </div>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {projects.map((project) => {
            const Icon = CATEGORY_ICON[project.category] ?? FiFolder;
            const fileUrl = project.file_path
              ? supabase.storage.from("project-files").getPublicUrl(project.file_path).data.publicUrl
              : null;
            const isOwner = user?.id === project.user_id;

            return (
              <li key={project.id} className="glass glass-hover flex flex-col gap-3 rounded-2xl p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-orange-400/30 bg-orange-400/10 text-orange-300">
                      <Icon className="text-sm" />
                    </span>
                    <span className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] uppercase tracking-wide text-zinc-500">
                      {CATEGORY_LABEL[project.category]}
                    </span>
                  </div>
                  {isOwner && (
                    <form action={deleteProject}>
                      <input type="hidden" name="id" value={project.id} />
                      <input type="hidden" name="file_path" value={project.file_path ?? ""} />
                      <button
                        type="submit"
                        className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-zinc-500 transition hover:bg-red-400/10 hover:text-red-400"
                        aria-label={`Eliminar ${project.title}`}
                      >
                        <FiTrash2 className="text-sm" />
                      </button>
                    </form>
                  )}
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

                <div className="mt-auto flex items-center justify-between text-[11px] text-zinc-600">
                  <span className="truncate">{project.author_email}</span>
                  <span className="shrink-0">
                    {new Date(project.created_at).toLocaleDateString("es-ES", {
                      day: "2-digit",
                      month: "short",
                    })}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
