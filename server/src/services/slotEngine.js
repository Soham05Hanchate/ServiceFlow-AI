import { db } from '../database/db.js';

const ranges = { morning:[9*60,12*60], afternoon:[12*60,16*60], evening:[16*60,19*60] };
const toMinutes = value => { const [h,m]=String(value).split(':').map(Number); return h*60+m; };
const toTime = value => `${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`;
export function findAvailableSlots({serviceId,area,date,preferredTime='any',excludeBookingId=null,limit=3}) {
 const parsedDate=new Date(`${date}T00:00:00Z`);
 if(!/^\d{4}-\d{2}-\d{2}$/.test(String(date||''))||Number.isNaN(parsedDate.valueOf())||parsedDate.toISOString().slice(0,10)!==date)throw Object.assign(new Error('Date must be a valid YYYY-MM-DD value'),{status:400});
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
 if(date<today)return [];
 const service=db.prepare('SELECT * FROM services WHERE id=? AND is_active=1').get(Number(serviceId));
 if(!service) throw Object.assign(new Error('Service not found or inactive'),{status:404});
 const technicians=db.prepare(`SELECT t.*, GROUP_CONCAT(ts.service_id) AS skills FROM technicians t JOIN technician_skills ts ON ts.technician_id=t.id WHERE t.is_active=1 AND ts.service_id=? GROUP BY t.id`).all(service.id);
 const activeBookings=db.prepare(`SELECT * FROM bookings WHERE appointment_date=? AND status IN ('PENDING_APPROVAL','APPROVED','CONFIRMED','RESCHEDULED') AND id != COALESCE(?, -1)`).all(date,excludeBookingId);
 let lower=9*60, upper=19*60;
 let specificTime=null;
 const pref=String(preferredTime||'any').toLowerCase();
 if(ranges[pref]) [lower,upper]=ranges[pref];
 else if(/^\d{1,2}:\d{2}$/.test(pref)){specificTime=toMinutes(pref);lower=specificTime;upper=specificTime+service.duration_minutes;}
 else if(/after\s*4|4\s*(pm|baje)/i.test(pref)){lower=16*60;upper=19*60;}
 const options=[];
 for(const tech of technicians){
  const areas=JSON.parse(tech.service_areas||'[]');
  const exactArea=areas.some(a=>a.toLowerCase()===String(area).toLowerCase());
  if(!exactArea) continue;
  const startBound=toMinutes(tech.working_start),endBound=toMinutes(tech.working_end);
  const startAt=Math.max(lower,startBound), endAt=Math.min(upper,endBound);
  for(let start=specificTime??Math.ceil(startAt/30)*30;start+service.duration_minutes<=endAt;start+=specificTime?service.duration_minutes+1:30){
   const end=start+service.duration_minutes;
   const conflict=activeBookings.some(b=>b.technician_id===tech.id && toMinutes(b.start_time)<end && toMinutes(b.end_time)>start);
   if(!conflict) options.push({date,startTime:toTime(start),endTime:toTime(end),technicianId:tech.id,technicianName:tech.name,technicianRating:tech.rating,serviceId:service.id,serviceName:service.name,area,estimatedMinPrice:service.min_price,estimatedMaxPrice:service.max_price,durationMinutes:service.duration_minutes});
  }
 }
 options.sort((a,b)=>a.startTime.localeCompare(b.startTime)||b.technicianRating-a.technicianRating);
 // Keep different times where possible; include up to two technician choices only if needed.
 const picked=[]; const times=new Set();
 for(const option of options){if(!times.has(option.startTime)){picked.push(option);times.add(option.startTime);} if(picked.length>=limit) break;}
 return picked;
}
export { toMinutes, toTime };
