const base=import.meta.env.VITE_API_URL||'http://localhost:5000/api';
export const AUTH_KEY='serviceflow-admin-session';
export async function api(path,{method='GET',body,admin=false}={}){
 const token=localStorage.getItem(AUTH_KEY);
 const response=await fetch(`${base}${path}`,{method,headers:{'Content-Type':'application/json',...((admin||token)?{Authorization:`Bearer ${token||''}`}:{})},...(body?{body:JSON.stringify(body)}:{})});
 const data=await response.json().catch(()=>({}));if(response.status===401&&admin){localStorage.removeItem(AUTH_KEY);window.dispatchEvent(new Event('serviceflow-auth-expired'));}if(!response.ok)throw new Error(data.error?.message||`Request failed (${response.status})`);return data;
}
export const money=value=>`₹${Number(value||0).toLocaleString('en-IN')}`;
export const prettyStatus=value=>String(value||'').replaceAll('_',' ').toLowerCase().replace(/\b\w/g,x=>x.toUpperCase());
