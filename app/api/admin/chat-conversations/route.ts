import { NextResponse, type NextRequest } from "next/server";
import { isAdminRequest } from "../../../../lib/adminAuth";
import { deleteChatConversations, getChatConversations, isValidConversationId } from "../../../../lib/chatStore";

export async function GET(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  return NextResponse.json(await getChatConversations());
}

// DELETE ?id=<conversation id> removes one conversation; without an id it removes all of them.
export async function DELETE(request: NextRequest) {
  if (!isAdminRequest(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const id = request.nextUrl.searchParams.get("id");
  if (id !== null && !isValidConversationId(id)) {
    return NextResponse.json({ error: "Invalid id" }, { status: 400 });
  }
  await deleteChatConversations(id ?? undefined);
  return NextResponse.json({ ok: true });
}
