"use client";

/**
 * Development-only, in-browser stand-in for the delegate backend, enabled with
 * NEXT_PUBLIC_DELEGATE_API=mock (never in production builds). It mirrors the
 * real endpoints closely enough to click through every portal state: solo
 * payment, creating/joining/leaving/deleting a room and paying for a group.
 * Joining an unknown room code creates a demo room so one account is enough.
 * State lives in localStorage; clear it with `localStorage.removeItem(KEY)`.
 */

const KEY = "technika27_delegate_mock";

interface MockMember {
  uid: string;
  name: string;
  email: string;
  phone: string;
  college: string;
}

interface MockState {
  users: Record<
    string,
    {
      status: "none" | "pending" | "confirmed";
      roomId: string;
      role: "owner" | "member" | "";
      details: Omit<MockMember, "uid">;
    }
  >;
  rooms: Record<string, { owner: MockMember; users: MockMember[]; status: string }>;
}

const read = (): MockState => {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "null");
    if (parsed && typeof parsed === "object") return parsed as MockState;
  } catch {
    /* fall through */
  }
  return { users: {}, rooms: {} };
};
const write = (state: MockState) => localStorage.setItem(KEY, JSON.stringify(state));

const newRoomId = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(15));
  return Array.from(bytes, (b) => chars[b % chars.length]).join("");
};

const res = (status: number, data: unknown) => ({ status, ok: status >= 200 && status < 300, data });
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

export async function mockDelegateRequest(
  method: string,
  path: string,
  body: Record<string, unknown> | undefined,
  identity: { userId: string; email: string },
) {
  await new Promise((r) => window.setTimeout(r, 450));
  const state = read();
  const me = state.users[identity.userId];
  const details = {
    name: str(body?.name) || me?.details.name || "",
    email: identity.email,
    phone: str(body?.phone) || me?.details.phone || "",
    college: str(body?.college) || me?.details.college || "",
  };
  const member: MockMember = { uid: identity.userId, ...details };

  if (method === "GET" && path === "/delegate/status/user") {
    if (!me) return res(404, { message: "No delegate record" });
    return res(200, {
      status: me.status,
      isOwner: me.role === "owner",
      isMember: me.role === "member",
      roomId: me.roomId,
      ...me.details,
    });
  }

  if (method === "GET" && path.startsWith("/delegate/status/room/")) {
    const roomId = decodeURIComponent(path.split("/").pop() || "");
    const room = state.rooms[roomId];
    return room ? res(200, { roomId, ...room }) : res(404, { message: "Room not found" });
  }

  if (method === "POST" && path === "/delegate/register/self") {
    if (me?.roomId) return res(409, { message: "You are already a member of a group delegate room." });
    state.users[identity.userId] = { status: "confirmed", roomId: "", role: "", details };
    write(state);
    return res(200, { status: "confirmed" });
  }

  if (method === "POST" && (path === "/delegate/create" || path === "/delegate/join")) {
    if (me?.roomId) return res(409, { message: "You are already a member of a room." });
    if (me?.status === "confirmed") return res(409, { message: "You are already registered as an individual delegate." });
    let roomId = str(body?.roomId);
    if (path === "/delegate/create") {
      roomId = newRoomId();
      state.rooms[roomId] = { owner: member, users: [], status: "none" };
    } else {
      // Demo convenience: unknown codes become a room owned by a mock captain.
      state.rooms[roomId] ??= {
        owner: { uid: "mock-owner", name: "Mock Captain", email: "captain@example.com", phone: "9000000000", college: "Demo College" },
        users: [],
        status: "none",
      };
      state.rooms[roomId].users.push(member);
    }
    state.users[identity.userId] = {
      status: "none",
      roomId,
      role: path === "/delegate/create" ? "owner" : "member",
      details,
    };
    write(state);
    return res(200, { roomId });
  }

  if (method === "DELETE" && path === "/delegate/leave") {
    const room = me?.roomId ? state.rooms[me.roomId] : undefined;
    if (!me || !room) return res(404, { message: "You are not in a room." });
    if (me.role === "owner") return res(400, { message: "Owners must delete the room instead." });
    room.users = room.users.filter((u) => u.uid !== identity.userId);
    delete state.users[identity.userId];
    write(state);
    return res(200, { message: "Left room" });
  }

  if (method === "DELETE" && path === "/delegate/delete") {
    const roomId = me?.roomId || "";
    const room = state.rooms[roomId];
    if (!room || me?.role !== "owner") return res(403, { message: "Only the room owner can delete it." });
    for (const u of room.users) delete state.users[u.uid];
    delete state.users[identity.userId];
    delete state.rooms[roomId];
    write(state);
    return res(200, { message: "Room deleted" });
  }

  if (method === "POST" && path === "/delegate/register/group") {
    const room = me?.roomId ? state.rooms[me.roomId] : undefined;
    if (!room || me?.role !== "owner") return res(403, { message: "Only the room owner can pay." });
    room.status = "confirmed";
    for (const u of [room.owner, ...room.users]) {
      const entry = state.users[u.uid];
      if (entry) entry.status = "confirmed";
    }
    write(state);
    return res(200, { status: "confirmed" });
  }

  return res(404, { message: `Mock: no handler for ${method} ${path}` });
}
