"""Complete the checked-in API contract using schemas exported from shared Zod validators.
Request input schemas: docs/openapi-input-schemas.json; response fields: API route view functions.
Run: python3 scripts/complete-openapi.py
"""
import json,re
from pathlib import Path
root=Path(__file__).resolve().parents[1]
p=root/'docs/openapi.json'; api=json.loads(p.read_text()); schemas={}
raw=json.loads((root/'docs/openapi-input-schemas.json').read_text())
for name,value in raw.items():schemas[name.removesuffix('Schema')]=value
ref=lambda n:{'$ref':'#/components/schemas/'+n}
arr=lambda s:{'type':'array','items':s}
obj=lambda props,required=None:{'type':'object','properties':props,'required':list(props) if required is None else required}
string={'type':'string'}; boolean={'type':'boolean'}; integer={'type':'integer'}
uuid={'type':'string','format':'uuid'}; date={'type':'string','format':'date-time'}
nullable=lambda s:{'anyOf':[s,{'type':'null'}]}
wrap=lambda key,s:obj({key:s})
schemas['Error']=obj({'error':obj({'code':string,'message':string,'fields':arr(obj({'path':string,'message':string}))},['code','message'])})
schemas['User']=obj({'id':uuid,'email':{'type':'string','format':'email'},'displayName':string})
schemas['UserResponse']=wrap('user',ref('User'))
schemas['Child']=obj({'id':uuid,'nickname':string,'isSample':boolean,'createdAt':date,'role':{'type':'string','enum':['PARENT','TEACHER']},'isOwner':boolean})
schemas['ChildResponse']=wrap('child',ref('Child'));schemas['ChildrenResponse']=wrap('children',arr(ref('Child')))
schemas['Skill']=obj({'code':ref('skillCode'),'maxLevel':integer})
schemas['SkillsResponse']=wrap('skills',arr(ref('Skill')))
schemas['Profile']=obj({'preferences':ref('preferences'),'targets':arr(ref('skillCode')),'initialNotes':string})
schemas['ProfileResponse']=wrap('learningProfile',ref('Profile'))
schemas['ShareResponse']=wrap('caregiver',obj({'displayName':string,'role':{'type':'string','enum':['PARENT','TEACHER']}}))
schemas['PublicActivity']=json.loads(json.dumps(raw['activitySchema']))
schemas['PublicActivity']['properties'].pop('answerRule',None)
schemas['PublicActivity']['required']=[x for x in schemas['PublicActivity'].get('required',[]) if x!='answerRule']
schemas['Step']=obj({'id':uuid,'position':integer,'kind':{'type':'string','enum':['START','PRACTICE','BREAK','FINISH']},'status':{'type':'string','enum':['PENDING','COMPLETED','SKIPPED','POSTPONED']},'skillCode':nullable(ref('skillCode')),'level':nullable(integer),'attempts':integer,'adaptationReason':nullable(string),'activity':nullable(ref('PublicActivity')),'material':nullable(ref('material'))})
schemas['Session']=obj({'id':uuid,'childId':uuid,'type':{'type':'string','enum':['PRACTICE','STARTER']},'status':{'type':'string','enum':['PLANNED','IN_PROGRESS','PAUSED','STOPPED','COMPLETED']},'durationMinutes':integer,'profileSnapshot':obj({'preferences':ref('preferences'),'targets':arr(ref('skillCode'))}),'startedAt':nullable(date),'completedAt':nullable(date),'currentStepId':nullable(uuid),'steps':arr(ref('Step'))})
schemas['SessionResponse']=wrap('session',ref('Session'))
schemas['ResumableResponse']=wrap('session',nullable(ref('Session')))
schemas['Result']=obj({'id':uuid,'stepId':uuid,'attemptNo':integer,'isCorrect':boolean,'independent':boolean,'supportUsed':arr(ref('support'))})
schemas['ResultResponse']=obj({'result':ref('Result'),'replayed':boolean})
schemas['Progress']=obj({'skillCode':ref('skillCode'),'isTarget':boolean,'currentLevel':integer,'maxLevel':integer,'status':{'type':'string','enum':['PRACTICING','NEXT_STAGE_OFFERED','FINAL_STAGE_REACHED']},'independentSessions':integer,'threshold':integer,'reviewedAt':nullable(date)})
schemas['ProgressListResponse']=wrap('progress',arr(ref('Progress')))
schemas['ChildSkillsResponse']=wrap('skills',arr(ref('Progress')))
schemas['History']=obj({'id':uuid,'sessionId':uuid,'createdAt':date,'level':integer,'title':string,'answer':ref('answer'),'isCorrect':boolean,'independent':boolean,'supportUsed':arr(ref('support')),'stepStatus':string,'countsTowardMastery':boolean})
schemas['HistoryResponse']=obj({'progress':nullable(ref('Progress')),'history':arr(ref('History'))})
schemas['ReviewResponse']=wrap('progress',ref('Progress'))
schemas['RoutineResponse']=obj({'routine':ref('routineUpdate'),'isDefault':boolean})
schemas['Note']=obj({'id':uuid,'body':string,'skillCode':nullable(ref('skillCode')),'sessionId':nullable(uuid),'createdAt':date,'authorName':string})
schemas['NotesResponse']=wrap('notes',arr(ref('Note')));schemas['NoteResponse']=wrap('note',ref('Note'))
schemas['Summary']=obj({'sessionId':uuid,'completedAt':date,'skills':arr(obj({'skillCode':ref('skillCode'),'completed':integer,'skipped':integer,'postponed':integer,'independent':integer,'withTaskHelp':integer}))})
schemas['SummariesResponse']=wrap('summaries',arr(ref('Summary')))
role={'type':'string','enum':['PARENT','TEACHER']}; status={'type':'string','enum':['PRACTICING','NEXT_STAGE_OFFERED','FINAL_STAGE_REACHED']}
schemas['CaregiversResponse']=wrap('caregivers',arr(obj({'id':uuid,'displayName':string,'role':role,'isOwner':boolean,'isYou':boolean})))
schemas['DashboardResponse']=wrap('children',arr(obj({'id':uuid,'nickname':string,'isSample':boolean,'role':role,'isOwner':boolean,'lastSessionAt':nullable(date),'sessionsLast7Days':integer,'skills':arr(obj({'skillCode':ref('skillCode'),'currentLevel':integer,'maxLevel':integer,'status':status}))})))
schemas['ReportResponse']=wrap('report',obj({'nickname':string,'from':{'type':'string','format':'date'},'to':{'type':'string','format':'date'},'sessionsCompleted':integer,'skills':arr(obj({'skillCode':ref('skillCode'),'currentLevel':integer,'maxLevel':integer,'status':status,'completed':integer,'skipped':integer,'postponed':integer,'independent':integer,'withTaskHelp':integer})),'notes':arr(obj({'body':string,'skillCode':nullable(ref('skillCode')),'createdAt':date,'authorName':string}))}))
meta={'source':{'type':'string','enum':['live','cache']},'degraded':boolean,'reason':string}
schemas['MaterialsResponse']=obj({'materials':arr(ref('material')),**meta},['materials','source','degraded'])
schemas['ActivitiesResponse']=obj({'activities':arr(ref('PublicActivity')),**meta},['activities','source','degraded'])
schemas['StoredMaterialsResponse']=wrap('materials',arr(ref('material')))
schemas['IntegrationStatus']=obj({'integration':obj({'reachable':boolean,'providers':{'description':'Provider health payload returned by the separate integration service.'}},['reachable']),'storedItems':obj({'materials':integer,'activities':integer}),'lastCalls':arr(obj({'provider':string,'outcome':string,'errorCode':nullable(string),'durationMs':integer,'createdAt':date}))})
schemas['Health']=obj({'status':{'type':'string','enum':['ok']}})
api['components']['schemas']=schemas
api['info']['description']='''NEX — LangkahBelajar, II3160 TST × II3140 PAWM. All paths below are relative to /api.

Caregivers: register or log in, then the browser stores the HttpOnly lb_session cookie. Use the same HTTPS origin for subsequent requests. Do not paste session cookies into Authorize. If browser cookie restrictions prevent a private Try it out request, use the downloadable Postman collection or the curl cookie-jar examples in README.pdf.

Partner groups: request a separate skills:read key from NEX and enter it under PartnerKey in Authorize. It only reads /partner/skills, at most 60 requests per minute per key (then 429 with Retry-After), and never exposes child records. Demo accounts can be self-registered with synthetic data. Request bodies are limited to 32 KiB. Child and session IDs require caregiver access; inaccessible records return 404.'''
api['externalDocs']={'description':'NEX documentation and downloadable examples','url':'https://nex.stei.site/api/guide'}
requests={('/auth/register','post'):'register',('/auth/login','post'):'login',('/auth/me','patch'):'accountUpdate',('/auth/password','post'):'passwordChange',('/children','post'):'childCreate',('/children/{id}','patch'):'childUpdate',('/children/{id}/caregivers','post'):'shareChild',('/children/{id}/learning-profile','patch'):'learningProfileUpdate',('/children/{id}/sessions','post'):'sessionCreate',('/sessions/{id}/steps/{stepId}/results','post'):'resultSubmit',('/children/{id}/progress/{skillCode}/review','post'):'masteryReview',('/children/{id}/routines','patch'):'routineUpdate',('/children/{id}/notes','post'):'noteCreate'}
responses={('/health','get'):'Health',('/partner/skills','get'):'SkillsResponse',('/skills','get'):'SkillsResponse',('/auth/register','post'):'UserResponse',('/auth/login','post'):'UserResponse',('/auth/me','get'):'UserResponse',('/auth/me','patch'):'UserResponse',('/children','get'):'ChildrenResponse',('/children','post'):'ChildResponse',('/children/{id}','get'):'ChildResponse',('/children/{id}','patch'):'ChildResponse',('/children/{id}/caregivers','post'):'ShareResponse',('/children/{id}/learning-profile','get'):'ProfileResponse',('/children/{id}/learning-profile','patch'):'ProfileResponse',('/children/{id}/skills','get'):'ChildSkillsResponse',('/children/{id}/sessions','post'):'SessionResponse',('/children/{id}/sessions/resumable','get'):'ResumableResponse',('/sessions/{id}','get'):'SessionResponse',('/sessions/{id}/steps/{stepId}/results','post'):'ResultResponse',('/sessions/{id}/steps/{stepId}/advance','post'):'SessionResponse',('/children/{id}/progress','get'):'ProgressListResponse',('/children/{id}/progress/{skillCode}','get'):'HistoryResponse',('/children/{id}/progress/{skillCode}/review','post'):'ReviewResponse',('/children/{id}/routines','get'):'RoutineResponse',('/children/{id}/routines','patch'):'RoutineResponse',('/children/{id}/notes','get'):'NotesResponse',('/children/{id}/notes','post'):'NoteResponse',('/children/{id}/summaries','get'):'SummariesResponse',('/children/{id}/caregivers','get'):'CaregiversResponse',('/children/{id}/report','get'):'ReportResponse',('/dashboard','get'):'DashboardResponse',('/materials','get'):'MaterialsResponse',('/materials/stored','get'):'StoredMaterialsResponse',('/activities','get'):'ActivitiesResponse',('/integrations/status','get'):'IntegrationStatus'}
for action in ['start','pause','resume','stop']:responses[('/sessions/{id}/'+action,'patch')]='SessionResponse'
examples={'register':{'email':'caregiver.demo@example.test','password':'example-test-password','displayName':'Pendamping Demo'},'login':{'email':'caregiver.demo@example.test','password':'example-test-password'},'childCreate':{'nickname':'Anak Contoh','targets':['READING'],'preferences':{'audioEnabled':True,'textSize':'LARGE','visualCues':True,'responseMethod':'TAP','reduceMotion':False}},'sessionCreate':{'type':'PRACTICE','durationMinutes':10},'resultSubmit':{'answer':{'type':'choice','value':'A'},'supportUsed':[]},'routineUpdate':{'days':[1,2,3,4,5],'time':'16:00','durationMinutes':10,'breakMinutes':2,'remindersEnabled':False},'noteCreate':{'body':'Catatan latihan sintetis.'},'accountUpdate':{'displayName':'Pendamping Demo'},'passwordChange':{'currentPassword':'example-test-password','newPassword':'another-example-password'},'childUpdate':{'nickname':'Anak Contoh'},'learningProfileUpdate':{'targets':['READING','COUNTING']},'shareChild':{'email':'teacher.demo@example.test','role':'TEACHER'},'masteryReview':{'decision':'KEEP_PRACTICING'}}
for path,item in api['paths'].items():
 # Keep path parameters at the Path Item level, shared by all methods.
 params=[]
 for name in re.findall(r'{(.*?)}',path):params.append({'name':name,'in':'path','required':True,'schema':ref('skillCode') if name=='skillCode' else uuid,'description':'Accessible child/session ID, or step ID from the session response.' if name!='skillCode' else 'Skill code.'})
 if params:item['parameters']=params
 for p_ in params:
  if p_['name']=='caregiverId':p_['description']='Caregiver ID from GET /children/{id}/caregivers.'
 for method,op in item.items():
  if method not in ['get','post','patch','put','delete']:continue
  op['operationId']=method+'_'+re.sub(r'[^a-zA-Z0-9]+','_',path).strip('_')
  if path=='/skills':op.pop('security',None)
  if (path,method) in requests:
   name=requests[(path,method)]
   op['requestBody']={'required':path!='/children/{id}/sessions','content':{'application/json':{'schema':ref(name),'example':examples[name]}}}
  if path in ['/materials','/activities']:
   op['parameters']=[{'name':'skill','in':'query','required':True,'schema':ref('skillCode'),'example':'READING'},{'name':'level','in':'query','required':True,'schema':{'type':'integer','minimum':1,'maximum':10},'example':1}]
   if path=='/materials':op['parameters'].append({'name':'format','in':'query','schema':ref('materialFormat')})
  if path.endswith('/notes') and method=='get':op['parameters']=[{'name':'skill','in':'query','schema':ref('skillCode'),'description':'Optional skill filter; returns at most 50 newest notes.'}]
  if path.endswith('/results'):
   op['parameters']=[{'name':'Idempotency-Key','in':'header','required':True,'schema':{'type':'string','minLength':8,'maxLength':128},'example':'demo-result-0001','description':'Reuse for the same payload to replay safely. A different payload with the same key returns 409.'}]
   op['responses']['200']={'description':'Replay of the same saved result'}
   op['responses']['409']={'description':'IDEMPOTENCY_CONFLICT or invalid session state'}
  if path=='/auth/password':op['responses']={'204':{'description':'Password changed; other sessions revoked'},'400':{'description':'Invalid current password or input'}}
  response=responses.get((path,method))
  for code,r in op['responses'].items():
   if code.startswith('2') and code!='204':
    if not response:raise ValueError((path,method))
    r['content']={'application/json':{'schema':ref(response)}}
  if path=='/health':op['responses']['200']['content']['application/json']['example']={'status':'ok'}
  if path=='/partner/skills':
   op['responses']['403']={'description':'API key does not have skills:read scope'}
   op['responses']['429']={'description':'More than 60 requests in one minute for this API key; retry after the Retry-After header'}
   op['responses']['200']['content']['application/json']['example']={'skills':[{'code':'READING','maxLevel':3},{'code':'WRITING','maxLevel':2},{'code':'COUNTING','maxLevel':3},{'code':'INSTRUCTIONS','maxLevel':2},{'code':'ENGAGEMENT','maxLevel':1},{'code':'ROUTINE','maxLevel':1}]}
  if 'security' not in op:op['responses'].setdefault('401',{'description':'No valid caregiver session cookie'})
  if '{id}' in path:op['responses'].setdefault('404',{'description':'Malformed, missing, or inaccessible record'})
  if (path,method) in requests:op['responses'].setdefault('400',{'description':'Request fails the documented input validation'})
  if path=='/auth/register':op['responses']['409']={'description':'EMAIL_TAKEN'}
  if path.endswith('/caregivers') and method=='post':op['responses'].update({'403':{'description':'Only the profile owner can share access'},'409':{'description':'Caregiver already has access'}})
  if path.endswith('/{caregiverId}'):op['responses'].update({'403':{'description':'Only the profile owner can remove another caregiver'},'409':{'description':'OWNER_ACCESS_REQUIRED: the profile owner keeps access'}})
  if path.endswith('/report'):
   op['parameters']=[{'name':n,'in':'query','schema':{'type':'string','format':'date'},'example':e,'description':x} for n,e,x in [('from','2026-11-11','First day (Asia/Jakarta). Defaults to 29 days before to.'),('to','2026-12-10','Last day (Asia/Jakarta). Defaults to today; the period is at most one year.')]]
   op['responses']['400']={'description':'Invalid dates, from after to, or a period over one year'}
  if path.endswith('/notes') and method=='post':op['responses']['422']={'description':'Referenced session does not belong to this child'}
  op['responses'].setdefault('500',{'description':'Unexpected service or database error'})
  for code,r in op['responses'].items():
   if not code.startswith('2'):r['content']={'application/json':{'schema':ref('Error'),'example':{'error':{'code':{'400':'VALIDATION_ERROR','401':'INVALID_API_KEY' if path=='/partner/skills' else 'UNAUTHENTICATED','403':'INSUFFICIENT_SCOPE' if path=='/partner/skills' else 'OWNER_REQUIRED','404':'NOT_FOUND','429':'RATE_LIMITED','500':'INTERNAL_ERROR'}.get(code,'REQUEST_REJECTED'),'message':r['description']}}}}
p.write_text(json.dumps(api,indent=2)+'\n')
# Postman uses the browser-independent cookie jar and a local empty API-key variable.
items=[]
for path,item in api['paths'].items():
 for method,op in item.items():
  if method not in ['get','post','patch','delete','put']:continue
  endpoint=re.sub(r'{(.*?)}',lambda m:'{{'+m[1]+'}}',path)
  headers=[]
  if path=='/partner/skills':headers.append({'key':'X-API-Key','value':'{{partner_api_key}}','type':'text'})
  if path.endswith('/results'):headers.append({'key':'Idempotency-Key','value':'{{$guid}}','type':'text'})
  req={'method':method.upper(),'header':headers,'url':'{{base_url}}'+endpoint,'description':op['summary']}
  if 'requestBody' in op:
   req['header'].append({'key':'Content-Type','value':'application/json','type':'text'})
   req['body']={'mode':'raw','raw':json.dumps(op['requestBody']['content']['application/json']['example'],indent=2),'options':{'raw':{'language':'json'}}}
  if path in ['/materials','/activities']:req['url']+='?skill=READING&level=1'
  items.append({'name':op['summary'],'request':req})
collection={'info':{'name':'NEX LangkahBelajar API','description':'Use synthetic data. Register/login to populate the cookie jar. Fill partner_api_key locally; it is intentionally blank.','schema':'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'},'variable':[{'key':'base_url','value':'https://nex.stei.site/api'},{'key':'partner_api_key','value':''},{'key':'id','value':''},{'key':'stepId','value':''},{'key':'skillCode','value':'READING'}],'item':items}
(root/'docs/postman_collection.json').write_text(json.dumps(collection,indent=2)+'\n')
print(f'Completed {len(items)} operations with {len(schemas)} component schemas.')
