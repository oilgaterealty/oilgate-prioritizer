export function minute(value: string): number { if (!/^\d{2}:\d{2}$/.test(value)) throw new Error('Use HH:mm'); const [h,m]=value.split(':').map(Number); if(h>23||m>59)throw new Error('Invalid time'); return h*60+m; }
export const clock = (n: number) => `${String(Math.floor(n/60)).padStart(2,'0')}:${String(n%60).padStart(2,'0')}`;
export function validDate(s: string) { return /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s)) && new Date(s+'T12:00:00Z').toISOString().slice(0,10)===s; }
export function addDays(s: string,n: number) { const d=new Date(s+'T12:00:00Z'); d.setUTCDate(d.getUTCDate()+n); return d.toISOString().slice(0,10); }
export const weekday = (s: string) => new Date(s+'T12:00:00Z').getUTCDay();
export function nextWorkday(s: string) { let d=addDays(s,1); while([0,6].includes(weekday(d)))d=addDays(d,1); return d; }
export function phoenixNow(d = new Date()) { return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Phoenix',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d).replace(' ','T'); }
