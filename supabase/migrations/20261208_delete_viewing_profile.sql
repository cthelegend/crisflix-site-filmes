-- Run after 20261115_multiple_profiles.sql.
-- Allows authenticated accounts to delete secondary profiles (slots 2 and 3)
-- while keeping direct table DELETE revoked.
begin;

create or replace function public.delete_viewing_profile(
  p_profile_id uuid,
  p_expected_user_id uuid default auth.uid()
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_slot smallint;
begin
  if auth.uid() is null then
    raise exception 'Sessão indisponível.';
  end if;
  if p_expected_user_id is distinct from auth.uid() then
    raise exception 'Sessão alterada. Tente novamente.';
  end if;

  select slot into target_slot
  from public.viewing_profiles
  where id = p_profile_id and user_id = auth.uid();

  if target_slot is null then
    raise exception 'Perfil não encontrado.';
  end if;
  if target_slot = 1 then
    raise exception 'O perfil principal não pode ser excluído.';
  end if;

  delete from public.viewing_profiles
  where id = p_profile_id and user_id = auth.uid() and slot > 1;
end;
$$;

revoke execute on function public.delete_viewing_profile(uuid, uuid) from public, anon;
grant execute on function public.delete_viewing_profile(uuid, uuid) to authenticated;

notify pgrst, 'reload schema';
commit;
