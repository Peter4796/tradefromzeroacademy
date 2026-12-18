import { screenshotUploadsEnabled, SCREENSHOTS_UNAVAILABLE_MESSAGE } from "@/lib/journal/attachments-policy";
import { NextResponse, type NextRequest } from "next/server";
import { getDb } from "@/db/client";
import { currentUser } from "@/lib/auth/session-cookie";
import { addAttachment, listAttachments } from "@/lib/journal/attachments-service";
import { MAX_ATTACHMENT_BYTES, ATTACHMENT_KINDS } from "@/lib/journal/attachments-policy";
import { getAttachmentStore } from "@/lib/storage/attachment-store";
import { isSameOrigin } from "@/lib/journal/request-guard";

export const runtime = "nodejs";

const PRIVATE = { "Cache-Control": "private, no-store, max-age=0" };

/** Lists screenshots for one of the owner's trades. */
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const user = await currentUser();
  if (!user || !user.emailVerified) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: PRIVATE });
  if (!screenshotUploadsEnabled()) return NextResponse.json({ error: SCREENSHOTS_UNAVAILABLE_MESSAGE }, { status: 503, headers: PRIVATE });
  const { id } = await params;
  const rows = await listAttachments(await getDb(), user.userId, id);
  return NextResponse.json({ attachments: rows }, { headers: PRIVATE });
}

/** Uploads one screenshot to one of the owner's trades. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  if (!isSameOrigin(req)) return NextResponse.json({ error: "Request refused." }, { status: 403, headers: PRIVATE });
  const user = await currentUser();
  if (!user || !user.emailVerified) return NextResponse.json({ error: "Sign in required." }, { status: 401, headers: PRIVATE });
  const { id } = await params;

  // Refuse oversized bodies before reading them into memory.
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_ATTACHMENT_BYTES + 64 * 1024) {
    return NextResponse.json({ error: "The file is larger than 5 MB." }, { status: 413, headers: PRIVATE });
  }

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "Choose an image file." }, { status: 400, headers: PRIVATE });
  if (file.size > MAX_ATTACHMENT_BYTES) return NextResponse.json({ error: "The file is larger than 5 MB." }, { status: 413, headers: PRIVATE });

  const kindRaw = String(form?.get("kind") ?? "other");
  const kind = (ATTACHMENT_KINDS as readonly string[]).includes(kindRaw) ? kindRaw : "other";
  const bytes = new Uint8Array(await file.arrayBuffer());
  const result = await addAttachment(await getDb(), getAttachmentStore(), user.userId, id, {
    kind,
    displayName: file.name,
    bytes,
  });
  if (!result.ok) {
    const status = result.reason === "not_found" ? 404 : 400;
    return NextResponse.json({ error: result.message }, { status, headers: PRIVATE });
  }
  return NextResponse.json({ attachment: { id: result.attachment.id, kind: result.attachment.kind, displayName: result.attachment.displayName } }, { status: 201, headers: PRIVATE });
}
