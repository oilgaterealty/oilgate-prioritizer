import type { Config } from './types';
export const defaultConfig: Config = {
  version:1, timezone:'America/Phoenix', workday:{mwf:['08:00','16:10'],tuth:['08:15','15:50']},
  meals:[{id:'lunch',title:'Intentional lunch',start:'11:15',end:'12:00'},{id:'refuel',title:'Refuel / break',start:'14:00',end:'14:30'}],
  bedtimeRule:{windDownStart:'21:15',bedtime:'22:00'},
  weeklyUnderwritingRule:{enabled:true,day:3,mode:'lunch_straddle',start:'09:00'},
  activeGymSessionIds:[],gymBuffers:{prepMinutes:15,returnMinutes:20},schoolPickupEnd:'16:30',breatherMinutes:5,calibration:{}
};
export const freshConfig = (): Config => structuredClone(defaultConfig);
