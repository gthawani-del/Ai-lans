// Run only against a disposable local PGlite instance:
// PGLITE_MODULE=/path/to/node_modules/@electric-sql/pglite node tests/workshop-event-migration.cjs
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {PGlite}=require(process.env.PGLITE_MODULE||'@electric-sql/pglite');
(async()=>{
  const db=new PGlite();
  try{
    await db.exec('create schema cms_private; create table public.cms_page_revisions(document jsonb not null);');
    const write=document=>db.query('insert into public.cms_page_revisions(document) values ($1::jsonb)',[JSON.stringify(document)]);
    await write({homepage:{hero:{availability:'COMING SOON'}}});
    const migration=fs.readFileSync(path.join(__dirname,'../supabase/migrations/20261223074122_homepage_workshop_event_validation.sql'),'utf8');
    await db.exec(migration);
    const good={startDate:'2027-01-30',endDate:'2027-01-31',venueName:'NSCI Club, Mumbai',venueAddress:'Worli, Mumbai, India'};
    await write({homepage:{event:good}});
    for(const event of [null,{}, {...good,startDate:'2027-02-30'}, {...good,endDate:'2027-01-29'}, {...good,endDate:'2027-02-01'}, {...good,endDate:'2027-01-30'}, {...good,venueName:'  '}, {...good,venueAddress:123}]){
      await assert.rejects(write({homepage:{event}}),/cms_homepage_workshop_event_valid/);
    }
    await write({homepage:{hero:{availability:'Legacy'}}});
    await write({version:1,sections:[]});
    console.log('PASS: database constraint rejects 8 malformed events and accepts valid, legacy, and non-homepage revisions');
  }finally{await db.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
