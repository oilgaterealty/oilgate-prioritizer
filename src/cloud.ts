import { createClient } from '@supabase/supabase-js';
import type { SavedState } from './storage';
const url=import.meta.env.VITE_SUPABASE_URL,key=import.meta.env.VITE_SUPABASE_ANON_KEY;
export const cloud=url&&key?createClient(url,key):null;
export async function signIn(email:string){if(!cloud)throw new Error('Cloud not configured');return cloud.auth.signInWithOtp({email,options:{emailRedirectTo:location.href}});}
export async function cloudSync(state:SavedState,direction:'push'|'pull'){
  if(!cloud)throw new Error('Cloud not configured');
  const {data:{user},error:authError}=await cloud.auth.getUser();if(authError||!user)throw new Error('Sign in to cloud first');
  if(direction==='push'){const {error}=await cloud.from('prioritizer_states').upsert({user_id:user.id,state,updated_at:new Date().toISOString()});if(error)throw error;return null;}
  const {data,error}=await cloud.from('prioritizer_states').select('state').eq('user_id',user.id).maybeSingle();if(error)throw error;return data?.state??null;
}
