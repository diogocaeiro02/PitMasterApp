export function closestRacers<T extends {kart:string}>(racers:T[],selectedKart:string,around=2):T[]{
  const index=racers.findIndex(r=>r.kart===selectedKart)
  if(index<0)return racers.slice(0,around*4)
  return racers.slice(Math.max(0,index-around),Math.min(racers.length,index+around+1))
}
