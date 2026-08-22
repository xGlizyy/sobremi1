-- Ejecuta este SQL en el SQL Editor de tu proyecto Supabase
-- (Project → SQL Editor → New query → pega y ejecuta).
-- Añade la sección "Proyectos": apuntes, libros y enlaces publicados por usuarios.

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  author_email text not null,
  title text not null,
  description text,
  category text not null check (category in ('apuntes', 'libro', 'otro')),
  link_url text,
  file_path text,
  file_name text,
  created_at timestamptz not null default now()
);

-- Nombre público a mostrar en las tarjetas (nunca el email). Se calcula al
-- publicar a partir del nombre de Google o, si no hay, de la parte antes de
-- la @ del email. Estas dos líneas son seguras de volver a ejecutar aunque
-- ya tuvieras la tabla creada de antes.
alter table public.projects add column if not exists author_name text;
update public.projects set author_name = coalesce(author_name, split_part(author_email, '@', 1));
alter table public.projects alter column author_name set not null;

alter table public.projects enable row level security;

create policy "anyone can read projects" on public.projects
  for select using (true);

create policy "authed users insert own projects" on public.projects
  for insert to authenticated with check (auth.uid() = user_id);

create policy "owner deletes own projects" on public.projects
  for delete using (auth.uid() = user_id);

-- Bucket público para los archivos (PDF, docs) adjuntos a un proyecto.
insert into storage.buckets (id, name, public)
values ('project-files', 'project-files', true)
on conflict (id) do nothing;

create policy "public read project files" on storage.objects
  for select using (bucket_id = 'project-files');

create policy "authed users upload project files" on storage.objects
  for insert to authenticated with check (bucket_id = 'project-files');

create policy "owner deletes own project files" on storage.objects
  for delete to authenticated using (bucket_id = 'project-files' and owner = auth.uid());
