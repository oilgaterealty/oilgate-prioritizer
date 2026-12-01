import type { Block } from './types';
const escape=(s:string)=>s.replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/;/g,'\\;').replace(/,/g,'\\,');
// UTC conversion is explicit: Phoenix is UTC-07 year-round.
const stamp=(date:string,minutes:number)=>new Date(Date.parse(date+'T00:00:00-07:00')+minutes*60000).toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
export function foldLine(line:string){let out='',current='';for(const char of line){if(new TextEncoder().encode(current+char).length>75){out+=current+'\r\n';current=' ';}current+=char;}return out+current;}
export function exportICS(blocks:Block[],generatedAt=new Date()):string {
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Oilgate//Smart Prioritizer//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH','X-WR-CALNAME:Oilgate Realty','X-WR-TIMEZONE:America/Phoenix'];
  const dt=generatedAt.toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
  for(const b of blocks){if(b.end<=b.start)continue;lines.push('BEGIN:VEVENT',`UID:${encodeURIComponent(b.id)}@prioritizer.oilgate`,`DTSTAMP:${dt}`,`DTSTART:${stamp(b.date,b.start)}`,`DTEND:${stamp(b.date,b.end)}`,`SUMMARY:${escape(b.title+(b.parts&&b.parts>1?` · Part ${b.part}/${b.parts}`:''))}`,`CATEGORIES:${b.kind.toUpperCase()}`,'END:VEVENT');}
  return lines.concat('END:VCALENDAR','').map(foldLine).join('\r\n');
}
