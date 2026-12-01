import type { Block, Config, Task } from './types';
import { minute, validDate } from './time';
import { freshConfig } from './defaultConfig';
import { gymSessions } from './sunshinesGymData';
export function validateConfig(value: unknown): Config {
  const c=value as Config; if(!c||c.version!==1||c.timezone!=='America/Phoenix')throw new Error('Unsupported config');
  for(const pair of [c.workday?.mwf,c.workday?.tuth])if(!pair||minute(pair[0])>=minute(pair[1]))throw new Error('Workday start must precede end');
  if(!c.bedtimeRule||minute(c.bedtimeRule.windDownStart)>=minute(c.bedtimeRule.bedtime))throw new Error('Wind-down must precede bedtime');
  if(!Array.isArray(c.meals))throw new Error('Meals are required');
  for(const m of c.meals)if(!m.id||!m.title||minute(m.start)>=minute(m.end))throw new Error('Invalid meal');
  const u=c.weeklyUnderwritingRule;
  if(!u||typeof u.enabled!=='boolean'||![1,2,3,4,5].includes(u.day)||!['lunch_straddle','intentional_break'].includes(u.mode))throw new Error('Invalid weekly underwriting rule'); minute(u.start);
  if(!Array.isArray(c.activeGymSessionIds)||c.activeGymSessionIds.some(id=>!gymSessions.some(s=>s.id===id)))throw new Error('Unknown gym session');
  for(const n of [c.gymBuffers?.prepMinutes,c.gymBuffers?.returnMinutes,c.breatherMinutes])if(!Number.isFinite(n)||n<0||n>120)throw new Error('Buffer must be 0–120 minutes');
  minute(c.schoolPickupEnd);
  if(!c.calibration||Object.values(c.calibration).some(n=>!Number.isFinite(n)||n<.5||n>2.5))throw new Error('Calibration must be 0.5–2.5');
  return structuredClone(c);
}
export function normalizeTasks(input: unknown): Task[] {
  const root=input as {tasks?:unknown;results?:unknown}; const rows=Array.isArray(input)?input:root?.tasks??root?.results;
  if(!Array.isArray(rows))throw new Error('Import a task array or Todoist tasks/results JSON');
  const seen=new Set<string>();
  return rows.map((r:any,i)=>{ // Todoist numeric priority is inverted: 4=P1.
    const todoist=typeof r.content==='string'; const id=String(r.id??`import-${i}`);
    const t:Task={id,title:r.title??r.content,priority:todoist?5-r.priority:r.priority,estimatedMinutes:r.estimatedMinutes??(r.duration?.unit==='minute'?r.duration.amount:undefined),dueDate:r.dueDate??r.due?.date?.slice(0,10),completed:r.completed??r.is_completed??false,completedMinutes:r.completedMinutes??0,notBefore:r.notBefore,domain:r.domain??'Realty'};
    if(!t.title?.trim()||![1,2,3,4].includes(t.priority)||seen.has(id))throw new Error('Tasks need unique IDs, titles and P1–P4 priority');
    if(t.estimatedMinutes!==undefined&&(!Number.isFinite(t.estimatedMinutes)||t.estimatedMinutes<=0||t.estimatedMinutes>1440))throw new Error('Task estimate must be 1–1440 minutes');
    if(!Number.isFinite(t.completedMinutes)||t.completedMinutes!<0)throw new Error('Invalid completed minutes');
    for(const date of [t.dueDate,t.notBefore])if(date&&!validDate(date))throw new Error('Invalid task date');
    if(r.actualMinutes!==undefined){if(!Number.isFinite(r.actualMinutes)||r.actualMinutes<0)throw new Error('Invalid actual minutes');t.actualMinutes=r.actualMinutes;}
    if(r.completionLog!==undefined){if(!Array.isArray(r.completionLog)||r.completionLog.some((l:any)=>!Number.isFinite(l.plannedMinutes)||l.plannedMinutes<=0||!Number.isFinite(l.actualMinutes)||l.actualMinutes<=0||typeof l.completedAt!=='string'||Number.isNaN(Date.parse(l.completedAt))))throw new Error('Invalid completion log');t.completionLog=r.completionLog.map((l:any)=>({plannedMinutes:l.plannedMinutes,actualMinutes:l.actualMinutes,completedAt:l.completedAt}));}
    seen.add(id);return t;
  });
}
export const parseSavedConfig=(v:unknown)=>validateConfig(v??freshConfig());
export function normalizeCalendarBlocks(input:unknown):Block[]{
  if(!Array.isArray(input))throw new Error('Calendar import needs a JSON block array');const ids=new Set<string>();
  return input.map(b=>{if(!b||typeof b.id!=='string'||!b.id||ids.has(b.id)||!validDate(b.date)||typeof b.title!=='string'||!b.title||!Number.isFinite(b.start)||!Number.isFinite(b.end)||b.start<0||b.end>1440||b.start>=b.end)throw new Error('Invalid calendar block');ids.add(b.id);return {id:b.id,date:b.date,start:b.start,end:b.end,title:b.title,kind:'calendar'};});
}
