-- Pacts, their members and their daily check-ins.
-- Nobody can use the tables directly. The functions in "public" are the only way in.

create table public.pacts (
  id uuid primary key default gen_random_uuid(),
  -- The slug is the secret part of the link, so it must be impossible to guess.
  slug text not null unique default right(replace(gen_random_uuid()::text, '-', ''), 16),
  goal text not null,
  dare text not null,
  start_date date not null,
  creator_id uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);

create table public.members (
  pact_id uuid not null references public.pacts on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  nickname text not null,
  joined_at timestamptz not null default now(),
  primary key (pact_id, user_id)
);

create table public.check_ins (
  pact_id uuid not null,
  user_id uuid not null,
  day date not null,
  primary key (pact_id, user_id, day),
  -- Only members can have check-ins, and these go when the member goes.
  foreign key (pact_id, user_id) references public.members on delete cascade
);

-- Two locks on the tables: no policies means no rows, and no rights means no access at all.
alter table public.pacts enable row level security;
alter table public.members enable row level security;
alter table public.check_ins enable row level security;

revoke all on table public.pacts, public.members, public.check_ins from anon, authenticated;


-- Helpers. No role is given access to this schema, so the API cannot reach it. The functions in
-- "public" can, because "security definer" runs them with the rights of the owner.
create schema private;

create function private.bangkok_day(moment timestamptz) returns date
language sql immutable set search_path = ''
as $$
  select (moment at time zone 'Asia/Bangkok')::date
$$;

create function private.today() returns date
language sql stable set search_path = ''
as $$
  select private.bangkok_day(now())
$$;

-- Trims the text, and raises the given error if it is missing, too long or not safe to show.
create function private.clean_text(value text, max_length int, error text) returns text
language plpgsql immutable set search_path = ''
as $$
declare
  -- Space, tab, line breaks, and wide or invisible spaces. Only the ends are trimmed, because
  -- Burmese text and joined emoji can need invisible characters inside.
  cleaned text := btrim(value, E' \t\n\r\u00A0\u3000\u200B\uFEFF');
  -- Control characters, line breaks, and overrides that could reverse the text around them.
  unsafe text := E'[\u0001-\u001F\u007F-\u009F\u2028-\u202E\u2066-\u2069]';
  -- Everything Unicode treats as a space or as invisible, and the blank Braille character.
  -- This is fine inside a text, but there must be something else to see.
  only_invisible text := E'^[ \u00A0\u00AD\u034F\u061C\u115F\u1160\u1680\u17B4\u17B5\u180B-\u180F'
    || E'\u2000-\u200F\u202F\u205F-\u206F\u2800\u3000\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF0-\uFFF8'
    || E'\U0001BCA0-\U0001BCA3\U0001D173-\U0001D17A\U000E0000-\U000E0FFF]*$';
begin
  if cleaned is null or length(cleaned) > max_length
    or cleaned ~ unsafe or cleaned ~ only_invisible then
    raise exception '%', error;
  end if;
  return cleaned;
end
$$;


-- In the functions below, a name like join_pact.slug means the parameter, not the column.

create function public.create_pact(goal text, dare text, start_date date, nickname text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  new_pact public.pacts;
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;
  if start_date is null or start_date not between private.today() + 1 and private.today() + 30 then
    raise exception 'bad_start_date';
  end if;

  insert into public.pacts (goal, dare, start_date, creator_id)
  values (
    private.clean_text(goal, 60, 'bad_goal'),
    private.clean_text(dare, 80, 'bad_dare'),
    start_date,
    me
  )
  returning * into new_pact;

  insert into public.members (pact_id, user_id, nickname)
  values (new_pact.id, me, private.clean_text(nickname, 24, 'bad_nickname'));

  return new_pact.slug;
exception when foreign_key_violation then
  -- The account was deleted, but its session still works.
  raise exception 'not_signed_in';
end
$$;

create function public.join_pact(slug text, nickname text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  pact public.pacts;
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;

  -- "for update" makes people who join at the same moment take turns, so the count below is right.
  select * into pact from public.pacts p where p.slug = join_pact.slug for update;
  if not found then
    raise exception 'not_found';
  end if;

  -- Joining twice is harmless, even when the pact is full or has started.
  if exists (select from public.members m where m.pact_id = pact.id and m.user_id = me) then
    return;
  end if;

  if private.today() >= pact.start_date then
    raise exception 'closed';
  end if;
  if (select count(*) from public.members m where m.pact_id = pact.id) >= 20 then
    raise exception 'full';
  end if;

  insert into public.members (pact_id, user_id, nickname)
  values (pact.id, me, private.clean_text(nickname, 24, 'bad_nickname'));
exception when foreign_key_violation then
  -- The account was deleted, but its session still works.
  raise exception 'not_signed_in';
end
$$;

create function public.leave_pact(slug text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  pact public.pacts;
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;

  select * into pact from public.pacts p where p.slug = leave_pact.slug;
  if not found then
    raise exception 'not_found';
  end if;
  if private.today() >= pact.start_date then
    raise exception 'closed';
  end if;

  delete from public.members m where m.pact_id = pact.id and m.user_id = me;
end
$$;

-- Saves a check-in for today. It needs no lock: nothing here depends on other check-ins of today,
-- and if two taps arrive together, the primary key lets one in and the other does nothing.
create function public.check_in(slug text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
  today date := private.today();
  pact public.pacts;
  days_finished int;
  my_misses int;
  still_in int;
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;

  select * into pact from public.pacts p where p.slug = check_in.slug;
  if not found then
    raise exception 'not_found';
  end if;
  if not exists (select from public.members m where m.pact_id = pact.id and m.user_id = me) then
    raise exception 'not_member';
  end if;

  days_finished := today - pact.start_date;

  -- Nobody can check in after going out, so misses = days finished - check-ins before today.
  with member_misses as (
    select m.user_id, days_finished - count(c.day) as misses
    from public.members m
    left join public.check_ins c
      on c.pact_id = m.pact_id and c.user_id = m.user_id and c.day < today
    where m.pact_id = pact.id
    group by m.user_id
  )
  select
    max(misses) filter (where user_id = me),
    count(*) filter (where misses < 3)
  into my_misses, still_in
  from member_misses;

  -- Not started, over after day 30, or one or zero members are still in.
  if days_finished not between 0 and 29 or still_in <= 1 then
    raise exception 'not_active';
  end if;
  if my_misses >= 3 then
    raise exception 'out';
  end if;

  insert into public.check_ins (pact_id, user_id, day)
  values (pact.id, me, today)
  on conflict do nothing;
end
$$;

-- Anyone with the link can call this, even signed out. It must never return a user ID.
create function public.get_pact(slug text) returns jsonb
language sql stable security definer set search_path = ''
as $$
  with pact as (
    select * from public.pacts p where p.slug = get_pact.slug
  ),
  numbered_members as (
    select
      m.user_id,
      m.nickname,
      row_number() over (order by m.joined_at, m.user_id) as place
    from public.members m
    join pact on pact.id = m.pact_id
  )
  select jsonb_build_object(
    'slug', pact.slug,
    'goal', pact.goal,
    'dare', pact.dare,
    'startDate', pact.start_date,
    'today', private.today(),
    -- Null if the creator has left or deleted their account.
    'createdBy', (
      select m.place::text from numbered_members m where m.user_id = pact.creator_id
    ),
    'members', (
      -- Signed out, auth.uid() is null. "is not distinct from" then gives false, "=" gives null.
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', m.place::text,
        'nickname', m.nickname,
        'isYou', m.user_id is not distinct from auth.uid()
      ) order by m.place), '[]')
      from numbered_members m
    ),
    'checkIns', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'memberId', m.place::text,
        'day', c.day
      ) order by c.day, m.place), '[]')
      from public.check_ins c
      join numbered_members m on m.user_id = c.user_id
      where c.pact_id = pact.id
    )
  )
  from pact
$$;

create function public.my_pacts() returns jsonb
language plpgsql stable security definer set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not_signed_in';
  end if;

  return (
    select coalesce(jsonb_agg(public.get_pact(p.slug) order by p.created_at desc), '[]')
    from public.pacts p
    join public.members m on m.pact_id = p.id
    where m.user_id = me
  );
end
$$;


-- Postgres lets everyone ("public") run a new function, and Supabase may add its own roles.
-- Take all of that away, then give back only what the app needs.
revoke execute on function
  public.create_pact, public.join_pact, public.leave_pact, public.check_in,
  public.get_pact, public.my_pacts
from public, anon, authenticated;

grant execute on function public.get_pact to anon, authenticated;
grant execute on function
  public.create_pact, public.join_pact, public.leave_pact, public.check_in, public.my_pacts
to authenticated;
