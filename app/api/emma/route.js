import { verifyUser } from "@/lib/userStore";
import { addNote, loadChat, loadNotes, removeNote, saveChat } from "@/lib/emmaStore";

export const dynamic = "force-dynamic";

// Trí nhớ của Emma: mỗi người chỉ đọc và sửa được phần của chính mình (tên lấy từ phiên).
const mine = (handler) => async (request) => {
  try {
    const me = await verifyUser(request);
    if (!me) return Response.json({ error: "Phiên đăng nhập đã hết, vui lòng đăng nhập lại." }, { status: 401 });
    return Response.json(await handler(me.u, request));
  } catch (e) {
    return Response.json({ error: e.message }, { status: 400 });
  }
};

export const GET = mine(async (u) => {
  const [chat, notes] = await Promise.all([loadChat(u), loadNotes(u)]);
  return { chat, notes };
});
export const PUT = mine(async (u, request) => {
  await saveChat(u, (await request.json()).chat);
  return { ok: true };
});
export const POST = mine(async (u, request) => ({ notes: await addNote(u, (await request.json()).text) }));
export const DELETE = mine(async (u, request) => ({ notes: await removeNote(u, (await request.json()).id) }));
