import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';

test('ending the administrator session removes the legacy private data cache but preserves navigation preferences',async()=>{
 const prev={window:globalThis.window,localStorage:globalThis.localStorage,sessionStorage:globalThis.sessionStorage};
 const storage=values=>({getItem:key=>values.get(key)??null,removeItem:key=>values.delete(key)});
 const persistent=new Map([['ai_lab_bo_session_start','1'],['ai_lab_bo_last_activity','1']]);
 const tab=new Map([['ai-lab-admin-data','synthetic private record'],['ai-lab-admin-nav','Attendees']]);
 Object.assign(globalThis,{window:{},localStorage:storage(persistent),sessionStorage:storage(tab)});
 try{
  const {endAdminSession}=await import('../lib/backoffice-session.js');let signedOut=false;
  await endAdminSession({auth:{signOut:async()=>{signedOut=true}}});
  assert.equal(signedOut,true);assert.equal(tab.has('ai-lab-admin-data'),false);assert.equal(tab.get('ai-lab-admin-nav'),'Attendees');
 }finally{for(const [key,value] of Object.entries(prev)){if(value===undefined)delete globalThis[key];else globalThis[key]=value;}}
});

test('site-wide headers block external framing and content sniffing without restricting map/video frames',async()=>{
 const configUrl=new URL('../next.config.mjs',import.meta.url);assert.ok(existsSync(configUrl),'Next security headers missing');
 const config=(await import(configUrl)).default;const rules=await config.headers();
 const all=rules.find(x=>x.source==='/:path*');assert.ok(all);
 const headers=Object.fromEntries(all.headers.map(x=>[x.key.toLowerCase(),x.value]));
 assert.equal(headers['x-frame-options'],'SAMEORIGIN');
 assert.equal(headers['x-content-type-options'],'nosniff');
 assert.equal(headers['referrer-policy'],'strict-origin-when-cross-origin');
 assert.match(headers['content-security-policy'],/frame-ancestors 'self'/);
 assert.match(headers['content-security-policy'],/object-src 'none'/);
 assert.equal(config.poweredByHeader,false);
});

test('public diagnostics fail closed without making any upstream probe',async()=>{
 const {GET:health}=await import('../app/api/system-health/route.js');
 const {GET:diagnostic}=await import('../app/api/supabase-diagnostic/route.js');
 const original=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;return new Response('',{status:503})};
 try{for(const handler of [health,diagnostic]){
  const result=await handler(new Request('https://weareailabs.example/api/health'));
  assert.equal(result.status,401);assert.equal(calls,0);
 }}finally{globalThis.fetch=original;}
});
