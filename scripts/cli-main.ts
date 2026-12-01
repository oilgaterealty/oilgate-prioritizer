import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {solve} from '../src/engine/solver';
import {freshConfig} from '../src/engine/defaultConfig';
import {normalizeTasks,validateConfig,normalizeCalendarBlocks} from '../src/engine/validation';
import {exportICS} from '../src/engine/icsExport';
import {phoenixNow} from '../src/engine/time';
import type {Block,Task} from '../src/engine/types';
const root=fileURLToPath(new URL('../',import.meta.url));
async function json(file:string){return JSON.parse((await readFile(path.resolve(file),'utf8')).replace(/^\uFEFF/,''));}
export async function fetchTodoist(token:string,api='https://api.todoist.com/api/v1'){
  async function pages(endpoint:string){let cursor:string|null=null;const rows:any[]=[];do{const url=new URL(`${api}/${endpoint}`);if(cursor)url.searchParams.set('cursor',cursor);const response=await fetch(url,{headers:{Authorization:`Bearer ${token}`},redirect:'error',signal:AbortSignal.timeout(30000)});if(!response.ok)throw new Error(`Todoist ${endpoint} HTTP ${response.status}`);const body=await response.json();if(Array.isArray(body))return body; if(!Array.isArray(body.results))throw new Error('Unexpected Todoist response');rows.push(...body.results);cursor=body.next_cursor??null;}while(cursor);return rows;}
  const projects=await pages('projects');const realty=new Set(projects.filter(p=>/^oilgate realty$/i.test(p.name)).map(p=>p.id));const ai=new Set(projects.filter(p=>/^oilgate ai$/i.test(p.name)).map(p=>p.id));if(!realty.size)throw new Error('Oilgate Realty project not found');
  const tasks=await pages('tasks');return tasks.filter(t=>realty.has(t.project_id)||(ai.has(t.project_id)&&((t.labels??[]).some((l:string)=>/^(oilgate[-_ ]?)?realty$/i.test(l))||/\brealty\b/i.test(t.description??''))));
}
export async function run(args:string[]){
  const allowed=new Set(['--tasks','--config','--calendar-blocks','--date','--now','--days','--roll-now','--dry-run','--todoist-api-version']);
  for(const arg of args.filter(a=>a.startsWith('--')))if(!allowed.has(arg))throw new Error(`Unknown option ${arg}`);
  const value=(key:string)=>{const i=args.indexOf(key);if(i<0)return undefined;const v=args[i+1];if(!v||v.startsWith('--'))throw new Error(`${key} needs a value`);return v;};
  const now=value('--now')??phoenixNow(),date=value('--date')??now.slice(0,10);
  const configFile=value('--config');const saved=configFile?await json(configFile):null;const config=saved?validateConfig(saved.config??saved):freshConfig();
  let tasks:Task[]=[];let source='no task source; empty task queue';
  const taskFile=value('--tasks');
  if(taskFile){tasks=normalizeTasks(await json(taskFile));source='local JSON';}
  else if(process.env.TODOIST_API_TOKEN){const version=value('--todoist-api-version')??'v1';if(!['v1','v2'].includes(version))throw new Error('Todoist version must be v1 or v2');tasks=normalizeTasks(await fetchTodoist(process.env.TODOIST_API_TOKEN,version==='v2'?'https://api.todoist.com/rest/v2':'https://api.todoist.com/api/v1'));source=`Todoist ${version}`;}
  else if(saved?.tasks){tasks=normalizeTasks(saved.tasks);source='config task queue';}
  const data=path.join(root,'data');await mkdir(data,{recursive:true});
  let previousBlocks:Block[]=[];
  if(args.includes('--roll-now')){try{previousBlocks=(await json(path.join(data,'latest-schedule-plan.json'))).blocks;}catch(e:any){if(e.code!=='ENOENT')throw e;}}
  const calendarFile=value('--calendar-blocks');const calendarBlocks=normalizeCalendarBlocks(calendarFile?await json(calendarFile):saved?.calendarBlocks??[]);
  const plan=solve(tasks,config,{startDate:date,days:Number(value('--days')??7),referenceNow:now,previousBlocks,calendarBlocks});
  await writeFile(path.join(data,'latest-schedule-plan.json'),JSON.stringify({...plan,source,dryRun:true,timezone:config.timezone,referenceNow:now,generatedAt:new Date().toISOString()},null,2)+'\n');
  await writeFile(path.join(data,'oilgate-realty-blocks.ics'),exportICS(plan.blocks));
  console.log(JSON.stringify({mode:'dry-run',source,tasks:tasks.length,blocks:plan.blocks.length,capacityWarnings:plan.capacityWarnings.length,plan:'data/latest-schedule-plan.json',calendar:'data/oilgate-realty-blocks.ics'}));
}
