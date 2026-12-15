create or replace function public.spend_credits(
  p_user_id uuid,
  p_amount integer,
  p_reason text
)
returns boolean
language plpgsql
security definer set search_path = public
as $$
declare
  remaining integer;
begin
  if p_amount is null or p_amount <= 0 then
    raise exception 'p_amount must be a positive integer';
  end if;

  update public.profiles
     set credits = credits - p_amount
   where id = p_user_id
     and credits >= p_amount
  returning credits into remaining;

  if not found then
    return false;
  end if;

  insert into public.credit_ledger (user_id, amount, reason)
  values (p_user_id, -p_amount, p_reason);

  return true;
end;
$$;

revoke execute on function public.spend_credits(uuid, integer, text) from public, anon, authenticated;
grant execute on function public.spend_credits(uuid, integer, text) to service_role;
