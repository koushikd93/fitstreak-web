// Router fallback tests (mock fetch) — run: node apitest/ai.test.mjs
const calls=[];let script=[];
globalThis.fetch=async(url,init)=>{const b=JSON.parse(init.body);calls.push(url.split('/')[2]+' '+b.model+(b.reasoning_format?'+hidden':'')+(b.reasoning_effort?'+low':''));const f=script.shift()||{st:500};
 return {ok:f.st===200,status:f.st,json:async()=>f.st===200?{choices:[{message:{content:f.c}}]}:{error:{code:f.code||'x',message:'m'}}}};
const run=async(name,env,sc,opts)=>{calls.length=0;script=sc;for(const k of ['GROQ_API_KEY','ZAI_API_KEY','GEMINI_API_KEY','OPENAI_API_KEY','AI_ORDER','CF_ACCOUNT_ID','CF_API_TOKEN','AI_ALLOW_PAID'])delete process.env[k];Object.assign(process.env,env);
 const m=await import('../api/_lib/ai.js?'+name);let r;try{r=await m.aiChat({headers:{}},{messages:[{role:'user',content:'x'}],json:true,...opts});r='OK '+r.provider+' '+r.model+' '+JSON.stringify(r.data)}catch(e){r='ERR '+e.message+' tried='+e.tried.join('|')}
 console.log('\n#',name,'\n ',r,'\n  calls:',calls.join(' > '))};
await run('vision groq ok',{GROQ_API_KEY:'g',ZAI_API_KEY:'z'},[{st:200,c:'<think>hmm</think>{"name":"Dal","cal":300}'}],{vision:true,privacy:'personal'});
await run('vision groq busy -> zai busy -> retry ok',{GROQ_API_KEY:'g',ZAI_API_KEY:'z',GEMINI_API_KEY:'k'},[{st:429},{st:429},{st:429,code:1305},{st:429,code:1305},{st:200,c:'{"name":"Poha","cal":250}'}],{vision:true,privacy:'personal'});
await run('text broken AI_ORDER, groq not set yet, zai busy, gemini ok',{ZAI_API_KEY:'z',GEMINI_API_KEY:'k',AI_ORDER:'"zai,gemini"'},[{st:429},{st:429},{st:200,c:'{"name":"Ice cream","cal":270}'}],{privacy:'anonymous'});
await run('photo, only gemini key -> clear error (photos never go to free gemini)',{GEMINI_API_KEY:'k'},[],{vision:true,privacy:'personal'});
await run('text groq first model 400 -> second model',{GROQ_API_KEY:'g'},[{st:400},{st:200,c:'{"a":1}'}],{privacy:'personal'});
