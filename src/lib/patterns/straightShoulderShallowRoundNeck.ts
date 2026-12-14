/**
 * Shoulder-section alignment for a shallow back neckline.
 *
 * The straight-shoulder back short-row block uses this so an odd center does not
 * leave one shoulder long and the other short. Front bind-off instructions stay
 * on their own schedule.
 */

import { computeShallowBackNeckNeedleLayout } from "./legoBlocks/shallowBackNeckNeedleLayout";

/**
 * Put the larger neck-edge group on the larger shoulder section.
 * An odd center puts the extra needle on the right, which makes that shoulder smaller.
 * The edge split puts its extra stitch on the right as well. Those extras stack, so one
 * shoulder finishes short and the other finishes long. Swapping the groups cancels them.
 * Even centers already match and are left alone.
 */
export function alignShallowHoldGroupsToShoulderSections(
  bodyWidthStitches: number,
  centerHoldStitches: number,
  leftGroups: readonly number[],
  rightGroups: readonly number[],
): { leftGroups: number[]; rightGroups: number[] } {
  const left = [...leftGroups];
  const right = [...rightGroups];
  const layout = computeShallowBackNeckNeedleLayout(bodyWidthStitches, centerHoldStitches);
  const leftSection = layout.stitchCounts.leftShoulder;
  const rightSection = layout.stitchCounts.rightShoulder;
  const sum = (groups: readonly number[]) => groups.reduce((total, group) => total + group, 0);
  const leftEdge = sum(left);
  const rightEdge = sum(right);
  if (leftSection - leftEdge === rightSection - rightEdge && leftSection - leftEdge > 0) {
    return { leftGroups: left, rightGroups: right };
  }
  const swappedLeftFinish = leftSection - rightEdge;
  const swappedRightFinish = rightSection - leftEdge;
  if (swappedLeftFinish === swappedRightFinish && swappedLeftFinish > 0) {
    return { leftGroups: [...right], rightGroups: [...left] };
  }
  return { leftGroups: left, rightGroups: right };
}
