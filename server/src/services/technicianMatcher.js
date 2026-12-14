import { db } from '../database/db.js';
import { findAvailableSlots } from './slotEngine.js';

export function matchTechnicians({serviceId,area,date,startTime,excludeBookingId=null}) {
 const slot=findAvailableSlots({serviceId,area,date,preferredTime:startTime,excludeBookingId,limit:100}).find(s=>s.startTime===startTime);
 if(!slot) return [];
 const service=db.prepare('SELECT * FROM services WHERE id=?').get(serviceId);
 const candidates=db.prepare(`SELECT t.*, (SELECT COUNT(*) FROM bookings b WHERE b.technician_id=t.id AND b.appointment_date=? AND b.status IN ('PENDING_APPROVAL','APPROVED','CONFIRMED','RESCHEDULED')) AS workload FROM technicians t JOIN technician_skills ts ON ts.technician_id=t.id WHERE ts.service_id=? AND t.is_active=1`).all(date,serviceId);
 return candidates.filter(t=>JSON.parse(t.service_areas||'[]').some(a=>a.toLowerCase()===String(area).toLowerCase())).map(t=>{
  const sameSlot=findAvailableSlots({serviceId,area,date,preferredTime:startTime,excludeBookingId,limit:100}).some(s=>s.startTime===startTime&&s.technicianId===t.id);
  if(!sameSlot) return null;
  const components={skill:100,location:100,availability:100,rating:Math.max(0,Math.min(100,Math.round(t.rating/5*100))),workload:Math.max(0,100-t.workload*15)};
  const score=Math.round(components.skill*.4+components.location*.25+components.availability*.2+components.rating*.1+components.workload*.05);
  return {technicianId:t.id,name:t.name,rating:t.rating,score,components,explanations:[`Has the required ${service.name} skill.`,`Works in ${area}.`,`Available at ${startTime} on ${date}.`,`Customer rating: ${t.rating.toFixed(1)} / 5.`,`Has ${t.workload} active job(s) that day.`]};
 }).filter(Boolean).sort((a,b)=>b.score-a.score);
}
