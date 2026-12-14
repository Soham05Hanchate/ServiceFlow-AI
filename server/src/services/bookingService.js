import { db, logActivity, now } from '../database/db.js';
import { findAvailableSlots } from './slotEngine.js';
import { matchTechnicians } from './technicianMatcher.js';
import { getPriceEstimate } from './pricingEngine.js';

const joinSql=`SELECT b.*, s.name service_name, t.name technician_name FROM bookings b JOIN services s ON s.id=b.service_id JOIN technicians t ON t.id=b.technician_id`;
function getBooking(id){return db.prepare(`${joinSql} WHERE b.id=?`).get(Number(id));}
export function listBookings(filters={}){
 let sql=`${joinSql} WHERE 1=1`, params=[];
 if(filters.status){sql+=' AND b.status=?';params.push(filters.status);}
 if(filters.serviceId){sql+=' AND b.service_id=?';params.push(Number(filters.serviceId));}
 if(filters.date){sql+=' AND b.appointment_date=?';params.push(filters.date);}
 return db.prepare(sql+' ORDER BY b.appointment_date,b.start_time').all(...params);
}
export function createBooking(input){
 let service;try{service=getPriceEstimate(input.serviceId);}catch(error){throw Object.assign(new Error('Service is unavailable'),{status:400});}
 const matches=matchTechnicians({serviceId:service.serviceId,area:input.area,date:input.date,startTime:input.startTime});
 const chosen=input.technicianId?matches.find(t=>t.technicianId===Number(input.technicianId)):matches[0];
 if(!chosen) throw Object.assign(new Error('That appointment is no longer available. Please choose another slot.'),{status:409});
 const end=new Date(`1970-01-01T${input.startTime}:00`);end.setMinutes(end.getMinutes()+service.durationMinutes);
 const endTime=`${String(end.getHours()).padStart(2,'0')}:${String(end.getMinutes()).padStart(2,'0')}`;
 const stamp=now();
 const create=db.transaction(()=>{
  const fresh=matchTechnicians({serviceId:service.serviceId,area:input.area,date:input.date,startTime:input.startTime});
  const current=input.technicianId?fresh.find(t=>t.technicianId===Number(input.technicianId)):fresh[0];
  if(!current) throw Object.assign(new Error('That appointment was just reserved by another request.'),{status:409});
  const result=db.prepare(`INSERT INTO bookings(customer_name,customer_phone,service_id,area,description,appointment_date,start_time,end_time,technician_id,estimated_min_price,estimated_max_price,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,'PENDING_APPROVAL',?,?)`).run(input.customerName,input.customerPhone||null,service.serviceId,input.area,input.description||'',input.date,input.startTime,endTime,current.technicianId,service.minPrice,service.maxPrice,stamp,stamp);
  logActivity('REQUEST_SUBMITTED',`${input.customerName} requested ${service.serviceName} in ${input.area}.`,result.lastInsertRowid);
  return getBooking(result.lastInsertRowid);
 });
 return create();
}
export function updateBookingStatus(id,status){
 const booking=getBooking(id);if(!booking)throw Object.assign(new Error('Booking not found'),{status:404});
 const transitions={approve:['PENDING_APPROVAL'],reject:['PENDING_APPROVAL'],cancel:['PENDING_APPROVAL','APPROVED','CONFIRMED','RESCHEDULED'],complete:['CONFIRMED']};
 const key={APPROVED:'approve',REJECTED:'reject',CANCELLED:'cancel',COMPLETED:'complete'}[status];
 if(!transitions[key]?.includes(booking.status))throw Object.assign(new Error(`Cannot change ${booking.status} to ${status}`),{status:409});
 const stamp=now();
 const tx=db.transaction(()=>{
  db.prepare("UPDATE bookings SET status=?,updated_at=?,approved_at=CASE WHEN ?='APPROVED' THEN ? ELSE approved_at END WHERE id=?").run(status,stamp,status,stamp,id);
  logActivity(status,`Booking ${id} ${status.toLowerCase()}.`,id);
  if(status==='APPROVED') generateMessage(id,'confirmation');
  if(status==='CANCELLED') generateMessage(id,'cancellation');
  return getBooking(id);
 });return tx();
}
function generateMessage(bookingId,type){
 const b=getBooking(bookingId);const date=new Date(`${b.appointment_date}T00:00:00`).toLocaleDateString('en-IN',{day:'numeric',month:'long'});
 const lines={confirmation:`Hello ${b.customer_name},\n\nYour ${b.service_name} booking request has been approved.\n\nDate: ${date}\nTime: ${b.start_time} – ${b.end_time}\nTechnician: ${b.technician_name}\nLocation: ${b.area}\nEstimated price: ₹${b.estimated_min_price}–₹${b.estimated_max_price}\n\nThank you for choosing ServiceFlow AI!`,cancellation:`Hello ${b.customer_name},\n\nYour ${b.service_name} appointment on ${date} at ${b.start_time} has been cancelled. Please contact us if you would like to book another time.`};
 db.prepare('INSERT INTO messages(booking_id,message_type,content,approval_status,created_at) VALUES(?,?,?,\'DRAFT\',?)').run(bookingId,type,lines[type],now());
}
export function rescheduleBooking(id,input){
 const b=getBooking(id);if(!b)throw Object.assign(new Error('Booking not found'),{status:404});
 if(!['CONFIRMED','APPROVED','PENDING_APPROVAL'].includes(b.status))throw Object.assign(new Error('This booking cannot be rescheduled'),{status:409});
 const options=findAvailableSlots({serviceId:b.service_id,area:b.area,date:input.date,preferredTime:input.startTime,excludeBookingId:b.id,limit:100});
 const option=options.find(s=>s.startTime===input.startTime);
 if(!option)throw Object.assign(new Error('Requested reschedule slot is unavailable'),{status:409});
 const end=new Date(`1970-01-01T${option.startTime}:00`);end.setMinutes(end.getMinutes()+option.durationMinutes);const endTime=`${String(end.getHours()).padStart(2,'0')}:${String(end.getMinutes()).padStart(2,'0')}`;
 db.prepare('UPDATE bookings SET reschedule_date=?,reschedule_start_time=?,reschedule_end_time=?,updated_at=? WHERE id=?').run(input.date,option.startTime,endTime,now(),id);
 logActivity('RESCHEDULE_REQUESTED',`Reschedule proposed for ${input.date} at ${option.startTime}; awaiting admin approval.`,id);
 db.prepare('INSERT INTO messages(booking_id,message_type,content,approval_status,created_at) VALUES(?,?,?,?,?)').run(id,'reschedule',`Reschedule proposal: ${input.date} at ${option.startTime}. Please review.`, 'DRAFT',now());
 return getBooking(id);
}
export function approveReschedule(id){
 const b=getBooking(id);if(!b?.reschedule_date)throw Object.assign(new Error('No pending reschedule request'),{status:404});
 const options=findAvailableSlots({serviceId:b.service_id,area:b.area,date:b.reschedule_date,preferredTime:b.reschedule_start_time,excludeBookingId:b.id,limit:100});
 const slot=options.find(s=>s.startTime===b.reschedule_start_time);if(!slot)throw Object.assign(new Error('Proposed slot is no longer available'),{status:409});
 db.prepare(`UPDATE bookings SET appointment_date=reschedule_date,start_time=reschedule_start_time,end_time=reschedule_end_time,technician_id=?,status='RESCHEDULED',reschedule_date=NULL,reschedule_start_time=NULL,reschedule_end_time=NULL,updated_at=? WHERE id=?`).run(slot.technicianId,now(),id);
 logActivity('RESCHEDULED','Administrator approved the new appointment time.',id);
 const moved=getBooking(id);const date=new Date(`${moved.appointment_date}T00:00:00`).toLocaleDateString('en-IN',{day:'numeric',month:'long'});
 db.prepare("UPDATE messages SET content=? WHERE id=(SELECT MAX(id) FROM messages WHERE booking_id=? AND message_type='reschedule')").run(`Hello ${moved.customer_name},\n\nYour ${moved.service_name} appointment has been rescheduled.\n\nDate: ${date}\nTime: ${moved.start_time} – ${moved.end_time}\nTechnician: ${moved.technician_name}\nLocation: ${moved.area}\n\nThank you for choosing ServiceFlow AI!`,id);
 return moved;
}
export function getBookingDetails(id){const booking=getBooking(id);if(!booking)throw Object.assign(new Error('Booking not found'),{status:404});return {...booking,messages:db.prepare('SELECT * FROM messages WHERE booking_id=? ORDER BY id DESC').all(id),activity:db.prepare('SELECT * FROM activity_logs WHERE booking_id=? ORDER BY id DESC').all(id)};}
export function priceList(){return db.prepare('SELECT * FROM services ORDER BY id').all();}
export { getBooking };
