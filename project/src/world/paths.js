import {cottageBlocks as cottages} from './maps/pasture.js'
import {townBlocks} from './maps/oldtown.js'
import {harborBlocks} from './maps/harbor.js'
export {cottages}
// Shared centre lines for the walking paths and the hand-drawn chart.
export const villageTrail=z=>-1.58+1.13*Math.sin((z-52)*.236)-.145*Math.max(0,z-52)**2
export const paths=[
 null,
 [[[-1.6,4],[-1,10],[2,14],[3,22]],
  [[2,14],[-7,16],[-15,15],[-24,19],[-36,23]],
  [[2,14],[10,17],[20,17],[28,21],[31,28],[33,34]],
  [[-36,23],[-48,26],[-59,39],[-57,60],[-47,75],[-23,85],[3,84],[27,76],[39,62],[46,47],[33,34]]],
 [[[-1.6,4],[-1.6,13],[-4,21],[-3,38],[-2,50],[1,58],[12,62]],
  [[-4,21],[-13,22],[-23,26],[-26,36],[-16,42],[-3,38]],
  [[-4,21],[5,20],[14,23],[21,23],[23,33],[11,39],[-3,38]]],
 [[[-1.6,4],[-1.6,15],[-1.6,20],[8,20]],[[-1.6,20],[-22,20],[-22,9],[-22,-10],[-32,-10]],
 [[-1.6,4],[-1.6,-10],[-22,-10]],[[-22,20],[-66,20]],[[8,20],[68,20]]]
]
// X, Z, half-width, half-depth in the same coordinate system as the map.
export const blocks=[
 [[-36,-27,2.28,2.28],[39,-13,.98,.98],[17,42,1.5,1.33],...cottages],
 [[-36,23,2.35,2.35],[33,34,3.29,2.68]],
 townBlocks,
 harborBlocks
]
