-- Run only in a fresh disposable CI database with psql -v ON_ERROR_STOP=1
create role anon;
create role authenticated;
create schema auth;
create table auth.users (id uuid primary key);
insert into auth.users values ('11111111-1111-1111-1111-111111111111'), ('22222222-2222-2222-2222-222222222222');
create function auth.uid() returns uuid language sql stable as $$
 select current_setting('test.user_id')::uuid
$$;
grant usage on schema auth to authenticated;
\ir ../supabase/learning_spaces.sql
set role authenticated;
set test.user_id='11111111-1111-1111-1111-111111111111';
insert into public.learning_spaces(owner,revision,payload)
 values (auth.uid(),1,'{"draft":1}');
do $$
begin
 if (select count(*) from public.learning_spaces) <> 1 then raise exception 'Owner cannot read'; end if;
 update public.learning_spaces set revision=2,payload='{}' where owner=auth.uid() and revision=1;
 if not found then raise exception 'Owner cannot update'; end if;
end $$;
set test.user_id='22222222-2222-2222-2222-222222222222';
do $$
begin
 if exists(select 1 from public.learning_spaces) then raise exception 'Cross-user read'; end if;
 update public.learning_spaces set revision=3;
 if found then raise exception 'Cross-user update'; end if;
 begin
  insert into public.learning_spaces(owner,revision,payload)
   values ('11111111-1111-1111-1111-111111111111',1,'{}');
  raise exception 'Forged insert';
 exception when insufficient_privilege then null;
 end;
 if has_table_privilege('anon','public.learning_spaces','select') then raise exception 'Anonymous read'; end if;
end $$;
