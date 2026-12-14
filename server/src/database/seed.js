import { db, now } from './db.js';

const dateAfterDays=offset=>{const today=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());const date=new Date(`${today}T00:00:00Z`);date.setUTCDate(date.getUTCDate()+offset);return date.toISOString().slice(0,10);};

const services = [
 ['AC Repair','AC servicing and repair',900,500,1500,60], ['Plumbing','Plumbing repairs and installations',650,300,1000,45],
 ['Electrical Repair','Electrical diagnostics and repairs',800,400,1200,60], ['Home Cleaning','Home cleaning service',1500,800,2500,120],
 ['Appliance Repair','Home appliance repair',1100,500,1800,90], ['Pest Control','Residential pest control',1300,700,2000,90]
];
const technicians = [
 ['Rahul Patil','+91 90000 00001',4.8,'09:00','19:00',['Andheri','Juhu'],['AC Repair','Electrical Repair']],
 ['Amit Sharma','+91 90000 00002',4.7,'09:00','18:00',['Bandra','Andheri'],['AC Repair','Plumbing']],
 ['Karan Shah','+91 90000 00003',4.5,'10:00','19:00',['Andheri','Bandra'],['Electrical Repair','Plumbing']],
 ['Neha Desai','+91 90000 00004',4.9,'09:00','17:00',['Juhu','Bandra'],['AC Repair','Home Cleaning']],
 ['Rohan Mehta','+91 90000 00005',4.6,'09:00','19:00',['Bandra','Andheri'],['Plumbing','Home Cleaning']]
];
const seed = db.transaction(() => {
 const addService = db.prepare('INSERT INTO services(name,description,base_price,min_price,max_price,duration_minutes) VALUES(?,?,?,?,?,?) ON CONFLICT(name) DO NOTHING');
 services.forEach(s => addService.run(...s));
 technicians.forEach(t => db.prepare('INSERT INTO technicians(id,name,phone,rating,working_start,working_end,service_areas) VALUES((SELECT id FROM technicians WHERE name=?),?,?,?,?,?,?) ON CONFLICT(name) DO NOTHING').run(t[0],t[0],t[1],t[2],t[3],t[4],JSON.stringify(t[5])));
 const serviceIds = new Map(db.prepare('SELECT id,name FROM services').all().map(x=>[x.name,x.id]));
 const technicianIds = new Map(db.prepare('SELECT id,name FROM technicians').all().map(x=>[x.name,x.id]));
 const skill = db.prepare('INSERT OR IGNORE INTO technician_skills(technician_id,service_id) VALUES(?,?)');
 technicians.forEach(t=>t[6].forEach(name=>skill.run(technicianIds.get(t[0]),serviceIds.get(name))));
 const count = db.prepare('SELECT COUNT(*) n FROM bookings').get().n;
 if (count === 0) {
  const addBooking=db.prepare(`INSERT INTO bookings(customer_name,customer_phone,service_id,area,description,appointment_date,start_time,end_time,technician_id,estimated_min_price,estimated_max_price,status,created_at,updated_at,approved_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const statuses=['PENDING_APPROVAL','CONFIRMED','COMPLETED','PENDING_APPROVAL','CONFIRMED','CANCELLED','APPROVED','COMPLETED','PENDING_APPROVAL','CONFIRMED','PENDING_APPROVAL','REJECTED','CONFIRMED','PENDING_APPROVAL','COMPLETED'];
  for(let i=0;i<15;i++){
   const dayOffset=(i%3)+1, date=dateAfterDays(dayOffset);
   const tech=technicians[i%technicians.length], skillName=tech[6][i%tech[6].length], service=db.prepare('SELECT * FROM services WHERE name=?').get(skillName);
   const startMinutes=9*60+Math.floor(i/3)*120, start=`${String(Math.floor(startMinutes/60)).padStart(2,'0')}:${String(startMinutes%60).padStart(2,'0')}`;
   const endMinutes=startMinutes+service.duration_minutes,end=`${String(Math.floor(endMinutes/60)).padStart(2,'0')}:${String(endMinutes%60).padStart(2,'0')}`;
   const status=statuses[i], created=now();
   addBooking.run(['Priya','Arjun','Meera','Vikram','Ananya'][i%5],`+91 98${String(i).padStart(8,'0')}`,service.id,tech[5][0],`${service.name} request`,date,start,end,technicianIds.get(tech[0]),service.min_price,service.max_price,status,created,created,['CONFIRMED','COMPLETED','APPROVED'].includes(status)?created:null);
  }
 }
 // Make one requested Andheri afternoon period fully reserved for the two AC-eligible technicians.
 const blockedDate=dateAfterDays(2);
 const acService=db.prepare("SELECT * FROM services WHERE name='AC Repair'").get();
 for(const [techName,marker] of [['Rahul Patil','DEMO_FULL_WINDOW_RAHUL'],['Amit Sharma','DEMO_FULL_WINDOW_AMIT']]){
  if(!db.prepare('SELECT id FROM bookings WHERE description=?').get(marker)){
   const created=now();db.prepare(`INSERT INTO bookings(customer_name,service_id,area,description,appointment_date,start_time,end_time,technician_id,estimated_min_price,estimated_max_price,status,created_at,updated_at,approved_at) VALUES(?,?,'Andheri',?,?, '14:00','15:00',?,?,?,'CONFIRMED',?,?,?)`).run(techName,acService.id,marker,blockedDate,technicianIds.get(techName),acService.min_price,acService.max_price,created,created,created);
  }
 }
});
seed();
console.log(JSON.stringify({services:db.prepare('SELECT COUNT(*) n FROM services').get().n,technicians:db.prepare('SELECT COUNT(*) n FROM technicians').get().n,bookings:db.prepare('SELECT COUNT(*) n FROM bookings').get().n}));
