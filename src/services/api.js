export async function api(path,options={}){
 const r=await fetch('/api'+path,{credentials:'same-origin',...options,headers:{'Content-Type':'application/json','X-Requested-With':'RemoteSearch',...options.headers},body:options.body===undefined?undefined:JSON.stringify(options.body)});
 const d=await r.json().catch(()=>({error:'Invalid server response'}));if(!r.ok){const error=new Error(d.error||'Request failed ('+r.status+')');error.status=r.status;throw error}return d;
}
export const formatDate=d=>d?new Intl.DateTimeFormat(undefined,{dateStyle:'medium',timeStyle:'short'}).format(new Date(d)):'—';
export async function copy(text){if(!navigator.clipboard)throw Error('Clipboard requires HTTPS. Select and copy the URL manually.');await navigator.clipboard.writeText(text)}
