// Retired test-only payment flow: no database credentials or writes.
Deno.serve(() => new Response(JSON.stringify({ok:false,error:'Demo payments are no longer available.'}),{
 status:410,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}
}));
