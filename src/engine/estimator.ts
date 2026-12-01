import type { Config, Task } from './types';
export function archetype(title: string) { if(/underwrit|comp check/i.test(title))return 'underwriting'; if(/call|phone/i.test(title))return 'call'; if(/email|text|message/i.test(title))return 'message'; if(/review|research|analy/i.test(title))return 'research'; return 'general'; }
export function estimate(task: Task, config: Config) {
  const kind=archetype(task.title); const base={underwriting:30,call:15,message:10,research:45,general:25}[kind];
  const auto=base*(config.calibration[kind]??1);
  const raw=task.estimatedMinutes ?? (kind==='underwriting'?Math.min(30,auto):auto);
  if(!Number.isFinite(raw)||raw<=0||raw>1440)throw new Error('Duration must be between 1 and 1440 minutes');
  return Math.max(5,Math.ceil(raw/5)*5);
}
export function splitMinutes(total: number): number[] { const parts:number[]=[]; for(let n=Math.max(5,Math.ceil(total/5)*5);n>0;n-=30)parts.push(Math.min(30,n)); return parts; }
export function learn(config: Config,title: string,plannedMinutes: number,actualMinutes: number): Config {
  if(!Number.isFinite(actualMinutes)||actualMinutes<=0||!Number.isFinite(plannedMinutes)||plannedMinutes<=0)throw new Error('Actual and planned minutes must be positive');
  const key=archetype(title); const current=config.calibration[key]??1;
  // Multiplicative correction avoids convergence back toward 1 as plans improve.
  const observed=current*actualMinutes/plannedMinutes;
  return {...config,calibration:{...config.calibration,[key]:Math.min(2.5,Math.max(.5,.7*current+.3*observed))}};
}
