"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type { ProjectCategory } from "@/lib/proyectos/types";

export type ProjectFormState = { error: string | null; success?: boolean };

const CATEGORIES: ProjectCategory[] = ["apuntes", "libro", "otro"];
const MAX_FILE_BYTES = 20 * 1024 * 1024;

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9.\-_]/g, "_").slice(-100);
}

export async function createProject(
  _prevState: ProjectFormState,
  formData: FormData,
): Promise<ProjectFormState> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return { error: "Tienes que iniciar sesión para publicar." };
  }

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim();
  const linkUrl = String(formData.get("link_url") ?? "").trim();
  const category = String(formData.get("category") ?? "");
  const file = formData.get("file");

  if (!title) {
    return { error: "Ponle un título a tu publicación." };
  }
  if (!CATEGORIES.includes(category as ProjectCategory)) {
    return { error: "Elige una categoría válida." };
  }

  const hasFile = file instanceof File && file.size > 0;
  if (!hasFile && !linkUrl && !description) {
    return { error: "Añade un archivo, un enlace o una descripción." };
  }
  if (hasFile && (file as File).size > MAX_FILE_BYTES) {
    return { error: "El archivo no puede superar 20 MB." };
  }
  if (linkUrl) {
    try {
      new URL(linkUrl);
    } catch {
      return { error: "El enlace no es una URL válida." };
    }
  }

  let filePath: string | null = null;
  let fileName: string | null = null;

  if (hasFile) {
    const uploadFile = file as File;
    filePath = `${user.id}/${randomUUID()}-${sanitizeFileName(uploadFile.name)}`;
    const { error: uploadError } = await supabase.storage
      .from("project-files")
      .upload(filePath, uploadFile, { contentType: uploadFile.type || undefined });

    if (uploadError) {
      return { error: `No se pudo subir el archivo: ${uploadError.message}` };
    }
    fileName = uploadFile.name;
  }

  const authorName =
    (typeof user.user_metadata?.full_name === "string" && user.user_metadata.full_name.trim()) ||
    (typeof user.user_metadata?.name === "string" && user.user_metadata.name.trim()) ||
    user.email?.split("@")[0] ||
    "Usuario";

  const { error } = await supabase.from("projects").insert({
    user_id: user.id,
    author_email: user.email ?? "",
    author_name: authorName,
    title,
    description: description || null,
    category,
    link_url: linkUrl || null,
    file_path: filePath,
    file_name: fileName,
  });

  if (error) {
    if (filePath) {
      await supabase.storage.from("project-files").remove([filePath]);
    }
    return { error: error.message };
  }

  revalidatePath("/proyectos");
  return { error: null, success: true };
}

export async function toggleVote(formData: FormData) {
  const projectId = String(formData.get("project_id") ?? "");
  if (!projectId) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  const { data: existing } = await supabase
    .from("project_votes")
    .select("id")
    .eq("project_id", projectId)
    .eq("user_id", user.id)
    .maybeSingle();

  if (existing) {
    await supabase.from("project_votes").delete().eq("id", existing.id);
  } else {
    await supabase.from("project_votes").insert({ project_id: projectId, user_id: user.id });
  }

  revalidatePath("/proyectos");
}

export async function deleteProject(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  const filePath = String(formData.get("file_path") ?? "");
  if (!id) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase.from("projects").delete().eq("id", id).eq("user_id", user.id);
  if (filePath) {
    await supabase.storage.from("project-files").remove([filePath]);
  }

  revalidatePath("/proyectos");
}
