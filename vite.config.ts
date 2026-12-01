import { defineConfig } from 'vitest/config';
import {execFileSync} from 'node:child_process';
export default defineConfig({base:'./',test:{include:['tests/**/*.test.ts']},plugins:[{name:'build-revision',generateBundle(){let sha=process.env.GITHUB_SHA??'local';if(sha==='local'){try{sha=execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim();}catch{/* Uncommitted local build. */}}this.emitFile({type:'asset',fileName:'version.json',source:JSON.stringify({app:'oilgate-prioritizer',sha,builtAt:new Date().toISOString()})});}}]});
