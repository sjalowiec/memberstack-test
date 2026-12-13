/**
 * Skill Builder help requests. Creates a Contact Message and notifies Sue.
 * Does not change reaction totals.
 */
import { handleSkillBuilderHelpRequest } from "../../src/lib/skillBuilders/skillBuilderHelpServer";

export default function skillBuilderHelp(req: Request): Promise<Response> {
  return handleSkillBuilderHelpRequest(req);
}
