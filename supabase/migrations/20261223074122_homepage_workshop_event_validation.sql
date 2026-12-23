-- Validate new workshop details at the persistence boundary without changing
-- the existing super-admin RPCs, publication history or legacy revisions.
create or replace function cms_private.valid_homepage_workshop_event(p_document jsonb)
returns boolean
language plpgsql
immutable
set search_path = pg_catalog
as $$
declare
  v_event jsonb := p_document #> '{homepage,event}';
  v_start text;
  v_end text;
begin
  -- Non-homepage and pre-event homepage revisions remain valid, including
  -- when a super admin restores an older revision to a draft.
  if v_event is null then return true; end if;
  if jsonb_typeof(v_event) is distinct from 'object'
     or jsonb_typeof(v_event->'startDate') is distinct from 'string'
     or jsonb_typeof(v_event->'endDate') is distinct from 'string'
     or jsonb_typeof(v_event->'venueName') is distinct from 'string'
     or jsonb_typeof(v_event->'venueAddress') is distinct from 'string' then
    return false;
  end if;
  v_start := v_event->>'startDate';
  v_end := v_event->>'endDate';
  if v_start !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     or v_end !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     or length(btrim(v_event->>'venueName')) not between 1 and 120
     or length(btrim(v_event->>'venueAddress')) not between 1 and 350
     or (v_event->>'venueName') !~ '[^[:space:]]'
     or (v_event->>'venueAddress') !~ '[^[:space:]]' then
    return false;
  end if;
  return v_end::date - v_start::date = 1;
exception
  when invalid_datetime_format or datetime_field_overflow then return false;
end;
$$;

alter table public.cms_page_revisions
  add constraint cms_homepage_workshop_event_valid
  check (cms_private.valid_homepage_workshop_event(document));
