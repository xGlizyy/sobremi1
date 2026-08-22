"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useActionState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { FiPlus, FiUploadCloud, FiX } from "react-icons/fi";
import { createProject, type ProjectFormState } from "@/lib/proyectos/actions";
import { CATEGORY_LABEL, type ProjectCategory } from "@/lib/proyectos/types";
import { useGlowSuppression } from "@/lib/hooks/useGlowSuppression";

const CATEGORIES: ProjectCategory[] = ["apuntes", "libro", "otro"];

export default function ProjectForm() {
  const [open, setOpen] = useState(false);
  const [category, setCategory] = useState<ProjectCategory>("apuntes");
  const [fileName, setFileName] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const glow = useGlowSuppression();

  const [state, formAction, pending] = useActionState<ProjectFormState, FormData>(createProject, {
    error: null,
  });
  const [handledSuccess, setHandledSuccess] = useState(false);

  if (state.success && !handledSuccess) {
    setHandledSuccess(true);
    setFileName(null);
    setCategory("apuntes");
    setOpen(false);
  } else if (!state.success && handledSuccess) {
    setHandledSuccess(false);
  }

  useEffect(() => {
    if (state.success) {
      formRef.current?.reset();
    }
  }, [state.success]);

  function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    setFileName(event.target.files?.[0]?.name ?? null);
  }

  return (
    <div className="w-full">
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          onPointerEnter={glow.onPointerEnter}
          onPointerLeave={glow.onPointerLeave}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-orange-400 to-amber-500 px-5 py-2.5 text-sm font-semibold text-black transition hover:brightness-110"
        >
          <FiPlus /> Publicar algo
        </button>
      )}

      <AnimatePresence initial={false}>
        {open && (
          <motion.form
            ref={formRef}
            action={formAction}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            onPointerEnter={glow.onPointerEnter}
            onPointerLeave={glow.onPointerLeave}
            className="glass flex flex-col gap-4 overflow-hidden rounded-3xl p-6"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-zinc-100">Nueva publicación</h2>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-7 w-7 items-center justify-center rounded-full text-zinc-500 transition hover:bg-white/5 hover:text-zinc-200"
                aria-label="Cerrar formulario"
              >
                <FiX />
              </button>
            </div>

            <div className="flex gap-2 rounded-full border border-white/10 p-1 text-sm">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`relative flex-1 rounded-full px-3 py-1.5 font-medium transition-colors ${
                    category === cat ? "text-orange-300" : "text-zinc-500 hover:text-zinc-300"
                  }`}
                >
                  {category === cat && (
                    <motion.span
                      layoutId="project-category-pill"
                      className="absolute inset-0 rounded-full bg-orange-400/10"
                      transition={{ type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="relative z-10">{CATEGORY_LABEL[cat]}</span>
                </button>
              ))}
              <input type="hidden" name="category" value={category} />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="title" className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Título
              </label>
              <input
                id="title"
                name="title"
                type="text"
                required
                maxLength={120}
                placeholder="Apuntes de Física I, El Quijote…"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-zinc-100 outline-none transition-colors focus:border-orange-400/50"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="description"
                className="text-xs font-medium uppercase tracking-wide text-zinc-500"
              >
                Descripción (opcional)
              </label>
              <textarea
                id="description"
                name="description"
                rows={3}
                maxLength={500}
                placeholder="De qué trata, qué curso o asignatura…"
                className="w-full resize-y rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-zinc-100 outline-none transition-colors focus:border-orange-400/50"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="link_url"
                className="text-xs font-medium uppercase tracking-wide text-zinc-500"
              >
                Enlace (opcional)
              </label>
              <input
                id="link_url"
                name="link_url"
                type="url"
                placeholder="https://…"
                className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm text-zinc-100 outline-none transition-colors focus:border-orange-400/50"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                Archivo (opcional, máx. 20 MB)
              </label>
              <label
                htmlFor="file"
                className="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-white/15 bg-white/5 px-4 py-3 text-sm text-zinc-400 transition hover:border-orange-400/40 hover:text-zinc-200"
              >
                <FiUploadCloud className="shrink-0 text-orange-300" />
                <span className="truncate">{fileName ?? "PDF, Word… haz clic para elegir"}</span>
              </label>
              <input
                id="file"
                name="file"
                type="file"
                accept=".pdf,.doc,.docx,.odt,.txt,.epub"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {state.error && <p className="text-sm text-red-400">{state.error}</p>}

            <button
              type="submit"
              disabled={pending}
              className="w-full rounded-full bg-gradient-to-r from-orange-400 to-amber-500 px-5 py-2.5 text-sm font-semibold text-black transition hover:brightness-110 disabled:opacity-40"
            >
              {pending ? "Publicando…" : "Publicar"}
            </button>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
