-- Add display name to profiles (shown in app header)

alter table public.profiles
  add column if not exists display_name text not null default '';

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    coalesce(trim(new.raw_user_meta_data->>'display_name'), '')
  );
  return new;
end;
$$;
