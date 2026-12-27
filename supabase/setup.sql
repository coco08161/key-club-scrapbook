-- KEY CLUB SCRAPBOOK: database setup for Supabase
-- Open your Supabase project, choose SQL Editor, paste this whole file and press Run.
-- It is safe to run again: it never deletes your content, and starter content is only added to empty tables.

-- 1. TABLES ------------------------------------------------------------------

create table if not exists public.site_content (
  key text primary key check (key ~ '^[a-z_]{2,40}$'),
  value jsonb not null check (jsonb_typeof(value) = 'object' and length(value::text) < 60000),
  updated_at timestamptz not null default now()
);

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 120),
  event_date date not null,
  category text not null default 'service' check (category in ('service','fundraiser','school','environment','club')),
  location text not null default '' check (length(location) <= 160),
  description text not null default '' check (length(description) <= 4000),
  purpose text not null default '' check (length(purpose) <= 1000),
  impact text not null default '' check (length(impact) <= 1000),
  photos jsonb not null default '[]' check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 40),
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists events_by_date on public.events (event_date desc);

create table if not exists public.calendar_entries (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) between 1 and 120),
  entry_date date not null,
  start_time time,
  end_time time,
  category text not null default 'meeting' check (category in ('meeting','volunteer','school','fundraiser','deadline','keyclub','district')),
  location text not null default '' check (length(location) <= 160),
  description text not null default '' check (length(description) <= 2000),
  series_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_time is null or (start_time is not null and end_time >= start_time))
);
create index if not exists calendar_by_date on public.calendar_entries (entry_date);

create table if not exists public.officers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 80),
  position text not null check (length(trim(position)) between 1 and 80),
  bio text not null default '' check (length(bio) <= 1200),
  fun_fact text not null default '' check (length(fun_fact) <= 300),
  photo text not null default '' check (length(photo) <= 500),
  sort int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(slug) <= 60),
  title text not null check (length(trim(title)) between 1 and 80),
  subtitle text not null default '' check (length(subtitle) <= 200),
  body text not null default '' check (length(body) <= 12000),
  photos jsonb not null default '[]' check (jsonb_typeof(photos) = 'array' and jsonb_array_length(photos) <= 60),
  in_menu boolean not null default true,
  published boolean not null default true,
  sort int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Who may edit. An account that is not in this table can sign in but cannot change anything.
create table if not exists public.team_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  name text not null default '' check (length(name) <= 80),
  role text not null check (role in ('admin','editor')),
  created_at timestamptz not null default now()
);

create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  role text not null check (role in ('admin','editor')),
  token_hash text not null unique,
  expires_at timestamptz not null default now() + interval '7 days',
  created_at timestamptz not null default now()
);

-- Every change, with the old version kept so mistakes can be undone.
create table if not exists public.change_log (
  id bigint generated always as identity primary key,
  changed_at timestamptz not null default now(),
  who text not null default '',
  action text not null,
  table_name text not null,
  label text not null default '',
  old_row jsonb
);

-- 2. HELPERS -----------------------------------------------------------------
-- These live in a private schema that the website cannot call directly.

create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

create or replace function private.is_editor() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.team_members where user_id = (select auth.uid()));
$$;

create or replace function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.team_members where user_id = (select auth.uid()) and role = 'admin');
$$;

create or replace function private.touch() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

create or replace function private.log_change() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  r jsonb := to_jsonb(case when tg_op = 'DELETE' then old else new end);
begin
  if auth.uid() is null then return null; end if;   -- changes made in the Supabase dashboard are not logged
  if tg_op = 'UPDATE' and to_jsonb(old) - 'updated_at' - 'sort' = to_jsonb(new) - 'updated_at' - 'sort' then return null; end if;
  insert into public.change_log (who, action, table_name, label, old_row)
  values (
    coalesce((select coalesce(nullif(name, ''), email) from public.team_members where user_id = auth.uid()), ''),
    lower(tg_op), tg_table_name, coalesce(r->>'title', r->>'name', r->>'key', ''),
    case when tg_op = 'INSERT' then null else to_jsonb(old) end);
  delete from public.change_log where id < (select max(id) from public.change_log) - 500;
  return null;
end $$;

do $$
declare t text;
begin
  foreach t in array array['site_content','events','calendar_entries','officers','pages'] loop
    execute format('drop trigger if exists touch on public.%I', t);
    execute format('create trigger touch before update on public.%I for each row execute function private.touch()', t);
    execute format('drop trigger if exists log_change on public.%I', t);
    execute format('create trigger log_change after insert or update or delete on public.%I for each row execute function private.log_change()', t);
  end loop;
end $$;

-- 3. PERMISSIONS (row level security) ----------------------------------------

do $$
declare t text;
begin
  foreach t in array array['site_content','events','calendar_entries','officers','pages','team_members','invites','change_log'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;

  -- Visitors read published content. Editors read and change all content.
  foreach t in array array['site_content','events','calendar_entries','officers','pages'] loop
    execute format('grant select on public.%I to anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format('drop policy if exists "visitors read" on public.%I', t);
    execute format('drop policy if exists "editors do everything" on public.%I', t);
    execute format('create policy "visitors read" on public.%I for select to anon, authenticated using (%s)', t,
      case when t in ('events','officers','pages') then 'published' else 'true' end);
    execute format('create policy "editors do everything" on public.%I for all to authenticated using ((select private.is_editor())) with check ((select private.is_editor()))', t);
  end loop;
end $$;

grant select on public.team_members, public.change_log to authenticated;
grant select, delete on public.invites to authenticated;

drop policy if exists "see yourself, admins see the team" on public.team_members;
create policy "see yourself, admins see the team" on public.team_members for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- Everyone on the team may set their own display name, and nothing else about themselves.
grant update (name) on public.team_members to authenticated;
drop policy if exists "change your own name" on public.team_members;
create policy "change your own name" on public.team_members for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "admins see invites" on public.invites;
create policy "admins see invites" on public.invites for select to authenticated using ((select private.is_admin()));
drop policy if exists "admins cancel invites" on public.invites;
create policy "admins cancel invites" on public.invites for delete to authenticated using ((select private.is_admin()));

drop policy if exists "editors see changes" on public.change_log;
create policy "editors see changes" on public.change_log for select to authenticated using ((select private.is_editor()));

-- 4. TEAM ACTIONS ------------------------------------------------------------
-- The dashboard calls these. Each one checks that the person is an administrator.

create or replace function public.create_invite(p_email text, p_role text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_email text := lower(trim(p_email));
  v_token text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not private.is_admin() then raise exception 'Only administrators can invite people.'; end if;
  if v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'That email address does not look right.'; end if;
  if p_role not in ('admin','editor') then raise exception 'Choose administrator or editor.'; end if;
  if exists (select 1 from public.team_members where lower(email) = v_email) then raise exception 'That person is already on the team.'; end if;
  -- An unused account with this email would block the invite, so clear it. It has no access to anything.
  delete from auth.users u where lower(u.email) = v_email and not exists (select 1 from public.team_members m where m.user_id = u.id);
  delete from public.invites where email = v_email or expires_at < now();
  insert into public.invites (email, role, token_hash) values (v_email, p_role, encode(sha256(v_token::bytea), 'hex'));
  return v_token;
end $$;

create or replace function public.accept_invite(p_token text, p_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_invite public.invites; v_email text;
begin
  if auth.uid() is null then raise exception 'Please sign in first.'; end if;
  select lower(email) into v_email from auth.users where id = auth.uid();
  delete from public.invites
    where token_hash = encode(sha256(p_token::bytea), 'hex') and email = v_email and expires_at > now()
    returning * into v_invite;
  if v_invite.id is null then raise exception 'This invite link was already used, has expired, or was made for a different email.'; end if;
  insert into public.team_members (user_id, email, name, role) values (auth.uid(), v_email, left(trim(coalesce(p_name, '')), 80), v_invite.role)
    on conflict (user_id) do update set role = excluded.role;
  return v_invite.role;
end $$;

create or replace function private.keep_one_admin(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.team_members where role = 'admin' for update;
  if not exists (select 1 from public.team_members where role = 'admin' and user_id <> p_user) then
    raise exception 'The site needs at least one administrator. Make someone else an administrator first.';
  end if;
end $$;

create or replace function public.set_member_role(p_user uuid, p_role text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Only administrators can change roles.'; end if;
  if p_role not in ('admin','editor') then raise exception 'Choose administrator or editor.'; end if;
  if p_role = 'editor' then perform private.keep_one_admin(p_user); end if;
  update public.team_members set role = p_role where user_id = p_user;
end $$;

create or replace function public.remove_member(p_user uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then raise exception 'Only administrators can remove people.'; end if;
  perform private.keep_one_admin(p_user);
  delete from public.team_members where user_id = p_user;
  delete from auth.users where id = p_user;
end $$;

-- Used once, from the SQL Editor, to make the very first administrator.
create or replace function private.make_admin(p_email text) returns text
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  select id into v_id from auth.users where lower(email) = lower(trim(p_email));
  if v_id is null then raise exception 'No account uses that email yet. Add it under Authentication, Users first.'; end if;
  insert into public.team_members (user_id, email, role) values (v_id, lower(trim(p_email)), 'admin')
    on conflict (user_id) do update set role = 'admin';
  return p_email || ' is now an administrator.';
end $$;

revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.is_editor(), private.is_admin() to authenticated;
revoke execute on function public.create_invite(text, text), public.accept_invite(text, text), public.set_member_role(uuid, text), public.remove_member(uuid) from public, anon;
grant execute on function public.create_invite(text, text), public.accept_invite(text, text), public.set_member_role(uuid, text), public.remove_member(uuid) to authenticated;

-- 5. PHOTO STORAGE -----------------------------------------------------------
-- Anyone can see photos. Only editors can add or remove them. Images only, 5 MB at most.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = excluded.public, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "editors list photos" on storage.objects;
create policy "editors list photos" on storage.objects for select to authenticated using (bucket_id = 'photos' and (select private.is_editor()));
drop policy if exists "editors add photos" on storage.objects;
create policy "editors add photos" on storage.objects for insert to authenticated with check (bucket_id = 'photos' and (select private.is_editor()));
drop policy if exists "editors remove photos" on storage.objects;
create policy "editors remove photos" on storage.objects for delete to authenticated using (bucket_id = 'photos' and (select private.is_editor()));

-- 6. STARTER CONTENT ---------------------------------------------------------

insert into public.site_content (key, value) values
  ('settings', '{"school":"Barbara Goleman Sr. High School","year":"2026–2027","sample_note":true,"footer":"A student-led service club, part of Key Club International."}'::jsonb || jsonb_build_object('setup_at', now())),
  ('cover', '{"title":"KEY CLUB","welcome_title":"Welcome to our scrapbook!","welcome":"This is where our club keeps its year: the projects we worked on, the people we met and the plans we are making next. Open it up and look around.","button":"Open the Scrapbook","photos":[{"src":"assets/art/team.webp","caption":"the whole crew","alt":"Paper cut-out of five club members standing together"},{"src":"assets/art/cleanup.webp","caption":"beach day!","alt":"Paper cut-out of a beach with a trash bag and a grabber tool"},{"src":"assets/art/food.webp","caption":"food drive","alt":"Paper cut-out of a donation box full of food"}],"focus_title":"What our club is about","focus":[{"title":"Service","text":"We give our time to our homes, our school and our community."},{"title":"Leadership","text":"Students run this club. Members plan projects and lead them."},{"title":"Community","text":"We work beside neighbors, local groups and other Key Clubs."}]}'::jsonb),
  ('about', '{"title":"Who We Are","intro_title":"What is Key Club?","intro":"Key Club International is a service organization led by high school students. It began in 1925 at Sacramento High School in California, with 11 students and the help of a local Kiwanis club.\n\nToday there are Key Clubs in many countries. Each one looks at what its own school and town need, then goes out and helps.","photo":[{"src":"assets/art/team.webp","caption":"service starts with us","alt":"Paper cut-out of five club members standing together"}],"mission_title":"Our mission","mission":"Key Club gives students chances to serve others, build character and learn to lead.","values_title":"What we value","values":[{"title":"Leadership","text":"Step up, make a plan and bring people with you."},{"title":"Character building","text":"Do the right thing, even when it is the harder thing."},{"title":"Caring","text":"Notice what people need and treat them with kindness."},{"title":"Inclusiveness","text":"Everyone who wants to help belongs here."}],"promotes_title":"How Key Club helps us grow","promotes":[{"title":"Leadership","text":"Members run meetings, manage projects and speak up for causes they care about. Officers are elected by students."},{"title":"Service","text":"Members aim for at least 50 hours of service a year for their home, school and community."},{"title":"Community involvement","text":"Projects connect us with food banks, parks, schools, senior centers and our sponsoring Kiwanis club."}],"volunteer_title":"Why volunteering matters","volunteer":"One person picking up trash cleans a small patch of sand. Thirty people clean the whole beach. Volunteering turns small efforts into something a town can feel, and it changes the volunteer too: you learn new skills, meet new people and see your community up close.","expect_title":"What to expect as a member","expect":["Regular meetings with updates, sign-ups and time with friends","Service projects all year, on weekdays and weekends","Service hours you can record for school and applications","Chances to lead a project or run for office","Division and district events with other Key Clubs"],"join_title":"How to get involved","join":[{"title":"Come to a meeting","text":"Any student who wants to serve is welcome. Bring a friend."},{"title":"Fill out the form","text":"Ask an officer or the faculty advisor for the membership form."},{"title":"Pay your dues","text":"Dues keep your membership active for the year. Ask us if cost is a problem."},{"title":"Sign up for a project","text":"Pick one from the calendar and show up ready to help."}]}'::jsonb),
  ('what_we_do', '{"title":"What We Do","intro":"Every project starts with a need we noticed. These are the kinds of work our members take on.","items":[{"title":"Community service projects","text":"Hands-on help for neighbors, parks and local groups.","image":"assets/art/cards.webp"},{"title":"Fundraising initiatives","text":"Bake sales and events that pay for causes we choose together.","image":"assets/art/bake.webp"},{"title":"Environmental cleanups","text":"Clearing litter from beaches, trails and streets.","image":"assets/art/cleanup.webp"},{"title":"School improvement projects","text":"Murals, repairs and fresh paint where our school needs it.","image":"assets/art/paint.webp"},{"title":"Charity events and donation drives","text":"Collecting food, clothes, toys and supplies for families.","image":"assets/art/food.webp"},{"title":"Community outreach","text":"Gardens, reading buddies and visits with senior neighbors.","image":"assets/art/garden.webp"},{"title":"Leadership development","text":"Workshops and real practice running a team.","image":"assets/art/meeting.webp"},{"title":"District and divisional events","text":"Rallies and conventions with Key Clubs from other schools.","image":"assets/art/convention.webp"}]}'::jsonb),
  ('pledge', '{"title":"The Key Club Pledge","lines":["I pledge, on my honor,","to uphold the Objects of Key Club International;","to build my home, school and community;","to serve my nation and world;","and combat all forces which tend to undermine these institutions."],"note":"We say it together at our meetings."}'::jsonb),
  ('chapter', '{"title":"Our Chapter","name":"Barbara Goleman Sr. High School Key Club","meetings":"Add your meeting days and time","room":"Add your room number","advisor":"Add your faculty advisor''s name","kiwanis":"Add your sponsoring Kiwanis club","membership":"Open to every student. Ask an officer for the form and this year''s dues.","email":"","instagram":""}'::jsonb),
  ('events_page', '{"title":"Our Memories","intro":"Every project gets a page. Flip through what we did, why we did it and what changed because of it."}'::jsonb),
  ('calendar_page', '{"title":"Our Schedule","intro":"Tap any day to see what is happening."}'::jsonb),
  ('officers_page', '{"title":"Meet Our Team","intro":"These students plan our projects and run our meetings. Say hi when you see them."}'::jsonb)
on conflict (key) do nothing;

insert into public.events (title, category, location, description, purpose, impact, photos, event_date)
select * from (values
  ('Beach Cleanup', 'environment', 'Add the place', 'We spread out along the shore with bags and grabbers and worked our way back.', 'Keep plastic out of the ocean and make the beach safer for everyone.', 'Add your real numbers here: bags filled, volunteers, hours served.', '[{"src":"assets/art/cleanup.webp","caption":"before the crowd got here","alt":"Paper cut-out of a beach with a trash bag"},{"src":"assets/art/team.webp","caption":"sandy but happy","alt":"Paper cut-out of club members"}]'::jsonb, (date_trunc('month', now()) + interval '-1 month' + interval '13 day')::date),
  ('Fall Food Drive', 'service', 'Add the place', 'Boxes in every hallway, then one long afternoon of sorting cans by date.', 'Help local families have full shelves for the holidays.', 'Add how many items you collected and where they went.', '[{"src":"assets/art/food.webp","caption":"box one of many","alt":"Paper cut-out of a box full of food"}]'::jsonb, (date_trunc('month', now()) + interval '-1 month' + interval '5 day')::date),
  ('Bake Sale for a Cause', 'fundraiser', 'Add the place', 'Members baked, decorated and sold treats during lunch.', 'Raise money for a cause our members voted on.', 'Add the amount you raised and who it helped.', '[{"src":"assets/art/bake.webp","caption":"sold out by noon","alt":"Paper cut-out of cupcakes and a coin jar"},{"src":"assets/art/gifts.webp","caption":"what it paid for","alt":"Paper cut-out of wrapped gifts"}]'::jsonb, (date_trunc('month', now()) + interval '-2 month' + interval '20 day')::date),
  ('Campus Mural Day', 'school', 'Add the place', 'A plain wall, a few buckets of paint and a sketch taped up for reference.', 'Give a forgotten corner of campus some color.', 'Add who uses the space now.', '[{"src":"assets/art/paint.webp","caption":"first coat","alt":"Paper cut-out of a paint bucket and roller"}]'::jsonb, (date_trunc('month', now()) + interval '-3 month' + interval '16 day')::date),
  ('Welcome Back Meeting', 'club', 'Add the room', 'New members, old friends and the first sign-up sheet of the year.', 'Welcome new members and plan the year together.', 'Add how many students joined.', '[{"src":"assets/art/meeting.webp","caption":"so many ideas","alt":"Paper cut-out of a checklist and a megaphone"}]'::jsonb, (date_trunc('month', now()) + interval '-3 month' + interval '8 day')::date),
  ('Garden Build', 'environment', 'Add the place', 'We built raised beds and filled them with flowers for pollinators.', 'Grow something that lasts after we graduate.', 'Add what you planted and who cares for it.', '[{"src":"assets/art/garden.webp","caption":"first blooms","alt":"Paper cut-out of sunflowers in a planter"},{"src":"assets/art/cards.webp","caption":"thank-you notes","alt":"Paper cut-out of letters and a pencil"}]'::jsonb, (date_trunc('month', now()) + interval '-8 month' + interval '11 day')::date)
) as v (title, category, location, description, purpose, impact, photos, event_date)
where not exists (select 1 from public.events);

insert into public.calendar_entries (title, category, start_time, end_time, location, description, entry_date)
select * from (values
  ('Club meeting', 'meeting', '15:00'::time, '16:00'::time, 'Add your room', 'Project updates and sign-ups.', (date_trunc('month', now()) + interval '0 month' + interval '5 day')::date),
  ('Club meeting', 'meeting', '15:00'::time, '16:00'::time, 'Add your room', 'Committee time and planning.', (date_trunc('month', now()) + interval '0 month' + interval '19 day')::date),
  ('Park cleanup', 'volunteer', '09:00'::time, '11:30'::time, 'Add the park', 'Bring water and closed-toe shoes. Gloves and bags are provided.', (date_trunc('month', now()) + interval '0 month' + interval '15 day')::date),
  ('Service hours due', 'deadline', null::time, null::time, '', 'Turn in your hours to the secretary.', (date_trunc('month', now()) + interval '0 month' + interval '26 day')::date),
  ('Bake sale', 'fundraiser', '11:30'::time, '12:30'::time, 'Courtyard', 'Drop off baked goods before first period.', (date_trunc('month', now()) + interval '0 month' + interval '19 day')::date),
  ('Club meeting', 'meeting', '15:00'::time, '16:00'::time, 'Add your room', '', (date_trunc('month', now()) + interval '1 month' + interval '2 day')::date),
  ('School spirit night', 'school', '18:00'::time, '20:00'::time, 'Gym', 'Come help run the welcome table.', (date_trunc('month', now()) + interval '1 month' + interval '9 day')::date),
  ('Division rally', 'district', '10:00'::time, '14:00'::time, 'Add the place', 'Meet Key Clubs from nearby schools.', (date_trunc('month', now()) + interval '1 month' + interval '12 day')::date),
  ('Officer applications open', 'keyclub', null::time, null::time, '', 'Ask an officer what the job is really like.', (date_trunc('month', now()) + interval '1 month' + interval '23 day')::date)
) as v (title, category, start_time, end_time, location, description, entry_date)
where not exists (select 1 from public.calendar_entries);

insert into public.officers (name, position, bio, fun_fact, photo, sort)
select * from (values
  ('First Last', 'President', 'Leads meetings and keeps every project moving. Add a short biography here.', 'Add a fun fact!', 'assets/art/portrait2.webp', 1),
  ('First Last', 'Vice President', 'Works with every committee and steps in for the president. Add a short biography here.', 'Add a fun fact!', 'assets/art/portrait1.webp', 2),
  ('First Last', 'Secretary', 'Keeps attendance, notes and service hours. Add a short biography here.', 'Add a fun fact!', 'assets/art/portrait3.webp', 3),
  ('First Last', 'Treasurer', 'Tracks dues and fundraiser money. Add a short biography here.', 'Add a fun fact!', 'assets/art/portrait4.webp', 4),
  ('First Last', 'Editor', 'Takes the photos and fills this scrapbook. Add a short biography here.', 'Add a fun fact!', 'assets/art/portrait1.webp', 5)
) as v (name, position, bio, fun_fact, photo, sort)
where not exists (select 1 from public.officers);

insert into public.pages (slug, title, subtitle, body, photos, in_menu, sort)
select * from (values
  ('thank-you', 'Thank You Wall', 'The people who make our projects possible', 'Use pages like this for anything that needs its own space: a big project, a convention trip or a thank-you to your seniors.

Editors can add as many pages as they like from the dashboard.', '[{"src":"assets/art/cards.webp","caption":"notes from our neighbors","alt":"Paper cut-out of letters and a pencil"},{"src":"assets/art/gifts.webp","caption":"wrapped with care","alt":"Paper cut-out of wrapped gifts"}]'::jsonb, true, 1)
) as v (slug, title, subtitle, body, photos, in_menu, sort)
where not exists (select 1 from public.pages);

select 'Setup finished. Next: add your account under Authentication, Users, then run  select private.make_admin(''you@example.com'');' as next_step;
