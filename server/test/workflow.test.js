import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const temp=fs.mkdtempSync(path.join(os.tmpdir(),'serviceflow-test-'));
process.env.DATABASE_PATH=path.join(temp,'test.db');
process.env.DEMO_MODE='true';
process.env.ADMIN_DEMO_TOKEN='test-admin';
let db,findAvailableSlots,matchTechnicians,createBooking,updateBookingStatus,getBookingDetails,handleChat,getPriceEstimate;
before(async()=>{
 await import('../src/database/seed.js');
 ({db}=await import('../src/database/db.js'));
 ({findAvailableSlots}=await import('../src/services/slotEngine.js'));
 ({matchTechnicians}=await import('../src/services/technicianMatcher.js'));
 ({createBooking,updateBookingStatus,getBookingDetails}=await import('../src/services/bookingService.js'));
 ({handleChat}=await import('../src/services/chatService.js'));
 ({getPriceEstimate}=await import('../src/services/pricingEngine.js'));
});
after(()=>{db?.close();fs.rmSync(temp,{recursive:true,force:true});});
const dateAt=days=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(Date.now()+days*86400000));

test('database seed is reproducible and contains required sample records',async()=>{
 assert.equal(db.prepare('SELECT COUNT(*) n FROM services').get().n,6);assert.equal(db.prepare('SELECT COUNT(*) n FROM technicians').get().n,5);assert.equal(db.prepare('SELECT COUNT(*) n FROM bookings').get().n,17);
 assert.equal(getPriceEstimate(1).minPrice,500);assert.equal(getPriceEstimate(1).maxPrice,1500);
 const seededBookings=db.prepare('SELECT COUNT(*) n FROM bookings').get().n;await import('../src/database/seed.js?reseed=2');assert.equal(db.prepare('SELECT COUNT(*) n FROM services').get().n,6);assert.equal(db.prepare('SELECT COUNT(*) n FROM bookings').get().n,seededBookings);
});
test('slot engine enforces area and conflicts and matcher gives explainable eligible technicians',()=>{
 const date=dateAt(30);const input={serviceId:1,area:'Andheri',date,preferredTime:'afternoon'};const slots=findAvailableSlots(input);assert.ok(slots.length>0);
 assert.deepEqual(findAvailableSlots({...input,date:dateAt(-1)}),[]);assert.throws(()=>findAvailableSlots({...input,date:'2026-99-99'}),/valid YYYY-MM-DD/);
 const slot=slots[0];const techs=matchTechnicians({serviceId:1,area:'Andheri',date,startTime:slot.startTime});assert.ok(techs.length>0);assert.equal(techs[0].components.skill,100);assert.ok(techs[0].explanations.length>=4);
 db.prepare(`INSERT INTO bookings(customer_name,service_id,area,appointment_date,start_time,end_time,technician_id,estimated_min_price,estimated_max_price,status,created_at,updated_at) VALUES('Conflict Test',1,'Andheri',?,?,?,?,500,1500,'CONFIRMED',datetime('now'),datetime('now'))`).run(date,slot.startTime,slot.endTime,slot.technicianId);
 const after=findAvailableSlots({...input,preferredTime:slot.startTime,limit:10});assert.ok(!after.some(x=>x.technicianId===slot.technicianId&&x.startTime===slot.startTime));
});
test('natural language session moves through explicit selection and pending booking',async()=>{
 const date=dateAt(40),sessionId='test_session_booking';
 const first=await handleChat({sessionId,message:`Need AC repair in Andheri on ${date} afternoon. My name is Test Customer`});
 assert.equal(first.conversationState,'SLOTS_PRESENTED');assert.ok(first.slots.length>0);
 const slot=first.slots[0];const selected=await handleChat({sessionId,message:'',action:'select_slot',selectedSlot:{startTime:slot.startTime,technicianId:slot.technicianId}});
 assert.equal(selected.conversationState,'AWAITING_BOOKING_SUBMISSION');
 const submitted=await handleChat({sessionId,message:'',action:'submit_booking'});assert.equal(submitted.booking.status,'PENDING_APPROVAL');
 const approved=updateBookingStatus(submitted.booking.id,'APPROVED');assert.equal(approved.status,'APPROVED');
 const details=getBookingDetails(submitted.booking.id);assert.equal(details.messages[0].message_type,'confirmation');assert.equal(details.messages[0].approval_status,'DRAFT');
 assert.throws(()=>updateBookingStatus(submitted.booking.id,'CONFIRMED'),/Cannot change/);
 const rejected=(()=>{const b=createBooking({customerName:'Reject Check',serviceId:1,area:'Andheri',date:dateAt(41),startTime:'12:00'});return updateBookingStatus(b.id,'REJECTED');})();assert.equal(rejected.status,'REJECTED');
});
test('Hinglish extraction normalizes service, area, date, time, and name',async()=>{
 const result=await handleChat({sessionId:'hinglish_session',message:'Mujhe AC repair karwana hai. Kal afternoon Andheri mein chahiye. Mera naam Rahul hai.'});
 assert.equal(result.conversationState,'SLOTS_PRESENTED');assert.equal(result.extractedData.customer_name,'Rahul');assert.equal(result.extractedData.service,'AC Repair');assert.equal(result.extractedData.area,'Andheri');assert.equal(result.extractedData.preferred_date,dateAt(1));assert.equal(result.extractedData.preferred_time,'afternoon');assert.equal(result.extractedData.language,'Hinglish');
 assert.deepEqual(result.extractedData.missing_fields,[]);
});
test('assistant asks for required fields that are missing',async()=>{
 const result=await handleChat({sessionId:'missing_fields_session',message:'I need AC repair'});
 assert.equal(result.conversationState,'COLLECTING_INFORMATION');assert.ok(result.reply.toLowerCase().includes('name'));assert.ok(result.extractedData.missing_fields.includes('customer_name'));
});
test('reschedule proposal keeps original appointment until approval',async()=>{
 const originalDate=dateAt(45);const booking=createBooking({customerName:'Reschedule Test',serviceId:1,area:'Andheri',date:originalDate,startTime:'12:00'});
 const {rescheduleBooking,approveReschedule}=await import('../src/services/bookingService.js');
 const nextDate=dateAt(46);const proposal=rescheduleBooking(booking.id,{date:nextDate,startTime:'14:00'});
 assert.equal(proposal.appointment_date,originalDate);assert.equal(proposal.reschedule_date,nextDate);
 const moved=approveReschedule(booking.id);assert.equal(moved.appointment_date,nextDate);assert.equal(moved.start_time,'14:00');assert.equal(moved.status,'RESCHEDULED');
 const draft=db.prepare("SELECT content FROM messages WHERE booking_id=? AND message_type='reschedule'").get(booking.id);assert.match(draft.content,/rescheduled/);assert.match(draft.content,/14:00/);
});
