export type Priority = 1 | 2 | 3 | 4;
export interface Task { id: string; title: string; priority: Priority; estimatedMinutes?: number; dueDate?: string; completed?: boolean; completedMinutes?: number; notBefore?: string; domain?: string; actualMinutes?:number; completionLog?:{plannedMinutes:number;actualMinutes:number;completedAt:string}[]; }
export interface GymSession { id: string; day: number; start: string; end: string; title: string; }
export interface Config {
  version: 1; timezone: 'America/Phoenix';
  workday: { mwf: [string,string]; tuth: [string,string] };
  meals: { id: string; title: string; start: string; end: string }[];
  bedtimeRule: { windDownStart: string; bedtime: string };
  weeklyUnderwritingRule: { enabled: boolean; day: number; mode: 'lunch_straddle' | 'intentional_break'; start: string };
  activeGymSessionIds: string[]; gymBuffers: { prepMinutes: number; returnMinutes: number };
  schoolPickupEnd: string; breatherMinutes: number; calibration: Record<string,number>;
}
export type BlockKind = 'task'|'meal'|'gym'|'school'|'shutdown'|'underwriting'|'break'|'calendar';
export interface Block { id: string; date: string; start: number; end: number; title: string; kind: BlockKind; taskId?: string; priority?: Priority; part?: number; parts?: number; rolled?: boolean; overflow?: boolean; }
export interface CapacityWarning { date: string; taskId?: string; message: string; }
export interface Plan { blocks: Block[]; capacityWarnings: CapacityWarning[]; unscheduledTaskIds: string[]; }
export interface SolveOptions { startDate: string; days?: number; referenceNow?: string; previousBlocks?: Block[]; calendarBlocks?: Block[]; }
