-- Run with psql -v ON_ERROR_STOP=1 against the seeded local database.
begin;
set local role authenticated;
select set_config('request.jwt.claim.sub', 'f1000000-0000-4000-8000-000000000001', true);

do $$
begin
  if (select array_agg(trip_number) from public.trips) is distinct from array['BB-T204'] then
    raise exception 'Conductor one should see only BB-T204';
  end if;
  if (select array_agg(stop_name order by stop_order) from public.trip_stops)
      is distinct from array['Colombo', 'Dambulla', 'Batticaloa'] then
    raise exception 'Conductor one should see only the stops on BB-T204';
  end if;
  if (select count(*) from public.trip_assignments) <> 1
      or (select count(*) from public.conductor_profiles) <> 1
      or (select array_agg(registration) from public.buses) is distinct from array['WP NC-4521']
      or (select array_agg(code) from public.routes) is distinct from array['CMB-BCO'] then
    raise exception 'Conductor one can only read their profile, assignment, bus and route';
  end if;
  begin
    update public.trips set status = 'COMPLETED' where trip_number = 'BB-T204';
    raise exception 'Conductor should not be able to update trip status';
  exception when insufficient_privilege then
    null;
  end;
end
$$;

select set_config('request.jwt.claim.sub', 'f1000000-0000-4000-8000-000000000002', true);
do $$
begin
  if (select array_agg(trip_number) from public.trips) is distinct from array['BB-T205']
      or (select array_agg(stop_name order by stop_order) from public.trip_stops)
        is distinct from array['Batticaloa', 'Jaffna'] then
    raise exception 'Conductor two should see only BB-T205 and its stops';
  end if;
end
$$;

select set_config('request.jwt.claim.sub', 'f1000000-0000-4000-8000-000000000003', true);
do $$
begin
  if exists (select 1 from public.trips)
      or exists (select 1 from public.trip_stops)
      or exists (select 1 from public.buses)
      or exists (select 1 from public.routes)
      or exists (select 1 from public.conductor_profiles)
      or exists (select 1 from public.trip_assignments) then
    raise exception 'Unassigned authenticated users should see no Conductor records';
  end if;
end
$$;

set local role anon;
select set_config('request.jwt.claim.sub', '', true);
do $$
begin
  begin
    perform 1 from public.trips;
    raise exception 'Anonymous callers should be denied access to trips';
  exception when insufficient_privilege then
    null;
  end;
end
$$;

rollback;
select 'Conductor trip access checks passed' as result;
