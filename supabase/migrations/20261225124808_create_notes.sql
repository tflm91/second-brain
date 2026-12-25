-- Notes: the central table of the app.
-- Access control has two layers: explicit privileges and row level security.

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null default '',
  -- Markdown source.
  content text not null default '',
  -- Lets the list view avoid loading full contents.
  excerpt text not null generated always as (left(content, 200)) stored,
  is_pinned boolean not null default false,
  archived_at timestamptz,
  -- Set while the note is in the trash.
  deleted_at timestamptz,
  -- Optimistic concurrency control, maintained by the trigger below.
  version integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint notes_title_length check (char_length(title) <= 300),
  -- 256 KB, measured in bytes rather than characters.
  constraint notes_content_size check (octet_length(content) <= 262144),
  -- Target for composite foreign keys, so that related rows (e.g. note_tags)
  -- cannot reference notes of another user.
  constraint notes_id_user_id_key unique (id, user_id)
);

create index notes_user_id_updated_at_idx
  on public.notes (user_id, updated_at desc);

-- Only changes to the title or the content count as an edit. Pinning,
-- archiving or trashing a note changes neither its version nor its position.
create function public.notes_track_edit()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.version := old.version + 1;
  new.updated_at := now();
  return new;
end;
$$;

revoke all on function public.notes_track_edit() from public, anon, authenticated;

create trigger notes_track_edit
  before update on public.notes
  for each row
  when (
    old.title is distinct from new.title
    or old.content is distinct from new.content
  )
  execute function public.notes_track_edit();

-- Privileges: start from nothing and grant only what the app needs.
-- Column lists keep id, user_id, version and the timestamps out of reach.
revoke all on table public.notes from public, anon, authenticated;

grant select, delete on table public.notes to authenticated;
grant insert (user_id, title, content) on table public.notes to authenticated;
grant update (title, content, is_pinned, archived_at, deleted_at)
  on table public.notes to authenticated;

-- Used by seeds and tests only, never by the app.
grant select, insert, update, delete on table public.notes to service_role;

alter table public.notes enable row level security;

-- "(select auth.uid())" is evaluated once per query instead of once per row.
create policy "Users can read their own notes"
  on public.notes for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Users can create their own notes"
  on public.notes for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "Users can update their own notes"
  on public.notes for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users can delete their own notes"
  on public.notes for delete to authenticated
  using (user_id = (select auth.uid()));
