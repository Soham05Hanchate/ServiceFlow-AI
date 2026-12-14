import { db, now } from '../database/db.js';
import { extractIntent, missingFields } from './intentExtractor.js';
import { findAvailableSlots } from './slotEngine.js';
import { createBooking } from './bookingService.js';
import { getPriceEstimate, formatPriceRange } from './pricingEngine.js';
import { config } from '../config.js';

const getSession=id=>db.prepare('SELECT * FROM conversations WHERE session_id=?').get(id);
const prompts={customer_name:'May I have your name to create the booking request?',service:'What service do you need? For example, AC Repair or Plumbing.',area:'Which service area should we visit?',preferred_date:'What date would you prefer? You can say today, tomorrow, or give a date.',preferred_time:'What time works for you: morning, afternoon, evening, or a specific time?'};
export async function handleChat({sessionId,message,action,selectedSlot}){
 let row=getSession(sessionId);let data=row?JSON.parse(row.extracted_data):{};
 if(action==='select_slot'){
  if(row?.conversation_state!=='SLOTS_PRESENTED')throw Object.assign(new Error('Request available slots before selecting one.'),{status:409});
  const submitted=selectedSlot||{};const valid=findAvailableSlots({serviceId:data.service_id,area:data.area,date:data.preferred_date,preferredTime:submitted.startTime,limit:100}).find(s=>s.startTime===submitted.startTime&&s.technicianId===Number(submitted.technicianId));
  if(!valid)throw Object.assign(new Error('That slot is no longer available. Search again.'),{status:409});
  data.selected_slot=valid;return save('AWAITING_BOOKING_SUBMISSION',data,'Great choice. Review the booking summary and submit your request when you are ready.');
 }
 if(action==='submit_booking'){
  if(row?.conversation_state!=='AWAITING_BOOKING_SUBMISSION'||!data.selected_slot)throw Object.assign(new Error('Select an available slot before submitting.'),{status:409});
  const slot=data.selected_slot;const booking=createBooking({customerName:data.customer_name,serviceId:data.service_id,area:data.area,date:slot.date,startTime:slot.startTime,technicianId:slot.technicianId,description:data.description});
  data.booking_id=booking.id;return save('REQUEST_SUBMITTED',data,`Your request #${booking.id} has been submitted for admin approval.`,booking);
 }
 const intent=await extractIntent(message,data);data=intent;
 const missing=missingFields(data);
 if(missing.length){const fallback=prompts[missing[0]];const reply=await assistantReply(message,data,`Ask for the missing booking detail: ${missing[0]}.`,fallback);return save('COLLECTING_INFORMATION',data,reply);}
 const slots=findAvailableSlots({serviceId:data.service_id,area:data.area,date:data.preferred_date,preferredTime:data.preferred_time});
 if(!slots.length){const fallback='I could not find an available slot for that preference. Please try another time or date.';const reply=await assistantReply(message,data,'Explain that there are no matching slots and ask the customer to try another date or time.',fallback);return save('READY_FOR_SLOTS',data,reply);}
 const estimate=getPriceEstimate(data.service_id);
 const fallback=`I found ${slots.length} available appointment options. ${data.service} is estimated at ${formatPriceRange(estimate)}; final cost may vary after inspection.`;
 const reply=await assistantReply(message,data,`Say that ${slots.length} appointment options are available below and invite the customer to select one. Do not list or invent appointment times; the selectable times are displayed separately in the app. Give the estimate ${formatPriceRange(estimate)} and say the final cost may vary after inspection.`,fallback);
 return save('SLOTS_PRESENTED',data,reply,null,slots);
 function save(state,current,reply,booking=null,slots=null){
  const stamp=now();db.prepare(`INSERT INTO conversations(session_id,conversation_state,extracted_data,language,created_at,updated_at) VALUES(?,?,?,?,?,?) ON CONFLICT(session_id) DO UPDATE SET conversation_state=excluded.conversation_state,extracted_data=excluded.extracted_data,language=excluded.language,updated_at=excluded.updated_at`).run(sessionId,state,JSON.stringify(current),current.language||'English',stamp,stamp);
  return {reply,extractedData:current,conversationState:state,slots,booking};
 }
}

async function assistantReply(customerMessage,data,instruction,fallback){
 if(config.demoMode||!config.groqApiKey)return fallback;
 try{
  const response=await fetch('https://api.groq.com/openai/v1/chat/completions',{method:'POST',headers:{Authorization:`Bearer ${config.groqApiKey}`,'Content-Type':'application/json'},body:JSON.stringify({model:config.groqModel,messages:[{role:'system',content:'You are ServiceFlow, a concise and friendly home-services booking assistant. Reply to the customer in their detected language. Do not invent or change booking details, prices, or availability; only use the supplied instruction and data. Keep the reply to 1–3 short sentences.'},{role:'user',content:JSON.stringify({customerMessage,instruction,bookingDetails:{customer_name:data.customer_name,service:data.service,area:data.area,preferred_date:data.preferred_date,preferred_time:data.preferred_time,language:data.language}})}],temperature:0.4,max_tokens:180})});
  if(!response.ok){console.error(`Groq reply generation failed with HTTP ${response.status}`);return fallback;}
  const body=await response.json();const reply=body.choices?.[0]?.message?.content?.trim();return reply||fallback;
 }catch(error){console.error('Groq reply generation failed; using fallback reply:',error.message);return fallback;}
}
