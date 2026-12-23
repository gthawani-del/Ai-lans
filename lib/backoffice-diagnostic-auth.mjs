import {SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY} from './supabase-browser.js';
const fail=(status,error)=>Response.json({error},{status,headers:{'Cache-Control':'private, no-store'}});
// Gate sensitive diagnostics at the data/API boundary, before any costly probes.
export async function requireDiagnosticAdmin(request,fetcher=fetch){
 const auth=request?.headers.get('authorization')||'';
 if(!/^Bearer \S{1,8192}$/i.test(auth))return fail(401,'Authentication required');
 const headers={Authorization:auth,apikey:SUPABASE_PUBLISHABLE_KEY};
 try{
  const userRes=await fetcher(`${SUPABASE_URL}/auth/v1/user`,{headers,cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(!userRes.ok)return fail(401,'Invalid administrator session');
  const user=await userRes.json();
  if(!/^[0-9a-f-]{36}$/i.test(user?.id||''))return fail(401,'Invalid administrator session');
  const url=new URL(`${SUPABASE_URL}/rest/v1/backoffice_users`);
  url.searchParams.set('select','is_active');url.searchParams.set('user_id',`eq.${user.id}`);
  const rowRes=await fetcher(url,{headers,cache:'no-store',signal:AbortSignal.timeout(5000)});
  if(!rowRes.ok)return fail(403,'Back-office access denied');
  const rows=await rowRes.json();
  return Array.isArray(rows)&&rows.length===1&&rows[0].is_active===true?null:fail(403,'Back-office access denied');
 }catch{return fail(503,'Administrator verification unavailable');}
}
