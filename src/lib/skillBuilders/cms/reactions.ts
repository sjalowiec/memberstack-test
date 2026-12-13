import {
  loadSkillBuilderReactionTotals,
  type SkillBuilderReactionTotals,
} from "../skillBuilderReactionsAggregate";
import { listSkillBuilders, type SkillBuilderRepository } from "./store";

function emptyCounts(): SkillBuilderReactionTotals["byReaction"] {
  return { did_it: 0, will_try: 0, need_help: 0 };
}

/** Reaction totals for Watson-created Skill Builders. Visitor ids are not included. */
export async function loadCmsSkillBuilderReactionTotals(
  repo?: SkillBuilderRepository,
): Promise<SkillBuilderReactionTotals[]> {
  const records = await listSkillBuilders(repo);
  const rows: SkillBuilderReactionTotals[] = [];
  for (const record of records) {
    const title = record.title.trim() || "Untitled";
    try {
      const totals = await loadSkillBuilderReactionTotals(record.reactionId);
      rows.push({
        skillBuilderId: totals.skillBuilderId || record.reactionId,
        title,
        total: totals.total,
        byReaction: totals.byReaction,
      });
    } catch {
      rows.push({
        skillBuilderId: record.reactionId,
        title,
        total: 0,
        byReaction: emptyCounts(),
      });
    }
  }
  return rows;
}
