-- CivicFix production schema for Supabase PostgreSQL
-- Run the entire file once in Supabase SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Resident' check (char_length(full_name) between 2 and 80),
  role text not null default 'citizen' check (role in ('citizen','admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reference text unique,
  reporter_id uuid not null references public.profiles(id) on delete restrict,
  title text not null check (char_length(title) between 5 and 120),
  description text not null check (char_length(description) between 20 and 1500),
  category text not null check (category in ('roads','waste','water','drainage','streetlights','public_property','other')),
  status text not null default 'submitted' check (status in ('submitted','under_review','in_progress','resolved','rejected')),
  address text,
  locality text,
  latitude double precision not null check (latitude between -90 and 90),
  longitude double precision not null check (longitude between -180 and 180),
  image_path text,
  admin_note text check (admin_note is null or char_length(admin_note) <= 300),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.report_votes (
  report_id uuid not null references public.reports(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (report_id,user_id)
);

create table if not exists public.report_comments (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 600),
  created_at timestamptz not null default now()
);

create table if not exists public.report_status_history (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  old_status text,
  new_status text not null,
  note text check (note is null or char_length(note) <= 300),
  changed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists reports_created_at_idx on public.reports(created_at desc);
create index if not exists reports_category_status_idx on public.reports(category,status);
create index if not exists reports_location_idx on public.reports(latitude,longitude);
create index if not exists reports_reporter_idx on public.reports(reporter_id,created_at desc);
create index if not exists comments_report_idx on public.report_comments(report_id,created_at);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id,full_name)
  values (new.id, coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'),''),'Resident'))
  on conflict (id) do nothing;
  return new;
end;
$$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

create or replace function public.set_report_reference()
returns trigger language plpgsql set search_path = public as $$
begin
  new.reference := 'CFX-' || to_char(now(),'YY') || '-' || upper(substr(replace(gen_random_uuid()::text,'-',''),1,6));
  new.created_at := now();
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists reports_reference_before_insert on public.reports;
create trigger reports_reference_before_insert before insert on public.reports
for each row execute procedure public.set_report_reference();

create or replace function public.touch_report_updated_at()
returns trigger language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end;
$$;
drop trigger if exists reports_touch_updated_at on public.reports;
create trigger reports_touch_updated_at before update on public.reports
for each row execute procedure public.touch_report_updated_at();

create or replace function public.log_report_status_change()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    insert into public.report_status_history(report_id,old_status,new_status,changed_by)
    values(new.id,null,new.status,new.reporter_id);
  elsif old.status is distinct from new.status or old.admin_note is distinct from new.admin_note then
    insert into public.report_status_history(report_id,old_status,new_status,note,changed_by)
    values(new.id,old.status,new.status,new.admin_note,auth.uid());
  end if;
  return new;
end;
$$;
drop trigger if exists reports_status_history on public.reports;
create trigger reports_status_history after insert or update of status, admin_note on public.reports
for each row execute procedure public.log_report_status_change();

create or replace function public.is_civicfix_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists(select 1 from public.profiles where id = auth.uid() and role = 'admin');
$$;

alter table public.profiles enable row level security;
alter table public.reports enable row level security;
alter table public.report_votes enable row level security;
alter table public.report_comments enable row level security;
alter table public.report_status_history enable row level security;

drop policy if exists "Profiles visible to signed-in users" on public.profiles;
create policy "Profiles visible to signed-in users" on public.profiles for select to authenticated using (true);
-- No client-side INSERT/UPDATE/DELETE policy for profiles. Role assignment is server/admin controlled.

drop policy if exists "Signed-in users can read reports" on public.reports;
create policy "Signed-in users can read reports" on public.reports for select to authenticated using (true);
drop policy if exists "Residents can create own reports" on public.reports;
create policy "Residents can create own reports" on public.reports for insert to authenticated with check (reporter_id = auth.uid() and status = 'submitted' and admin_note is null and (image_path is null or split_part(image_path,'/',1) = auth.uid()::text));
drop policy if exists "Admins can update reports" on public.reports;
create policy "Admins can update reports" on public.reports for update to authenticated using (public.is_civicfix_admin()) with check (public.is_civicfix_admin());
drop policy if exists "Admins can delete reports" on public.reports;
create policy "Admins can delete reports" on public.reports for delete to authenticated using (public.is_civicfix_admin());

drop policy if exists "Votes visible to signed-in users" on public.report_votes;
create policy "Votes visible to signed-in users" on public.report_votes for select to authenticated using (true);
drop policy if exists "Users can add own vote" on public.report_votes;
create policy "Users can add own vote" on public.report_votes for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Users can remove own vote" on public.report_votes;
create policy "Users can remove own vote" on public.report_votes for delete to authenticated using (user_id = auth.uid());

drop policy if exists "Comments visible to signed-in users" on public.report_comments;
create policy "Comments visible to signed-in users" on public.report_comments for select to authenticated using (true);
drop policy if exists "Users can add own comments" on public.report_comments;
create policy "Users can add own comments" on public.report_comments for insert to authenticated with check (user_id = auth.uid());
drop policy if exists "Authors or admins can delete comments" on public.report_comments;
create policy "Authors or admins can delete comments" on public.report_comments for delete to authenticated using (user_id = auth.uid() or public.is_civicfix_admin());

drop policy if exists "Status history visible to signed-in users" on public.report_status_history;
create policy "Status history visible to signed-in users" on public.report_status_history for select to authenticated using (true);
-- Status history writes are performed by the SECURITY DEFINER trigger only.

-- Public image URLs are used for community report photos. Uploads are restricted to
-- a folder named with the authenticated user's UUID; only admins may delete objects.
insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('report-photos','report-photos',true,8388608,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=8388608,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists "Authenticated users can upload own report photos" on storage.objects;
create policy "Authenticated users can upload own report photos" on storage.objects for insert to authenticated
with check (bucket_id='report-photos' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "Report photos are publicly viewable" on storage.objects;
create policy "Report photos are publicly viewable" on storage.objects for select to public using (bucket_id='report-photos');
drop policy if exists "Admins can delete report photos" on storage.objects;
create policy "Admins can delete report photos" on storage.objects for delete to authenticated
using (bucket_id='report-photos' and public.is_civicfix_admin());

-- Promote a trusted account to admin after registering it. Replace the email below:
-- update public.profiles p set role='admin'
-- from auth.users u where p.id=u.id and u.email='YOUR_ADMIN_EMAIL';
