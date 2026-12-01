import type { GymSession } from './types';
export const gymSource = {url:'https://sunshinesgym.com/schedule/',imageUrl:'https://sunshinesgym.com/wp-content/uploads/2026/10/Screenshot-2026-10-27-at-9.55.43-AM.png',sha256:'AF47A2EDCD99EA69D1F1BFF7DF983C9D57EDE61057A937C5A6347257A2473554'};
const group=(days:number[],start:string,end:string,title:string,key:string):GymSession[]=>days.map(day=>({id:`${key}-${day}`,day,start,end,title}));
// Adult training presets from the approved source. Full source classes are in data JSON.
export const gymSessions: GymSession[] = [
  ...group([1,3,5],'17:30','18:15','Fight Fit · strength & conditioning','fight-fit'),
  ...group([1,2,3,4,5],'18:15','20:00','Muay Thai + sparring / open gym','evening'),
  ...group([1,3,4],'10:00','11:00','Morning Muay Thai · all levels','morning'),
  ...group([2,4],'06:00','07:00','Early Muay Thai','early'),
  ...group([2],'09:00','10:00','Morning training','tuesday'),
  ...group([5],'09:00','11:00','Morning training','friday'),
  ...group([6],'11:00','12:00','Muay Thai · all levels','saturday'),
  ...group([0],'09:00','11:00','Muay Thai · all levels','sunday'),
  ...group([1,2,3,4],'09:30','12:00','Open gym · morning','open-morning'),
  ...group([1,2,3,4],'16:00','17:00','Open gym · afternoon','open-afternoon'),
  ...group([1,2,3,4],'16:30','17:15','Kids kickboxing · ages 6–9','kids-junior'),
  ...group([1,2,3,4],'17:15','18:00','Kids kickboxing · ages 10–12','kids-senior'),
  ...group([1,2,3,4],'17:00','18:00','Boxing · all levels','boxing'),
  ...group([1,2,3,4,5],'18:15','19:15','Muay Thai · beginners','beginners'),
  ...group([1,3,5],'18:15','19:15','Muay Thai · intermediate / advanced','advanced'),
  ...group([2,4],'18:15','19:15','Muay Thai · competition team · invite only','team'),
  ...group([1,3,5],'19:15','20:00','Sparring · Muay Thai / boxing','sparring'),
  ...group([2,4],'19:15','20:00','Competition team · invite only','team-late'),
  ...group([1,2,3,4,5],'19:15','20:00','Open gym · evening','open-evening'),
  ...group([6],'12:00','13:00','Sparring','saturday-sparring')
];
