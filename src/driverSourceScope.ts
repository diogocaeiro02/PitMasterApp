/** Separate private races from team races before loading their snapshots. */
export function scopedDriverRaces<T extends {team_id:string|null|undefined}>(records:T[],teamId:string):T[]{
 return records.filter(record=>teamId==='personal'?!record.team_id:record.team_id===teamId)
}

/** Private profiles show only the account owner; team profiles show active members. */
export function visibleDriverIds(userId:string,teamId:string,memberships:{user_id:string;team_id:string}[]):Set<string>{
 if(teamId==='personal')return new Set([userId])
 return new Set(memberships.filter(m=>m.team_id===teamId).map(m=>m.user_id))
}
