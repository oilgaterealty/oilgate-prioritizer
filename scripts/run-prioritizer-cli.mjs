import {register} from 'tsx/esm/api';
register();
const {run}=await import('./cli-main.ts');
try{await run(process.argv.slice(2));}catch(e){console.error(e instanceof Error?e.message:'Prioritizer failed');process.exitCode=1;}
