import type { APIRoute } from "astro";

import { handleSkillBuilderHelpRequest } from "../../lib/skillBuilders/skillBuilderHelpServer";

export const prerender = false;

/**
 * Skill Builder help stays in the Astro server so the save uses the same
 * Watson connection as Contact Messages. The standalone Netlify function
 * received a different deployed database configuration.
 */
export const POST: APIRoute = ({ request }) => handleSkillBuilderHelpRequest(request);
