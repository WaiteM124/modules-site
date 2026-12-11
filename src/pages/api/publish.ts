import type { APIRoute } from "astro";
import { handlePublish } from "../../lib/handlers";

export const prerender = false;

export const POST: APIRoute = ({ request, locals }) => handlePublish(request, locals.runtime.env);
