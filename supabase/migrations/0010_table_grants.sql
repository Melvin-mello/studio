-- Table privileges for API roles. Row level security policies still decide
-- which rows each user can see or change. Without these, queries fail with
-- "permission denied for table ...".

grant select, insert, update, delete on public.projects   to authenticated;
grant select, insert, update, delete on public.brand_kits to authenticated;
grant select, insert, update, delete on public.batch_jobs to authenticated;
grant select on public.credit_ledger to authenticated;
grant select on public.profiles      to authenticated;

grant all on public.projects, public.brand_kits, public.batch_jobs,
             public.credit_ledger, public.profiles to service_role;

do $$
begin
  if to_regclass('public.auth_activity_logs') is not null then
    grant select, insert on public.auth_activity_logs to authenticated;
    grant all on public.auth_activity_logs to service_role;
  end if;
end $$;
