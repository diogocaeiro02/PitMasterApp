/** Per-device dashboard preference. No race data is stored here. */
export const DASHBOARD_LAYOUT_STORE='pitmaster-dashboard-layout-v1'
export const DASHBOARD_ITEMS=['lap','timing','copilot','proximity','pits'] as const
export type DashboardItem=typeof DASHBOARD_ITEMS[number]
export function readDashboardOrder(raw:string|null):DashboardItem[]{
  if(!raw)return [...DASHBOARD_ITEMS]
  try {const values=JSON.parse(raw);if(!Array.isArray(values))return [...DASHBOARD_ITEMS]
    const known=values.filter((v):v is DashboardItem=>DASHBOARD_ITEMS.includes(v))
    const safe=[...new Set(known)]
    return [...safe,...DASHBOARD_ITEMS.filter(v=>!safe.includes(v))]
  }catch{return [...DASHBOARD_ITEMS]}
}
export function reorderDashboard(order:DashboardItem[],from:DashboardItem,to:DashboardItem):DashboardItem[]{
  if(!order.includes(from)||!order.includes(to)||from===to)return [...order]
  const next=order.filter(v=>v!==from)
  next.splice(next.indexOf(to),0,from)
  return next
}
export function moveDashboard(order:DashboardItem[],id:DashboardItem,dir:-1|1):DashboardItem[]{
  const from=order.indexOf(id),to=from+dir
  if(from<0||to<0||to>=order.length)return [...order]
  const next=[...order];[next[from],next[to]]=[next[to],next[from]]
  return next
}

export const HERO_LAYOUT_STORE='pitmaster-hero-card-layout-v1'
export const HERO_ITEMS=['position','laps','projection'] as const
export type HeroItem=typeof HERO_ITEMS[number]
export function readHeroOrder(raw:string|null):HeroItem[]{
  if(!raw)return [...HERO_ITEMS]
  try {const values=JSON.parse(raw);if(!Array.isArray(values))return [...HERO_ITEMS]
    const known=values.filter((v):v is HeroItem=>HERO_ITEMS.includes(v))
    const safe=[...new Set(known)]
    return [...safe,...HERO_ITEMS.filter(v=>!safe.includes(v))]
  }catch{return [...HERO_ITEMS]}
}
