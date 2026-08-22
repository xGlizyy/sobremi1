-- Ejecuta este SQL en el SQL Editor de tu proyecto Supabase
-- (Project → SQL Editor → New query → pega y ejecuta).
-- Añade la sección "Proyectos": apuntes, libros y enlaces publicados por usuarios.
-- Seguro de volver a ejecutar tantas veces como quieras (no falla si ya existe).

create table if not exists public.projects (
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
-- la @ del email.
alter table public.projects add column if not exists author_name text;
update public.projects set author_name = coalesce(author_name, split_part(author_email, '@', 1));
alter table public.projects alter column author_name set not null;

alter table public.projects enable row level security;

drop policy if exists "anyone can read projects" on public.projects;
create policy "anyone can read projects" on public.projects
  for select using (true);

drop policy if exists "authed users insert own projects" on public.projects;
create policy "authed users insert own projects" on public.projects
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "owner deletes own projects" on public.projects;
create policy "owner deletes own projects" on public.projects
  for delete using (auth.uid() = user_id);

-- Bucket público para los archivos (PDF, docs) adjuntos a un proyecto.
insert into storage.buckets (id, name, public)
values ('project-files', 'project-files', true)
on conflict (id) do nothing;

drop policy if exists "public read project files" on storage.objects;
create policy "public read project files" on storage.objects
  for select using (bucket_id = 'project-files');

drop policy if exists "authed users upload project files" on storage.objects;
create policy "authed users upload project files" on storage.objects
  for insert to authenticated with check (bucket_id = 'project-files');

drop policy if exists "owner deletes own project files" on storage.objects;
create policy "owner deletes own project files" on storage.objects
  for delete to authenticated using (bucket_id = 'project-files' and owner = auth.uid());

-- Votos: pestaña "Recomendados" = proyectos con más votos.
alter table public.projects add column if not exists vote_count integer not null default 0;

create table if not exists public.project_votes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade not null,
  user_id uuid references auth.users(id) on delete cascade not null,
  created_at timestamptz not null default now(),
  unique (project_id, user_id)
);

alter table public.project_votes enable row level security;

-- Solo cada usuario ve sus propios votos (para saber si ya votó); el
-- contador público vive en projects.vote_count, mantenido por el trigger
-- de abajo con privilegios elevados (bypassa RLS).
drop policy if exists "users read own votes" on public.project_votes;
create policy "users read own votes" on public.project_votes
  for select using (auth.uid() = user_id);

drop policy if exists "authed users vote" on public.project_votes;
create policy "authed users vote" on public.project_votes
  for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "users remove own vote" on public.project_votes;
create policy "users remove own vote" on public.project_votes
  for delete using (auth.uid() = user_id);

create or replace function public.handle_project_vote_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if (tg_op = 'INSERT') then
    update public.projects set vote_count = vote_count + 1 where id = new.project_id;
    return new;
  elsif (tg_op = 'DELETE') then
    update public.projects set vote_count = greatest(vote_count - 1, 0) where id = old.project_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists on_project_vote_insert on public.project_votes;
create trigger on_project_vote_insert
  after insert on public.project_votes
  for each row execute function public.handle_project_vote_change();

drop trigger if exists on_project_vote_delete on public.project_votes;
create trigger on_project_vote_delete
  after delete on public.project_votes
  for each row execute function public.handle_project_vote_change();
