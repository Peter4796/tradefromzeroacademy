import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { deleteAttachment, readAttachment } from "@/lib/journal/attachments-service";
import { getAttachmentStore } from "@/lib/storage/attachment-store";
import { isSameOrigin, safeFilename } from "@/lib/journal/request-guard";

export const runtime = "nodejs";

const PRIVATE = { "Cache-Control": "private, no-store, max-age=0", "X-Content-Type-Options": "nosniff" };

/**
 * Returns a screenshot to its owner only. Another user, or a missing id, gets the same 404, so the response does not
 * reveal that a file exists. The bytes are served as the stored image type, never as HTML.
 */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user || !user.emailVerified) return NextResponse.json({ error: "Not found." }, { status: 404, headers: PRIVATE });
  const { id } = await params;
  const file = await readAttachment(await getDb(), getAttachmentStore(), user.userId, id);
  if (!file) return NextResponse.json({ error: "Not found." }, { status: 404, headers: PRIVATE });
  return new Response(Buffer.from(file.bytes), {
    status: 200,
    headers: {
      ...PRIVATE,
      "Content-Type": file.mimeType,
      "Content-Disposition": `inline; filename="${safeFilename(file.displayName)}"`,
      "Content-Length": String(file.bytes.length),
    },
  });
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: "Request refused." }, { status: 403, headers: PRIVATE });
  const user = await currentUser();
  if (!user || !user.emailVerified) return NextResponse.json({ error: "Not found." }, { status: 404, headers: PRIVATE });
  const { id } = await params;
  const result = await deleteAttachment(await getDb(), getAttachmentStore(), user.userId, id);
  if (!result.ok) return NextResponse.json({ error: "Not found." }, { status: 404, headers: PRIVATE });
  return NextResponse.json({ ok: true }, { headers: PRIVATE });
}
