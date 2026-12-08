// Run inside the API container: node < scripts/verify-docs-runtime.cjs.
// Only rows created by this verification are removed in finally.
const { PrismaClient } = require('@prisma/client');
const { randomBytes, createHash } = require('node:crypto');
const prisma=new PrismaClient();
const checks=[], samples=[]; let uid,childId; const keyIds=[];
const base='http://127.0.0.1:4000/api'; let cookie='';
async function call(path,method='GET',body,headers={}) {
 const r=await fetch(base+path,{method,headers:{...(body?{'Content-Type':'application/json'}:{}),...(cookie?{Cookie:cookie}:{}),...headers},body:body?JSON.stringify(body):undefined});
 const text=await r.text();const value=text?JSON.parse(text):null;
 return {status:r.status,body:value,setCookie:r.headers.get('set-cookie')};
}
function check(name,ok){checks.push({name,passed:!!ok});if(!ok)throw new Error(name);}
function sample(path,method,r){samples.push({path,method,status:r.status,body:r.body});}
(async()=>{try {
 let r=await call('/health');check('health',r.status===200);sample('/health','get',r);
 r=await call('/auth/me');check('private route requires login',r.status===401);sample('/auth/me','get',r);
 const email='docs-check-'+Date.now()+'@example.test',password=randomBytes(20).toString('hex');
 r=await call('/auth/register','POST',{email,password,displayName:'Documentation Verification'});
 check('register synthetic caregiver',r.status===201);uid=r.body.user.id;
 check('Secure HttpOnly session cookie',/;\s*Secure/i.test(r.setCookie||'')&&/;\s*HttpOnly/i.test(r.setCookie||''));
 cookie=r.setCookie.split(';')[0];sample('/auth/register','post',r);
 r=await call('/auth/me');check('authenticated caregiver',r.status===200);sample('/auth/me','get',r);
 r=await call('/skills');check('six skills',r.status===200&&r.body.skills.length===6);sample('/skills','get',r);
 r=await call('/children','POST',{nickname:'Synthetic Demo',targets:['READING'],preferences:{audioEnabled:true,textSize:'LARGE',visualCues:true,responseMethod:'TAP',reduceMotion:false}});
 check('create synthetic child',r.status===201);childId=r.body.child.id;sample('/children','post',r);
 for(const [p,contract] of [['/children','/children'],['/children/'+childId,'/children/{id}'],['/children/'+childId+'/learning-profile','/children/{id}/learning-profile'],['/children/'+childId+'/progress','/children/{id}/progress'],['/children/'+childId+'/routines','/children/{id}/routines'],['/children/'+childId+'/summaries','/children/{id}/summaries']]){
  r=await call(p);check(contract,r.status===200);sample(contract,'get',r);
 }
 r=await call('/children/'+childId+'/notes','POST',{body:'Synthetic documentation verification note.'});check('create caregiver note',r.status===201);sample('/children/{id}/notes','post',r);
 r=await call('/children/'+childId+'/notes');check('read caregiver notes',r.status===200);sample('/children/{id}/notes','get',r);
 r=await call('/auth/login','POST',{email,password});check('login synthetic caregiver',r.status===200);cookie=r.setCookie.split(';')[0];sample('/auth/login','post',r);
 const partnerKey='lb_'+randomBytes(32).toString('hex');
 const client=await prisma.apiClient.create({data:{name:'verification-only-'+Date.now(),keyHash:createHash('sha256').update(partnerKey).digest('hex'),scopes:['skills:read']}});keyIds.push(client.id);
 r=await call('/partner/skills','GET',undefined,{'X-API-Key':partnerKey});check('partner key reads skill metadata',r.status===200&&r.body.skills.length===6);sample('/partner/skills','get',r);
 r=await call('/partner/skills','GET',undefined,{'X-API-Key':'invalid-synthetic-key'});check('invalid partner key rejected',r.status===401);sample('/partner/skills','get',r);
 await prisma.apiClient.update({where:{id:client.id},data:{scopes:[]}});
 r=await call('/partner/skills','GET',undefined,{'X-API-Key':partnerKey});check('missing scope rejected',r.status===403);sample('/partner/skills','get',r);
 await prisma.apiClient.update({where:{id:client.id},data:{scopes:['skills:read'],active:false}});
 r=await call('/partner/skills','GET',undefined,{'X-API-Key':partnerKey});check('revoked key rejected',r.status===401);
 r=await call('/auth/password','POST',{currentPassword:password,newPassword:randomBytes(20).toString('hex')});check('password change returns 204',r.status===204);sample('/auth/password','post',r);
 r=await call('/auth/logout','POST');check('logout returns 204',r.status===204);sample('/auth/logout','post',r);
} catch(e) {checks.push({name:'verification error: '+e.message,passed:false});process.exitCode=1;}
finally {
 if(childId)await prisma.childProfile.delete({where:{id:childId}});
 if(uid)await prisma.user.delete({where:{id:uid}});
 if(keyIds.length)await prisma.apiClient.deleteMany({where:{id:{in:keyIds}}});
 await prisma.$disconnect();
 console.log(JSON.stringify({checks,samples,cleanup:'Removed only verification-created user, child and API client rows.'}));
}})();
