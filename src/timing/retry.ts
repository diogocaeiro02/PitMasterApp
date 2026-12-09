export function retryDelay(attempt:number):number {
  return Math.min(30_000,2000*Math.pow(2,Math.min(4,Math.max(0,attempt))))
}

