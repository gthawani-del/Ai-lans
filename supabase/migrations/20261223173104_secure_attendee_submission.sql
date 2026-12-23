-- Public callers never get existing attendee identifiers or payment information.
-- Only the Edge service can create a receipt; receipts are not a public lookup API.
create table public.attendee_submission_receipts (
  receipt_id uuid primary key default gen_random_uuid(),
  attendee_id uuid not null references public.attendee_registrations(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.attendee_submission_receipts enable row level security;
revoke all on public.attendee_submission_receipts from public, anon, authenticated;
grant select, insert, delete on public.attendee_submission_receipts to service_role;
create index attendee_submission_receipts_attendee_idx on public.attendee_submission_receipts(attendee_id);

create or replace function public.submit_attendee_application_secure(p_payload jsonb, p_mvp_slugs text[])
returns uuid language plpgsql security invoker set search_path = '' as $$
declare
  v_email text := lower(trim(p_payload->>'email'));
  v_attendee uuid;
  v_receipt uuid;
  v_options uuid[];
  v_new boolean;
  v_workshop constant text := 'ai-lab-mumbai-2026';
begin
  if v_email is null or v_email = '' or (p_payload->>'consent') is distinct from 'true'
     or coalesce(cardinality(p_mvp_slugs),0) not between 1 and 2 then
    raise exception 'Invalid application' using errcode='22023';
  end if;
  select array_agg(o.id order by i.ordinality) into v_options
  from unnest(p_mvp_slugs) with ordinality i(slug,ordinality)
  join public.mvp_options o on o.slug=i.slug and o.is_active;
  if coalesce(cardinality(v_options),0) <> cardinality(p_mvp_slugs)
     or cardinality(v_options) <> (select count(distinct x) from unnest(v_options) x) then
    raise exception 'Invalid MVP options' using errcode='22023';
  end if;

  -- The existing unique index on (workshop_key, lower(email)) serializes races.
  -- Explicit column projection prevents client-controlled state transitions.
  insert into public.attendee_registrations (
    workshop_key,full_name,email,phone,phone_country_code,city,country,age_band,career_role,
    company_organisation,industry,years_experience,functional_area,ai_experience_level,ai_tools,
    other_ai_tool,other_mvp_idea,current_title,business_problem,target_user,data_sources,
    success_outcome,success_detail,attendance_availability,preferred_contact_method,
    representative_data_permission,participation_support,heard_about,form_version,status,
    payment_status,consent,submitted_at,updated_at
  ) select v_workshop,r.full_name,v_email,r.phone,r.phone_country_code,r.city,r.country,nullif(r.age_band,''),r.career_role,
    r.company_organisation,r.industry,r.years_experience,r.functional_area,r.ai_experience_level,coalesce(r.ai_tools,'{}'),
    nullif(r.other_ai_tool,''),nullif(r.other_mvp_idea,''),nullif(r.current_title,''),nullif(r.business_problem,''),nullif(r.target_user,''),coalesce(r.data_sources,'{}'),
    nullif(r.success_outcome,''),nullif(r.success_detail,''),nullif(r.attendance_availability,''),nullif(r.preferred_contact_method,''),
    nullif(r.representative_data_permission,''),nullif(r.participation_support,''),nullif(r.heard_about,''),'one_page_apply_20261118_v2','submitted',
    'not_started',true,now(),now()
  from jsonb_populate_record(null::public.attendee_registrations,p_payload) r
  on conflict (workshop_key,(lower(email))) do nothing returning id into v_attendee;
  v_new := found;
  if v_new then
    insert into public.attendee_mvp_preferences(attendee_id,mvp_option_id,preference_rank)
    select v_attendee,x.id,x.rank::smallint from unnest(v_options) with ordinality x(id,rank);
  else
    select id into strict v_attendee from public.attendee_registrations
      where workshop_key=v_workshop and lower(email)=v_email;
  end if;
  insert into public.attendee_submission_receipts(attendee_id) values (v_attendee) returning receipt_id into v_receipt;
  return v_receipt;
end;
$$;
revoke all on function public.submit_attendee_application_secure(jsonb,text[]) from public,anon,authenticated;
grant execute on function public.submit_attendee_application_secure(jsonb,text[]) to service_role;
