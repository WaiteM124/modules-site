import type { APIRoute } from "astro";
import { handleGetModule } from "../../../lib/handlers";

export const prerender = false;

export const GET: APIRoute = ({ params, locals }) => handleGetModule(params.slug, locals.runtime.env);
