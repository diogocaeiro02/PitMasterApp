export function shouldCelebrate(input:{sessionFinished:boolean; oursCrossed:boolean; alreadyCelebrated:boolean; live:boolean}):boolean {
  return input.sessionFinished&&input.oursCrossed&&!input.alreadyCelebrated&&input.live
}
