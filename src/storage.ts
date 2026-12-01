import type { Config, Task, Block } from './engine/types';
import { freshConfig } from './engine/defaultConfig';
import { normalizeTasks, validateConfig, normalizeCalendarBlocks } from './engine/validation';
export interface SavedState { config: Config; tasks: Task[]; calendarBlocks: Block[]; }
export const storageKey='oilgate-prioritizer-v1';
export function readState():SavedState { const raw=localStorage.getItem(storageKey); if(!raw)return {config:freshConfig(),tasks:[],calendarBlocks:[]}; const s=JSON.parse(raw);return {config:validateConfig(s.config),tasks:normalizeTasks(s.tasks),calendarBlocks:normalizeCalendarBlocks(s.calendarBlocks??[])}; }
export function download(name:string,content:string,type='application/json'){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}
