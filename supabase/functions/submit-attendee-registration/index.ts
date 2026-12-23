import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import {createClient} from "jsr:@supabase/supabase-js@2";
import {z} from "npm:zod@3.24.1";
import {getCountries,getCountryCallingCode,isValidPhoneNumber} from "npm:libphonenumber-js@1.11.20";

import {createAttendeeHandler} from "./handler.mjs";
const roles=['CXO / Executive','Founder / Co-founder','Senior Professional','Entrepreneur','Consultant','Other','Founder / business owner','CXO / executive','Senior manager / business leader','Professional / individual contributor','Independent professional'];
const aiTools=['ChatGPT','Claude','Gemini','Copilot','Notion AI','Midjourney','DALL-E','Other'];
const aiLevels=['Beginner','Intermediate','Advanced','Expert','No hands-on experience','I use AI occasionally','I use AI regularly','I build AI workflows or prototypes','Advanced / specialist'];
const industries=['Technology','Financial Services','Professional Services','Retail / Consumer','Healthcare','Manufacturing','Media / Marketing','Education','Real Estate','Hospitality / Travel','Sports / Gaming','Government / Public Sector','Non-profit','Other'];
const functionalAreas=['Leadership / Strategy','Sales / Business Development','Marketing','Finance','Operations','HR / People','Technology / Product','Legal / Compliance','Consulting','Other'];
const experienceRanges=['0–2','3–5','6–10','11–15','15+','16+'];
const allowed=(values:string[])=>z.string().refine(v=>values.includes(v));

const regionNames=new Intl.DisplayNames(['en'],{type:'region'});
const countryByName=new Map<string,string>();
for(const code of getCountries()){
  const name=regionNames.of(code);
  if(name)countryByName.set(name,code);
}
const aliases:Record<string,string>={
  'United States':'US','United Kingdom':'GB','Russia':'RU','South Korea':'KR','North Korea':'KP','Taiwan':'TW','Vietnam':'VN','Laos':'LA','Moldova':'MD','Bolivia':'BO','Venezuela':'VE','Tanzania':'TZ','Palestine':'PS','Brunei':'BN','Micronesia':'FM','Syria':'SY','Iran':'IR','Ivory Coast':'CI','Czechia':'CZ'
};
function countryCodeFor(name:string){return countryByName.get(name)||aliases[name]||null;}
function digitsOnly(value:string){return value.replace(/\D/g,'');}
function normaliseDial(value:string){const d=digitsOnly(value);return d?`+${d}`:'';}

const schema=z.object({
 full_name:z.string().trim().min(2,"Name is required").max(120),
 email:z.string().trim().email("Enter a valid email").max(254),
 phone:z.string().trim().min(4,"Enter a valid phone number").max(32),
 phone_country_code:z.string().trim().regex(/^\+?[0-9]{1,4}$/,"Invalid phone country code"),
 city:z.string().trim().min(2,"City is required").max(120),
 country:z.string().trim().min(2).max(120),
 age_band:z.string().trim().max(40).optional().nullable(),
 career_role:allowed(roles),
 company_organisation:z.string().trim().min(1,"Company / organisation is required").max(160),
 industry:allowed(industries),
 years_experience:allowed(experienceRanges),
 functional_area:allowed(functionalAreas),
 ai_experience_level:allowed(aiLevels),
 ai_tools:z.array(allowed(aiTools)).max(20).default([]).refine(v=>new Set(v).size===v.length,"AI tools must be unique"),
 other_ai_tool:z.string().trim().max(120).optional().nullable(),
 mvp_preferences:z.array(z.string().trim().min(1).max(100)).min(1).max(2).refine(v=>new Set(v).size===v.length,"MVP preferences must be unique"),
 other_mvp_idea:z.string().trim().max(300).optional().nullable(),
 current_title:z.string().trim().max(100).optional().nullable(),
 business_problem:z.string().trim().max(700).optional().nullable(),
 target_user:z.string().trim().max(90).optional().nullable(),
 data_sources:z.array(z.string().trim().max(90)).max(9).optional().default([]),
 success_outcome:z.string().trim().max(90).optional().nullable(),
 success_detail:z.string().trim().max(300).optional().nullable(),
 attendance_availability:z.string().trim().max(100).optional().nullable(),
 preferred_contact_method:z.string().trim().max(30).optional().nullable(),
 representative_data_permission:z.string().trim().max(120).optional().nullable(),
 participation_support:z.string().trim().max(300).optional().nullable(),
 heard_about:z.string().trim().max(80).optional().nullable(),
 consent:z.literal(true),
 form_version:z.string().trim().max(40).optional(),
 _website:z.string().max(0).optional()
}).superRefine((d,ctx)=>{
 const countryCode=countryCodeFor(d.country);
 if(!countryCode){ctx.addIssue({code:z.ZodIssueCode.custom,path:['country'],message:'Select a valid country'});return;}
 const expectedDial=`+${getCountryCallingCode(countryCode as any)}`;
 if(normaliseDial(d.phone_country_code)!==expectedDial)ctx.addIssue({code:z.ZodIssueCode.custom,path:['phone_country_code'],message:`Use ${expectedDial} for ${d.country}`});
 const phone=digitsOnly(d.phone);
 if(countryCode==='IN'){
   if(!/^[6-9]\d{9}$/.test(phone))ctx.addIssue({code:z.ZodIssueCode.custom,path:['phone'],message:'Enter a valid 10-digit Indian mobile number'});
 }else{
   try{if(!isValidPhoneNumber(phone,countryCode as any))ctx.addIssue({code:z.ZodIssueCode.custom,path:['phone'],message:`Enter a valid ${d.country} phone number`});}
   catch{ctx.addIssue({code:z.ZodIssueCode.custom,path:['phone'],message:`Enter a valid ${d.country} phone number`});}
 }
 if(d.form_version==='one_page_apply_20261118_v2'){
   const methods=['Email','Phone call','WhatsApp'];
   const permission=['Yes, I have permission to use representative or anonymised data','I can use sample or synthetic data instead','Not sure yet; I need guidance'];
   const discovery=['Friend or colleague','LinkedIn','Instagram','WhatsApp group','Website / search','Other'];
   if(!methods.includes(d.preferred_contact_method||''))ctx.addIssue({code:z.ZodIssueCode.custom,path:['preferred_contact_method'],message:'Select your preferred contact method'});
   if(!permission.includes(d.representative_data_permission||''))ctx.addIssue({code:z.ZodIssueCode.custom,path:['representative_data_permission'],message:'Select what sample data you can use'});
   if(d.heard_about&&!discovery.includes(d.heard_about))ctx.addIssue({code:z.ZodIssueCode.custom,path:['heard_about'],message:'Choose a valid discovery source'});
 }
 if(d.form_version==='one_page_apply_20261118'||d.form_version==='one_page_apply_20261118_v2'){
   const targetUsers=['Sales team','Finance team','HR team','Operations team','Marketing team','Customers','Senior management','Other','Not sure yet'];
   const dataSources=['Excel / spreadsheets','PDFs','Email','CRM','Website','Internal documents','Accounting / finance data','Other','Not sure yet'];
   const outcomes=['Save time','Reduce manual work','Reduce errors','Improve response speed','Improve visibility','Increase sales','Other'];
   const attendance=['Yes, I can attend both days','I need the dates before confirming','I need travel support','No, I cannot attend both days'];
   if((d.business_problem||'').length<15)ctx.addIssue({code:z.ZodIssueCode.custom,path:['business_problem'],message:'Describe the business problem in at least 15 characters'});
   if(!targetUsers.includes(d.target_user||''))ctx.addIssue({code:z.ZodIssueCode.custom,path:['target_user'],message:'Select the intended user'});
   if(!d.data_sources.length||new Set(d.data_sources).size!==d.data_sources.length||d.data_sources.some(s=>!dataSources.includes(s))||(d.data_sources.includes('Not sure yet')&&d.data_sources.length>1))ctx.addIssue({code:z.ZodIssueCode.custom,path:['data_sources'],message:'Choose valid information sources, or Not sure yet'});
   if(!outcomes.includes(d.success_outcome||''))ctx.addIssue({code:z.ZodIssueCode.custom,path:['success_outcome'],message:'Choose the desired outcome'});
   if(!attendance.includes(d.attendance_availability||''))ctx.addIssue({code:z.ZodIssueCode.custom,path:['attendance_availability'],message:'Confirm two-day workshop availability'});
 }
 if(d.form_version?.startsWith('one_page')){
  if(d.ai_tools.includes('Other')&&!d.other_ai_tool?.trim())ctx.addIssue({code:z.ZodIssueCode.custom,path:['other_ai_tool'],message:'Tell us which other AI tool you use'});
  if(d.mvp_preferences.includes('something-else')&&(!d.other_mvp_idea||d.other_mvp_idea.trim().length<5))ctx.addIssue({code:z.ZodIssueCode.custom,path:['other_mvp_idea'],message:'Briefly describe what you would like to build'});
 }
});

Deno.serve(createAttendeeHandler({
 validate: (input: unknown) => schema.safeParse(input),
 submit: async (b: z.infer<typeof schema>) => {
  const s=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const {mvp_preferences,...payload}=b;
  const {data,error}=await s.rpc('submit_attendee_application_secure',{
   p_payload:{...payload,phone:digitsOnly(b.phone),phone_country_code:normaliseDial(b.phone_country_code)},
   p_mvp_slugs:mvp_preferences,
  });
  if(error)throw error;
  return data;
 },
}));
