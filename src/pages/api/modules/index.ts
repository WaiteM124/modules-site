import type { APIRoute } from "astro";
import { handleListModules } from "../../../lib/handlers";

export const prerender = false;

export const GET: APIRoute = ({ url, locals }) => handleListModules(url, locals.runtime.env);
