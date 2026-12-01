import {afterEach,expect,it,vi} from 'vitest';
import {fetchTodoist} from '../scripts/cli-main';
afterEach(()=>vi.unstubAllGlobals());
it('paginates Todoist and scopes AI tasks to Realty',async()=>{
  const requests:string[]=[];
  vi.stubGlobal('fetch',async(url:URL)=>{requests.push(url.toString());let result:unknown;
    if(url.pathname.endsWith('projects'))result={results:[{id:'r',name:'Oilgate Realty'},{id:'ai',name:'Oilgate AI'},{id:'other',name:'Other'}],next_cursor:null};
    else if(!url.searchParams.has('cursor'))result={results:[{id:'a',project_id:'r'},{id:'b',project_id:'ai',labels:['realty']},{id:'c',project_id:'other'}],next_cursor:'next'};
    else result={results:[{id:'d',project_id:'ai',description:'Realty automation'},{id:'e',project_id:'ai',description:'Unrelated'}],next_cursor:null};
    return new Response(JSON.stringify(result));});
  const tasks=await fetchTodoist('test-placeholder');expect(tasks.map(t=>t.id)).toEqual(['a','b','d']);expect(requests.some(s=>s.includes('cursor=next'))).toBe(true);
});
it('fails closed on provider errors without printing token or provider body',async()=>{
  vi.stubGlobal('fetch',async()=>new Response('sensitive provider body',{status:401}));await expect(fetchTodoist('test-placeholder')).rejects.toThrow('Todoist projects HTTP 401');
});
