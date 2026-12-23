const cors={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'authorization, x-client-info, apikey, content-type','Access-Control-Allow-Methods':'POST, OPTIONS'};
const headers={...cors,'Content-Type':'application/json','Cache-Control':'no-store'};
const respond=(status,data)=>new Response(JSON.stringify(data),{status,headers});
const maxBytes=64*1024;
const version='one_page_apply_20261118_v2';
async function readJson(req){
  const declared=Number(req.headers.get('content-length'));
  if(Number.isFinite(declared)&&declared>maxBytes)throw new RangeError('Too large');
  if(!req.body)throw new SyntaxError('Missing body');
  const reader=req.body.getReader();let length=0;const chunks=[];
  try{for(;;){const {done,value}=await reader.read();if(done)break;length+=value.byteLength;if(length>maxBytes){await reader.cancel();throw new RangeError('Too large');}chunks.push(value);}}
  finally{reader.releaseLock();}
  const bytes=new Uint8Array(length);let offset=0;for(const part of chunks){bytes.set(part,offset);offset+=part.byteLength;}
  return JSON.parse(new TextDecoder().decode(bytes));
}
export function createAttendeeHandler({validate,submit}){
  return async req=>{
    if(req.method==='OPTIONS')return new Response(null,{status:204,headers:{...cors,'Cache-Control':'no-store'}});
    if(req.method!=='POST')return respond(405,{ok:false,error:'Method not allowed'});
    let input;try{input=await readJson(req);}catch(error){return respond(error instanceof RangeError?413:400,{ok:false,error:error instanceof RangeError?'Application is too large.':'Invalid application request.'});}
    if(input?.form_version!==version)return respond(422,{ok:false,error:'Please refresh the application form and try again.'});
    // Enforce collection ceilings before invoking the schema validator.
    for(const [key,max] of Object.entries({ai_tools:20,mvp_preferences:2,data_sources:9})){
      if(Array.isArray(input[key])&&input[key].length>max)return respond(422,{ok:false,error:'Too many choices selected.'});
    }
    try{
      const parsed=validate(input);
      if(!parsed.success)return respond(422,{ok:false,error:parsed.error?.issues?.[0]?.message||'Invalid registration'});
      const data={...parsed.data,email:parsed.data.email.trim().toLowerCase()};
      const id=await submit(data);
      if(typeof id!=='string'||!/^[0-9a-f-]{36}$/i.test(id))throw new Error('Invalid receipt');
      return respond(200,{ok:true,id,status:'submitted'});
    }catch(error){
      if(error?.code==='22023')return respond(422,{ok:false,error:'One or more selected MVP options are unavailable.'});
      console.error('Attendee submission failed');return respond(500,{ok:false,error:"We couldn't save your application. Please try again."});
    }
  };
}
