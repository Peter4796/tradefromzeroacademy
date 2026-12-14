import { devOutbox } from "@/lib/auth/email";

/**
 * Test-only: returns messages captured by the development email outbox so end-to-end tests can follow
 * verification and reset links. Responds 404 unless APP_ENV=test, and never in production.
 */
export const dynamic = "force-dynamic";

export function GET() {
  if (process.env.APP_ENV !== "test") return new Response(null, { status: 404 });
  return Response.json(devOutbox());
}
