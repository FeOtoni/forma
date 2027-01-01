import {loadJournal,saveJournal} from './storage.js'

// A private onboarding preset is delivered only to the matching signed-in account.
export async function openProfile(req,env,owner){
 const current=await loadJournal(env,owner)
 if(!env.FORMA_PROFILE_START)return current
 const preset=JSON.parse(env.FORMA_PROFILE_START)
 const email=req.headers.get('oai-authenticated-user-email')?.trim().toLowerCase()
 if(!email||email!==preset.email?.toLowerCase()||current.data?.onboardingVersion>=preset.version)return current
 let next=structuredClone(current.data??{logs:[],goal:3})
 next.height=preset.height
 if(!next.target&&!next.factor)next.factor=preset.factor
 next.objective="definition"
 next.distribution=preset.distribution
 next.onboardingVersion=preset.version
 let row=next.logs.find(r=>r.date===preset.date)
 if(!row){row={date:preset.date};next.logs.push(row);next.logs.sort((a,b)=>a.date.localeCompare(b.date))}
 row.w??=preset.weight
 const result=await saveJournal(env,owner,current.rev,next)
 return result.conflict?loadJournal(env,owner):{rev:result.rev,data:next}
}
