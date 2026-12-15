-- Apply once to a dedicated Supabase project with email OTP enabled.
begin;
create table public.learning_spaces (
 owner uuid primary key references auth.users(id) on delete cascade,
 revision bigint not null check (revision > 0),
 payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 1500000)
);
alter table public.learning_spaces enable row level security;
revoke all on public.learning_spaces from anon, authenticated, public;
grant select, insert, update (payload, revision) on public.learning_spaces to authenticated;
create policy "read own workspace" on public.learning_spaces for select to authenticated
 using ((select auth.uid()) = owner);
create policy "create own workspace" on public.learning_spaces for insert to authenticated
 with check ((select auth.uid()) = owner);
create policy "edit own workspace" on public.learning_spaces for update to authenticated
 using ((select auth.uid()) = owner) with check ((select auth.uid()) = owner);
commit;
