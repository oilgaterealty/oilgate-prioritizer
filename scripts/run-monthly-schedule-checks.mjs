import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const config=JSON.parse(await readFile(path.join(root,'data/external-schedule-checks.json'),'utf8'));
const month=new Intl.DateTimeFormat('sv-SE',{timeZone:config.timezone,year:'numeric',month:'2-digit'}).format(new Date());
const stateDir=path.join(process.env.LOCALAPPDATA??root,'Oilgate','prioritizer');await mkdir(stateDir,{recursive:true});
const statePath=path.join(stateDir,'monthly-checks.json');let state={};try{state=JSON.parse(await readFile(statePath,'utf8'));}catch(e){if(e.code!=='ENOENT')throw e;}
let failed=false;
for(const check of config.checks.filter(c=>c.enabled)){
  if(state[check.id]===month&&!process.argv.includes('--force'))continue;
  const args=['-NoProfile','-ExecutionPolicy','Bypass','-File',path.join(root,check.script),'-CheckOnly'];
  if(process.argv.includes('--notify-whis'))args.push('-NotifyWhis');
  const r=spawnSync('powershell.exe',args,{cwd:root,encoding:'utf8',windowsHide:true});
  console.log(JSON.stringify({check:check.id,month,exitCode:r.status,output:r.stdout?.trim(),error:r.error?.message??r.stderr?.trim()}));
  if(r.status===0||r.status===2)state[check.id]=month;else failed=true;
}
await writeFile(statePath,JSON.stringify(state,null,2)+'\n');if(failed)process.exitCode=1;
