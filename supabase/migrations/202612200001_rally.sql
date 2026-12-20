-- Guests use Supabase anonymous sign-in. Only the function can read the tables.
create schema if not exists rally_private;
revoke all on schema rally_private from public, anon, authenticated;

create table rally_private.library (
 id integer not null,
 lang integer check(lang in (0,1)),
 title text not null,
 cards jsonb not null,
 primary key(id,lang)
);
alter table rally_private.library enable row level security;

create table rally_private.rooms (
 code text primary key default upper(left(replace(gen_random_uuid()::text,'-',''),8)),
 owner_id uuid not null,
 expires timestamptz not null default now()+interval '6 hours',
 mode text not null check(mode in ('opponent','referee')),
 phase text not null default 'lobby',
 version integer not null default 0,
 fixture integer not null default 0,
 candidates integer[],
 selected integer,
 question integer default 0,
 side integer default 0,
 balances integer[] default array[45000,45000],
 started timestamptz,
 results jsonb default '[]'
);
create table rally_private.players (
 room text references rally_private.rooms(code) on delete cascade,
 uid uuid not null,
 seat integer generated always as identity,
 team integer,
 nickname text not null check(length(nickname) between 1 and 24),
 title text check(length(title) between 1 and 32),
 cards jsonb,
 seen timestamptz default now(),
 primary key(room,uid)
);
alter table rally_private.rooms enable row level security;
alter table rally_private.players enable row level security;

create or replace function public.rally_room(
 action text, room_code text default '', payload jsonb default '{}', expected integer default -1
) returns jsonb language plpgsql security definer set search_path = pg_catalog, rally_private as $$
declare
 caller uuid:=auth.uid();
 r rooms%rowtype;
 me players%rowtype;
 host boolean;
 n integer;
 teams integer;
 first_team integer;
 next_team integer;
 active integer;
 judge integer;
 elapsed integer;
 current_ms integer[];
 submitted jsonb;
 card jsonb;
 chosen integer;
 list jsonb;
 pack_title text;
 permitted boolean;
 stamp timestamptz;
begin
 if action is null then raise exception 'Missing action'; end if;
 if caller is null then raise exception 'Sign in required'; end if;
 if action='create' then
  delete from rooms where expires<=now();
  if (select count(*) from rooms where owner_id=caller)>=5 then raise exception 'Room limit reached';end if;
  insert into rooms(owner_id,mode) values(caller,payload->>'mode') returning * into r;
 else
  select * into r from rooms where code=upper(trim(room_code)) and expires>now() for update;
  if not found then raise exception 'Room unavailable';end if;
 end if;
 host:=r.owner_id=caller;
 stamp:=clock_timestamp();
 select * into me from players where room=r.code and uid=caller;
 select count(*) into n from players where room=r.code;
 if action='join' and not host and me.uid is null and r.phase='lobby' and n<6 then
  insert into players(room,uid,nickname) values(r.code,caller,trim(payload->>'name')) returning * into me;
  n:=n+1;
 end if;
 if not host and me.uid is null then raise exception 'Room unavailable';end if;
 if not host and me.seen<stamp-interval '8 seconds' then
  update players set seen=stamp where room=r.code and uid=caller;
 end if;
 if action='close' and host then
  delete from rooms where code=r.code;
  return '{"closed":true}'::jsonb;
 end if;
 if action='submit' and not host and r.phase='lobby' then
  if payload ? 'nominate' then
   select title,(select jsonb_agg(item order by random()) from jsonb_array_elements(cards) as q(item))
   into pack_title,submitted from library where id=(payload->>'nominate')::int and lang=(payload->>'lang')::int;
  else
   submitted:=payload->'cards';
   pack_title:=trim(payload->>'title');
  end if;
  if coalesce(jsonb_array_length(submitted),0) not between 1 and 40
    or nullif(pack_title,'') is null or length(submitted::text)>30000
    or exists(select from jsonb_array_elements(submitted) c where
     jsonb_typeof(c)<>'array' or jsonb_array_length(c)<>2
     or coalesce(length(trim(c->>0)),0) not between 1 and 80
     or coalesce(length(trim(c->>1)),0) not between 1 and 80
     or jsonb_typeof(c->0)<>'string' or jsonb_typeof(c->1)<>'string')
    then raise exception 'Invalid submission';end if;
  update players set cards=submitted,title=pack_title where room=r.code and uid=caller;
 elsif action='remove' and host and r.phase='lobby' then
  delete from players where room=r.code and seat=(payload->>'seat')::int;
 elsif action='lock' and host and r.phase='lobby' then
  if n not in(4,6) or exists(select from players where room=r.code and cards is null) then raise exception 'Waiting for players';end if;
  with seats as (select uid,(row_number() over(order by case when payload->>'shuffle'='yes' then random() else seat::float end)-1)/2 as slot from players where room=r.code)
  update players p set team=s.slot from seats s where p.uid=s.uid and p.room=r.code;
  r.phase:='draw';
 elsif action in ('submit','remove','lock','close') then raise exception 'Action unavailable';
 end if;
 teams:=greatest(2,n/2);
 first_team:=r.fixture%teams;
 next_team:=(first_team+1)%teams;
 active:=case when r.side=0 then first_team else next_team end;
 judge:=case when r.mode='opponent' then case when active=first_team then next_team else first_team end
             when teams=3 then (first_team+2)%teams else -1 end;
 current_ms:=r.balances;
 if r.phase='run' then
  elapsed:=greatest(0,floor(extract(epoch from stamp-r.started)*1000)::integer);
  current_ms[r.side+1]:=greatest(0,r.balances[r.side+1]-elapsed);
  if current_ms[r.side+1]=0 then r.balances:=current_ms;r.phase:='end';action:='read';end if;
 end if;
 if action not in ('read','join','create','submit','remove') and expected is distinct from r.version then raise exception 'Stale turn';end if;
 if action='draw' and host and r.phase='draw' then
  r.candidates:=array(select seat from players where room=r.code order by random() limit 3);
  r.phase:='veto';
 elsif action='veto' and r.phase='veto' and (host or me.team=case when cardinality(r.candidates)=3 then first_team else next_team end) then
  chosen:=(payload->>'seat')::integer;
  if chosen is null or not chosen=any(r.candidates) then raise exception 'Invalid veto';end if;
  r.candidates:=array_remove(r.candidates,chosen);
  if cardinality(r.candidates)=1 then r.selected:=r.candidates[1];r.phase:='ready';end if;
 elsif action='play' and host and r.phase in ('ready','paused') then
  r.phase:='run';r.started:=stamp;
 elsif action='pause' and host and r.phase='run' then
  r.phase:='paused';r.balances:=current_ms;
 elsif action='reveal' and r.mode='opponent' and r.phase='run' and me.team=active then
  r.balances:=current_ms;r.phase:='review';
 elsif action in ('pass','correct','incorrect') then
  permitted:=case when action='pass' then r.phase='run' and (me.team=active or (r.mode='referee' and (me.team=judge or (host and judge=-1))))
   when r.mode='opponent' then r.phase='review' and me.team=judge
   else action='correct' and r.phase='run' and (me.team=judge or (host and judge=-1)) end;
  if permitted is not true then raise exception 'Wrong controller';end if;
  r.balances:=current_ms;
  if action<>'correct' then r.balances[r.side+1]:=greatest(0,r.balances[r.side+1]-3000);end if;
  if r.balances[r.side+1]=0 or r.question+1>=(select jsonb_array_length(cards) from players where room=r.code and seat=r.selected) then r.phase:='end';
  else
   if action='correct' then r.side:=1-r.side; end if;
   r.question:=r.question+1;r.phase:='ready';
  end if;
 elsif action='record' and host and r.phase='end' then
  r.results:=r.results||jsonb_build_array(jsonb_build_object('sides',array[first_team,next_team],'time',r.balances));
  if teams=2 or r.fixture=2 then r.phase:='final';
  else r.fixture:=r.fixture+1;r.phase:='draw';r.selected:=null;r.candidates:=null;r.balances:=array[45000,45000];r.question:=0;r.side:=0;
  end if;
 elsif action not in ('read','join','create','lock','remove','submit') then raise exception 'Action unavailable';
 end if;
 if action not in ('read','join','create','submit','remove') or (r.phase='end' and r.started is not null) then
  r.version:=r.version+1;
  if r.phase<>'run' then r.started:=null;end if;
  update rooms set phase=r.phase,version=r.version,fixture=r.fixture,candidates=r.candidates,selected=r.selected,question=r.question,side=r.side,balances=r.balances,started=r.started,results=r.results where code=r.code;
  current_ms:=r.balances;
 end if;
 if r.phase in ('ready','run','paused','review') then
  select cards->r.question into card from players where room=r.code and seat=r.selected;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('name',nickname,'seat',seat,'team',team,'ready',cards is not null,'online',seen>stamp-interval '30 seconds','title',case when seat=any(r.candidates) then title end) order by seat),'[]') into list from players where room=r.code;
 return jsonb_build_object('code',r.code,'host',host,'players',list,'version',r.version,'phase',r.phase,'mode',r.mode,'seat',me.seat,'team',me.team,
  'sides',array[r.fixture%teams,(r.fixture+1)%teams],'side',r.side,'time',current_ms,'results',r.results,'judge',judge,'choices',r.candidates,
  'clue',case when r.phase in ('run','review') then card->>0 end,
  'answer',case when r.phase='review' or (r.phase='run' and r.mode='referee' and (me.team=judge or (host and judge=-1))) then card->>1 end);
end $$;
revoke all on function public.rally_room(text,text,jsonb,integer) from public, anon;
grant execute on function public.rally_room(text,text,jsonb,integer) to authenticated;
