-- BriefNest: esquema do banco (Supabase / PostgreSQL)
-- Rode uma vez no SQL Editor de um projeto novo.

-- 1) Tabelas ---------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  bio text,
  link text,
  created_at timestamptz not null default now(),
  constraint profiles_display_name_len check (char_length(display_name) <= 60),
  constraint profiles_bio_len check (char_length(bio) <= 300),
  constraint profiles_link_len check (char_length(link) <= 200)
);

create table public.briefings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  public_slug text not null unique
    default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  briefing_id uuid not null references public.briefings(id) on delete cascade,
  question text not null,
  type text not null default 'short' check (type in ('short', 'long', 'select')),
  options jsonb,
  position integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.responses (
  id uuid primary key default gen_random_uuid(),
  briefing_id uuid not null references public.briefings(id) on delete cascade,
  client_name text,
  created_at timestamptz not null default now()
);

create table public.answers (
  id uuid primary key default gen_random_uuid(),
  response_id uuid not null references public.responses(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete cascade,
  answer text,
  created_at timestamptz not null default now()
);

-- 2) Índices ---------------------------------------------------------------

create index on public.briefings(user_id);
create index on public.questions(briefing_id);
create index on public.responses(briefing_id);
create index on public.answers(response_id);

-- 3) Cria o perfil automaticamente quando alguém se cadastra ---------------

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4) Atualiza o updated_at do briefing -------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger briefings_set_updated_at
  before update on public.briefings
  for each row execute function public.set_updated_at();

-- 5) Segurança (RLS): o artista só mexe no que é dele ----------------------

alter table public.profiles  enable row level security;
alter table public.briefings enable row level security;
alter table public.questions enable row level security;
alter table public.responses enable row level security;
alter table public.answers   enable row level security;

create policy "perfil: ler o proprio" on public.profiles
  for select to authenticated using (id = auth.uid());

create policy "perfil: criar o proprio" on public.profiles
  for insert to authenticated with check (id = auth.uid());

create policy "perfil: editar o proprio" on public.profiles
  for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy "briefings: dono faz tudo" on public.briefings
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "questions: dono do briefing faz tudo" on public.questions
  for all to authenticated
  using (exists (select 1 from public.briefings b
                 where b.id = briefing_id and b.user_id = auth.uid()))
  with check (exists (select 1 from public.briefings b
                      where b.id = briefing_id and b.user_id = auth.uid()));

create policy "responses: dono do briefing le" on public.responses
  for select to authenticated
  using (exists (select 1 from public.briefings b
                 where b.id = briefing_id and b.user_id = auth.uid()));

create policy "answers: dono do briefing le" on public.answers
  for select to authenticated
  using (exists (select 1 from public.responses r
                 join public.briefings b on b.id = r.briefing_id
                 where r.id = response_id and b.user_id = auth.uid()));

-- 6) Permissões ------------------------------------------------------------
-- O cliente público não tem acesso direto às tabelas: ele envia as respostas
-- por uma rota do servidor, que usa a chave de serviço (service_role).

grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.briefings to authenticated;
grant select, insert, update, delete on public.questions to authenticated;
grant select on public.responses to authenticated;
grant select on public.answers to authenticated;
grant all on all tables in schema public to service_role;