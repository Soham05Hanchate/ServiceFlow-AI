import { z } from 'zod';
import { config } from '../config.js';
import { db } from '../database/db.js';

export const intentSchema=z.object({customer_name:z.string().nullable().optional(),service:z.string().nullable().optional(),area:z.string().nullable().optional(),preferred_date:z.string().nullable().optional(),preferred_time:z.string().nullable().optional(),language:z.string().nullable().optional().transform(value=>value||'English'),description:z.string().nullable().optional(),missing_fields:z.array(z.string()).default([])});
const indiaDate=offset=>{const date=new Date(Date.now()+offset*86400000);return new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(date);};
function parseDate(text){
 const value=text.toLowerCase();if(/day after tomorrow|parso|parson/.test(value))return indiaDate(2);if(/tomorrow|kal/.test(value))return indiaDate(1);if(/today|aaj/.test(value))return indiaDate(0);
 const iso=value.match(/\b(20\d{2})-(\d{1,2})-(\d{1,2})\b/);if(iso)return `${iso[1]}-${iso[2].padStart(2,'0')}-${iso[3].padStart(2,'0')}`;
 const dmy=value.match(/\b(\d{1,2})[/-](\d{1,2})(?:[/-](20\d{2}))?\b/);if(dmy)return `${dmy[3]||new Date().getFullYear()}-${dmy[2].padStart(2,'0')}-${dmy[1].padStart(2,'0')}`;
 return null;
}
function demoExtract(message){
 const text=message.toLowerCase();const services=db.prepare('SELECT id,name FROM services WHERE is_active=1').all();
 const service=services.find(s=>{const n=s.name.toLowerCase();return text.includes(n)|| (n==='ac repair'&&/\bac\b|air.?condition/.test(text)) || (n==='electrical repair'&&/electric/.test(text)) || (n==='home cleaning'&&/clean/.test(text)) || (n==='appliance repair'&&/appliance/.test(text)) || (n==='pest control'&&/pest/.test(text));});
 const areas=[...new Set(db.prepare('SELECT service_areas FROM technicians WHERE is_active=1').all().flatMap(x=>JSON.parse(x.service_areas)))];
 const area=areas.find(a=>text.includes(a.toLowerCase()));
 let preferredTime=null; if(/morning|subah/.test(text))preferredTime='morning';else if(/afternoon|dopahar/.test(text))preferredTime='afternoon';else if(/evening|shaam|after\s*4|4\s*(pm|baje)/.test(text))preferredTime='evening';
 const clock=text.match(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/);if(clock&&!preferredTime){let h=Number(clock[1]);if(clock[3]==='pm'&&h<12)h+=12;if(clock[3]==='am'&&h===12)h=0;preferredTime=`${String(h).padStart(2,'0')}:${clock[2]||'00'}`;}
 const customer=message.match(/(?:i am|i'm|this is|name is|my name is|mera naam(?: hai)?)\s+([a-z][a-z .'-]{1,40})/i);
 const cleanedName=customer?.[1]?.split(/\b(?:i need|i want|i'd like|mujhe|tomorrow|kal|aur|and)\b/i)[0].trim().replace(/[.,!?]+$/,'').replace(/\s+(hai|hoon|hu|h)$/i,'');
 const onlyName=message.trim().match(/^([a-z]+(?:\s+[a-z]+)?)$/i);
 const onlyNameValue=onlyName&&!services.some(s=>s.name.toLowerCase()===onlyName[1].toLowerCase())?onlyName[1]:null;
 const date=parseDate(text);
 const known=Boolean(service||area||date||preferredTime||customer||onlyName);
 return {customer_name:cleanedName||onlyNameValue||null,service:service?.name||null,service_id:service?.id||null,area:area||null,preferred_date:date,preferred_time:preferredTime,language:/mujhe|karwana|chahiye|kal|parso|hai\b/i.test(text)?'Hinglish':'English',description:known?message.trim():null};
}
export async function extractIntent(message,previous={}){
 let extracted;
 if(config.demoMode||!config.groqApiKey){const raw=demoExtract(message);const validated=intentSchema.safeParse(raw);extracted=validated.success?{...validated.data,service_id:raw.service_id}:demoExtract(message);}
 else {
  let prompt=`Return only JSON with customer_name, service, area, preferred_date (YYYY-MM-DD), preferred_time (morning, afternoon, evening or HH:MM), language, description, and missing_fields. Use null when absent. Current India date: ${indiaDate(0)}. Services: ${db.prepare('SELECT name FROM services WHERE is_active=1').all().map(x=>x.name).join(', ')}. Areas: ${[...new Set(db.prepare('SELECT service_areas FROM technicians').all().flatMap(x=>JSON.parse(x.service_areas)))].join(', ')}. Customer message: ${message}`;
  let result=null;
  for(let attempt=0;attempt<2;attempt++){
   const response=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{Authorization:`Bearer ${config.groqApiKey}`,'Content-Type':'application/json'},body:JSON.stringify({model:config.groqModel,messages:[{role:'system',content:'Extract booking fields. Return valid JSON only. missing_fields must list absent required fields.'},{role:'user',content:prompt}],temperature:0,response_format:{type:'json_object'}})});
   if(!response.ok){console.error(`Groq request failed with HTTP ${response.status}`);throw Object.assign(new Error('AI intent extraction is unavailable'),{status:502});}
   const body=await response.json();try{result=intentSchema.parse(JSON.parse(body.choices?.[0]?.message?.content||'{}'));break;}catch{prompt+=`\nCorrection attempt ${attempt+1}: previous output did not match the required schema. Return valid JSON with nullable string fields.`;}
  }
  extracted=result||demoExtract(message);
 }
 const merged={...previous};for(const key of ['customer_name','service','area','preferred_date','preferred_time','language','description','service_id'])if(extracted[key])merged[key]=extracted[key];
 if(merged.service&&!merged.service_id){const row=db.prepare('SELECT id FROM services WHERE lower(name)=lower(?)').get(merged.service);if(row)merged.service_id=row.id;}
 merged.missing_fields=missingFields(merged);
 return merged;
}
export function missingFields(data){return ['customer_name','service','area','preferred_date','preferred_time'].filter(k=>!data[k]);}
