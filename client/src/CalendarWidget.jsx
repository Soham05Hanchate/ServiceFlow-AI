import FullCalendar from '@fullcalendar/react';
import dayGridPlugin from '@fullcalendar/daygrid';
import timeGridPlugin from '@fullcalendar/timegrid';
import interactionPlugin from '@fullcalendar/interaction';

export default function CalendarWidget({events,onEventClick}){
 const styledEvents=events.map(e=>({...e,backgroundColor:e.status==='CONFIRMED'?'#e6f5ed':e.status==='PENDING_APPROVAL'?'#fff4dc':e.status==='COMPLETED'?'#eaf1f8':e.status==='OPEN'?'#f0efff':'#fcebea',borderColor:'transparent',textColor:e.status==='CONFIRMED'?'#21734d':e.status==='PENDING_APPROVAL'?'#8b651b':e.status==='OPEN'?'#5b58a7':'#39566f'}));
 return <FullCalendar plugins={[dayGridPlugin,timeGridPlugin,interactionPlugin]} initialView="dayGridMonth" headerToolbar={{left:'prev,next today',center:'title',right:'dayGridMonth,timeGridWeek,timeGridDay'}} events={styledEvents} eventClick={onEventClick} height="auto"/>;
}
