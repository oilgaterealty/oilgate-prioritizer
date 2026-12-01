import type { Block, Config, Plan, SolveOptions, Task } from './types';
import { estimate, splitMinutes } from './estimator';
import { addDays, minute, nextWorkday, validDate, weekday } from './time';
import { gymSessions } from './sunshinesGymData';
import { validateConfig } from './validation';
const overlaps=(a:Pick<Block,'start'|'end'>,b:Pick<Block,'start'|'end'>)=>a.start<b.end&&a.end>b.start;
export function solve(tasks:Task[],config:Config,options:SolveOptions):Plan {
  const c=validateConfig(config); if(!validDate(options.startDate))throw new Error('Invalid start date');
  const days=options.days??7;if(!Number.isInteger(days)||days<1||days>90)throw new Error('Horizon must be 1–90 days');
  const blocks:Block[]=[]; const capacityWarnings:Plan['capacityWarnings']=[];
  const dates=Array.from({length:days},(_,i)=>addDays(options.startDate,i));
  const ref=options.referenceNow; if(ref&&(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(ref)||!validDate(ref.slice(0,10))))throw new Error('referenceNow must be Phoenix YYYY-MM-DDTHH:mm');
  const nowDate=ref?.slice(0,10),nowMinute=ref?minute(ref.slice(11,16)):0;
  const ceiling=minute(c.bedtimeRule.windDownStart);
  const busy=(date:string)=>blocks.filter(b=>b.date===date);
  const anchor=(date:string,start:number,end:number,title:string,kind:Block['kind'],id:string)=>blocks.push({id:`${date}-${id}`,date,start,end,title,kind});
  const free=(date:string,start:number,end:number)=>!busy(date).some(b=>overlaps({start,end},b));
  for(const date of dates){
    const day=weekday(date), work=day>=1&&day<=5;
    if(work){
      for(const m of c.meals)anchor(date,minute(m.start),minute(m.end),m.title,'meal',m.id);
      if(day===2||day===4){anchor(date,0,minute(c.workday.tuth[0]),'School drop-off','school','dropoff');anchor(date,minute(c.workday.tuth[1]),Math.max(minute(c.workday.tuth[1]),minute(c.schoolPickupEnd)),'School pickup','school','pickup');}
    }
    const sessions=gymSessions.filter(s=>s.day===day&&c.activeGymSessionIds.includes(s.id));
    // Union overlapping prep / return buffers for back-to-back classes.
    const gymIntervals=sessions.map(s=>({start:Math.max(0,minute(s.start)-c.gymBuffers.prepMinutes),end:Math.min(1440,minute(s.end)+c.gymBuffers.returnMinutes),title:s.title})).sort((a,b)=>a.start-b.start);
    const merged:typeof gymIntervals=[]; for(const g of gymIntervals){const last=merged.at(-1);if(last&&g.start<=last.end){last.end=Math.max(last.end,g.end);last.title+=` + ${g.title}`;}else merged.push({...g});}
    merged.forEach((g,i)=>anchor(date,g.start,g.end,g.title,'gym',`gym-${i}`));
    anchor(date,ceiling,minute(c.bedtimeRule.bedtime),'Wind-down → lights out','shutdown','shutdown');
    for(const b of options.calendarBlocks??[])if(b.date===date){if(!Number.isFinite(b.start)||!Number.isFinite(b.end)||b.start<0||b.end>1440||b.start>=b.end)throw new Error('Invalid calendar block');blocks.push({...b,kind:'calendar'});}
    const u=c.weeklyUnderwritingRule;
    if(work&&u.enabled&&day===u.day){
      const lunch=c.meals.find(m=>m.id==='lunch');
      const start=u.mode==='lunch_straddle'&&lunch?minute(lunch.start)-60:minute(u.start);
      const second=u.mode==='lunch_straddle'&&lunch?minute(lunch.end):start+75;
      const workTimes=day===2||day===4?c.workday.tuth:c.workday.mwf;
      const pieces=[{start,end:start+60},{start:second,end:second+60}];
      if(pieces.every(p=>p.start>=minute(workTimes[0])&&p.end<=Math.min(ceiling,minute(workTimes[1]))&&free(date,p.start,p.end))){
        pieces.forEach((p,i)=>anchor(date,p.start,p.end,`Weekly deep underwriting · ${i===0?'A':'B'}`,'underwriting',`deep-${i}`));
        if(u.mode==='intentional_break')anchor(date,start+60,second,'Intentional break','break','deep-break');
      }else capacityWarnings.push({date,message:'Weekly deep underwriting needs two protected 60-minute blocks. Adjust gym, calendar or rule.'});
    }
  }
  const unscheduledTaskIds:string[]=[];
  const ordered=tasks.filter(t=>!t.completed).sort((a,b)=>a.priority-b.priority||(a.dueDate??'9999').localeCompare(b.dueDate??'9999')||a.id.localeCompare(b.id));
  for(const task of ordered){
    let earliest=task.notBefore??options.startDate;
    const expired=(options.previousBlocks??[]).filter(b=>b.taskId===task.id&&ref&&(b.date<nowDate!||(b.date===nowDate&&b.end<=nowMinute)));
    const rolled=expired.length>0;
    if(rolled&&task.priority!==1)earliest=[earliest,nextWorkday(nowDate!)].sort().at(-1)!;
    const remaining=Math.max(0,estimate(task,c)-(task.completedMinutes??0));
    if(remaining===0)continue;
    const parts=splitMinutes(remaining),partOffset=Math.floor((task.completedMinutes??0)/30);let part=0;let lastDate='';let lastEnd=0;
    for(const date of dates){
      if(date<earliest||(nowDate&&date<nowDate)||[0,6].includes(weekday(date)))continue;
      const work=weekday(date)===2||weekday(date)===4?c.workday.tuth:c.workday.mwf;
      const ranges:[number,number][]=[[minute(work[0]),Math.min(minute(work[1]),ceiling)]];
      // Same-day urgency alone can use the evening. No generic P1 overtime.
      if(task.priority===1&&task.dueDate&&task.dueDate<=date&&date===(nowDate??options.startDate))ranges.push([Math.max(minute(work[1]),[2,4].includes(weekday(date))?minute(c.schoolPickupEnd):0),ceiling]);
      for(let rangeIndex=0;rangeIndex<ranges.length;rangeIndex++){
        const [a,z]=ranges[rangeIndex];let start=Math.ceil(Math.max(a,date===nowDate?nowMinute:0,date===lastDate?lastEnd+c.breatherMinutes:0)/5)*5;
        while(part<parts.length&&start+parts[part]<=z){
          const end=start+parts[part];
          if(free(date,start,end)){
            blocks.push({id:`${task.id}-${partOffset+part+1}`,taskId:task.id,date,start,end,title:task.title,kind:'task',priority:task.priority,part:partOffset+part+1,parts:partOffset+parts.length,rolled,overflow:rangeIndex===1});
            lastDate=date;lastEnd=end;part++;start=end+c.breatherMinutes;
            if(part<parts.length&&c.breatherMinutes>0&&start<=z&&free(date,end,start))anchor(date,end,start,'Breather','break',`${task.id}-breather-${part}`);
          }else start+=5;
        }
      }
      if(part===parts.length)break;
      if(task.priority===1&&task.dueDate&&task.dueDate<=date&&date===(nowDate??options.startDate))capacityWarnings.push({date,taskId:task.id,message:`P1 capacity exceeded before wind-down: ${task.title}. ${parts.slice(part).reduce((a,b)=>a+b,0)} minutes move to a later workday.`});
    }
    if(part<parts.length){unscheduledTaskIds.push(task.id);capacityWarnings.push({date:dates.at(-1)!,taskId:task.id,message:`Unscheduled capacity: ${task.title} · ${parts.slice(part).reduce((a,b)=>a+b,0)} minutes.`});}
  }
  return {blocks:blocks.sort((a,b)=>a.date.localeCompare(b.date)||a.start-b.start||a.id.localeCompare(b.id)),capacityWarnings,unscheduledTaskIds};
}
