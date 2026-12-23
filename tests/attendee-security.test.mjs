import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
const load=async path=>{assert.ok(existsSync(new URL(path,import.meta.url)),`Missing security implementation: ${path}`);return import(path);};
const makeRequest=(body,method='POST')=>new Request('https://example.invalid/submit',{method,...(method==='POST'?{body:JSON.stringify(body),headers:{'Content-Type':'application/json'}}:{})});
const valid={email:' Applicant@example.test ',full_name:'Synthetic Applicant',form_version:'one_page_apply_20261118_v2',consent:true,mvp_preferences:['test-option']};
const receipt='a70edca1-e449-41c4-b33e-fd2eecd84480';
const dependencies=(calls)=>({validate:input=>({success:true,data:input}),submit:async (data)=>{calls.push(data);return receipt;}});

test('valid application returns only an opaque receipt and never existing payment state',async()=>{
  const {createAttendeeHandler}=await load('../supabase/functions/submit-attendee-registration/handler.mjs');
  const calls=[];const handler=createAttendeeHandler(dependencies(calls));
  const result=await handler(makeRequest(valid));assert.equal(result.status,200);
  assert.deepEqual(await result.json(),{ok:true,id:receipt,status:'submitted'});
  assert.equal(result.headers.get('cache-control'),'no-store');assert.equal(calls.length,1);
  assert.equal(calls[0].email,'applicant@example.test');
});
test('legacy payment form version is rejected before any privileged submission',async()=>{
  const {createAttendeeHandler}=await load('../supabase/functions/submit-attendee-registration/handler.mjs');
  const calls=[];const handler=createAttendeeHandler(dependencies(calls));
  const result=await handler(makeRequest({...valid,form_version:'one_page_v3',payment_status:'paid'}));
  assert.equal(result.status,422);assert.equal(calls.length,0);
});
test('oversized and malformed bodies never reach validation or privileged submission',async()=>{
  const {createAttendeeHandler}=await load('../supabase/functions/submit-attendee-registration/handler.mjs');
  let validated=0;const calls=[];const handler=createAttendeeHandler({...dependencies(calls),validate:()=>{validated++;return {success:true,data:valid}}});
  assert.equal((await handler(makeRequest({...valid,padding:'x'.repeat(70000)}))).status,413);
  assert.equal((await handler(new Request('https://example.invalid/',{method:'POST',body:'{' }))).status,400);
  assert.equal(validated,0);assert.equal(calls.length,0);
});
test('both obsolete payment endpoints are permanently disabled without any privileged calls',async()=>{
  const old=globalThis.Deno;try{
    for(const slug of ['create-demo-stripe-session','complete-demo-stripe-payment']){
      let handler;globalThis.Deno={serve:fn=>{handler=fn}};
      await load(`../supabase/functions/${slug}/index.ts`);
      const response=await handler(makeRequest({attendee_id:receipt,email:'applicant@example.test',session_id:'synthetic-session'}));
      assert.equal(response.status,410);assert.equal((await response.json()).ok,false);
    }
  }finally{globalThis.Deno=old;}
});

test('oversized declared collections are rejected before Zod allocates validation issues',async()=>{
 const {createAttendeeHandler}=await load('../supabase/functions/submit-attendee-registration/handler.mjs');
 let validated=0;const calls=[];const handler=createAttendeeHandler({...dependencies(calls),validate:()=>{validated++;return {success:true,data:valid}}});
 const response=await handler(makeRequest({...valid,ai_tools:Array(21).fill('Other')}));
 assert.equal(response.status,422);assert.equal(validated,0);assert.equal(calls.length,0);
});
