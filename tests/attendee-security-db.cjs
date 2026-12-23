const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {PGlite}=require(process.env.PGLITE_MODULE||'@electric-sql/pglite');
(async()=>{
 const db=new PGlite();
 try{
  await db.exec(`create role anon;create role authenticated;create role service_role bypassrls;
  create table public.attendee_registrations(id uuid not null default gen_random_uuid(),
full_name text not null,
email text not null,
phone text not null,
city text,
age_band text,
career_role text,
company_organisation text,
industry text,
years_experience text,
functional_area text,
ai_experience_level text,
ai_tools text[] not null default '{}'::text[],
other_ai_tool text,
other_mvp_idea text,
status text not null default 'submitted'::text,
consent boolean not null default false,
submitted_at timestamp with time zone,
created_at timestamp with time zone not null default now(),
updated_at timestamp with time zone not null default now(),
country text not null default 'India'::text,
phone_country_code text not null default '+91'::text,
form_version text not null default 'legacy_v1'::text,
application_completed_at timestamp with time zone,
reviewed_at timestamp with time zone,
payment_provider text,
payment_mode text,
payment_status text not null default 'not_started'::text,
payment_amount_paise integer,
payment_currency text,
payment_session_id text,
payment_intent_id text,
payment_reference text,
paid_at timestamp with time zone,
workshop_key text not null default 'ai-lab-mumbai-2026'::text,
state_region text,
state_mapping_status text not null default 'not_mapped'::text,
state_mapping_source text not null default 'reference'::text,
current_title text,
business_problem text,
target_user text,
data_sources text[] not null default '{}'::text[],
success_outcome text,
success_detail text,
attendance_availability text,
preferred_contact_method text,
representative_data_permission text,
participation_support text,
heard_about text,primary key(id));
  create unique index attendee_registrations_workshop_email_lower_uidx on public.attendee_registrations(workshop_key,lower(email));
  create table public.mvp_options(id uuid primary key default gen_random_uuid(),slug text unique,is_active boolean not null default true);
  insert into public.mvp_options(slug) values ('a'),('b');
  create table public.attendee_mvp_preferences(attendee_id uuid references public.attendee_registrations(id) on delete cascade,mvp_option_id uuid references public.mvp_options(id),preference_rank smallint not null,primary key(attendee_id,preference_rank));
  grant select,insert on public.attendee_registrations,public.attendee_mvp_preferences,public.mvp_options to service_role;`);
  const migrationDir=path.join(__dirname,'../supabase/migrations');
  const migration=fs.readdirSync(migrationDir).find(x=>x.endsWith('_secure_attendee_submission.sql'));
  assert.ok(migration,'secure attendee submission migration must exist');
  await db.exec(fs.readFileSync(path.join(migrationDir,migration),'utf8'));
  const privileges=(await db.query(`select has_function_privilege('anon','public.submit_attendee_application_secure(jsonb,text[])','execute') as anon, has_function_privilege('authenticated','public.submit_attendee_application_secure(jsonb,text[])','execute') as auth, has_function_privilege('service_role','public.submit_attendee_application_secure(jsonb,text[])','execute') as service`)).rows[0];
  assert.deepEqual(privileges,{anon:false,auth:false,service:true});
  const payload={full_name:'Synthetic Applicant',email:'one@example.test',phone:'9999999999',country:'India',phone_country_code:'+91',consent:true,ai_tools:[],data_sources:[],other_ai_tool:'',current_title:'',participation_support:'',payment_status:'paid',status:'confirmed',form_version:'one_page_v3'};
  const submit=async(p,opts=['a','b'])=>{await db.exec('set role service_role');try{return (await db.query('select public.submit_attendee_application_secure($1::jsonb,$2::text[]) as receipt',[JSON.stringify(p),opts])).rows[0].receipt;}finally{await db.exec('reset role');}};
  const first=await submit(payload);
  const before=(await db.query('select id,full_name,email,status,payment_status,reviewed_at,other_ai_tool,current_title,participation_support from public.attendee_registrations')).rows;
  assert.equal(before.length,1);assert.equal(before[0].status,'submitted');assert.equal(before[0].payment_status,'not_started');assert.equal(before[0].reviewed_at,null);assert.notEqual(first,before[0].id);assert.equal(before[0].other_ai_tool,null);assert.equal(before[0].current_title,null);assert.equal(before[0].participation_support,null);
  await db.query("update public.attendee_registrations set payment_status='paid',payment_reference='SYNTHETIC' where email='one@example.test'");
  const second=await submit({...payload,email:'ONE@example.test',full_name:'Different person'},['b']);
  assert.notEqual(first,second);
  const after=(await db.query('select full_name,payment_status,payment_reference from public.attendee_registrations')).rows;
  assert.deepEqual(after,[{full_name:'Synthetic Applicant',payment_status:'paid',payment_reference:'SYNTHETIC'}]);
  assert.equal((await db.query('select count(*)::int as n from public.attendee_mvp_preferences')).rows[0].n,2);
  assert.equal((await db.query('select count(*)::int as n from public.attendee_submission_receipts')).rows[0].n,2);
  const wildcard=await submit({...payload,email:'one_%@example.test'},['a']);assert.notEqual(wildcard,first);
  assert.equal((await db.query('select count(*)::int as n from public.attendee_registrations')).rows[0].n,2);
  await assert.rejects(submit({...payload,email:'invalid@example.test'},['missing']));
  assert.equal((await db.query('select count(*)::int as n from public.attendee_registrations')).rows[0].n,2);
  await db.exec(`create function public.test_reject_preference() returns trigger language plpgsql as $$begin if new.preference_rank=2 then raise exception 'simulated preference write failure'; end if; return new;end$$; create trigger test_reject_preference before insert on public.attendee_mvp_preferences for each row execute function public.test_reject_preference();`);
  await assert.rejects(submit({...payload,email:'rollback@example.test'},['a','b']),/simulated preference write failure/);
  assert.equal((await db.query('select count(*)::int as n from public.attendee_registrations')).rows[0].n,2);
  assert.equal((await db.query('select count(*)::int as n from public.attendee_submission_receipts')).rows[0].n,3);
  console.log('PASS: service-only transaction, neutral independent receipts, duplicate and paid record integrity, literal email matching, preference-write rollback');
 } finally{await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
