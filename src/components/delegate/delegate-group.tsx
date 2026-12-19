"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  BookOpen,
  Copy,
  Crown,
  DoorOpen,
  Feather,
  KeyRound,
  Loader2,
  LockKeyhole,
  RotateCcw,
  Share2,
  ShieldCheck,
  Trash2,
  UserPlus,
  Users,
} from "lucide-react";
import { useAuth } from "@/components/auth-provider";
import { Divider } from "@/components/ornaments";
import styles from "@/components/alumni-registry.module.css";
import { delegateConfig } from "@/lib/delegate/config";
import { DelegateTicket } from "./delegate-ticket";
import type { DelegateMember } from "@/lib/delegate/status";
import { DelegateChamber, Letter, Parchment, ParchmentNotice, WaxSeal } from "./delegate-chamber";
import { useDelegateGroup, type GroupMode } from "./use-delegate-group";
import { sanitizePhoneInput, sanitizeTextInput } from "./validation";
import ds from "./delegate.module.css";

type Group = ReturnType<typeof useDelegateGroup>;

const initial = (name: string) => (name.trim()[0] || "?").toUpperCase();

function MemberRow({ member, owner = false }: { member: DelegateMember; owner?: boolean }) {
  return (
    <li className={ds.member}>
      <span className={ds.memberAvatar} aria-hidden="true">{initial(member.name || member.email)}</span>
      <div>
        <b>
          {member.name || member.email}
          {owner && <small>Captain</small>}
        </b>
        {member.email && <span>{member.email}</span>}
        {(member.phone || member.college) && (
          <span>{[member.phone, member.college].filter(Boolean).join(" · ")}</span>
        )}
      </div>
    </li>
  );
}

/** Left page: the room ledger when in a room, otherwise how groups work. */
function RoomLedger({ group }: { group: Group }) {
  const { membership, room } = group;

  if (!membership.roomId) {
    return (
      <Letter folio="BY OWL POST · FOR COLLEGE CONTINGENTS" page="I / XXVII">
        <p className={ds.letterLead}>Travel as one fellowship</p>
        <h2 className={ds.letterTitle}>
          Raise your banner.<br /><em>Bring your people.</em>
        </h2>
        <ol className={ds.stepList}>
          <li><strong>The captain creates a room</strong> and receives a {delegateConfig.roomIdLength}-character room code.</li>
          <li><strong>Share the code</strong> with your contingent — each member joins with it.</li>
          <li><strong>The captain pays once</strong> for the whole room, sealing every pass together.</li>
        </ol>
        <p className={ds.letterBody}>
          Members can leave before payment; only the captain can delete the room or pay.
        </p>
        <Divider />
        <Link href="/delegate-registration" className={styles.pensieveLink}>
          <UserPlus size={15} /> Travelling alone? Take an individual pass
        </Link>
      </Letter>
    );
  }

  return (
    <Letter folio="THE ROOM LEDGER" page="I / XXVII">
      <p className={ds.letterLead}>{membership.isOwner ? "Your contingent" : "You travel with"}</p>
      <h2 className={ds.letterTitle}>
        The fellowship <em>gathers.</em>
      </h2>
      <div className={ds.roomCode}>
        <small>Room code</small>
        <code>{membership.roomId}</code>
        <div className={ds.roomCodeActions}>
          <button type="button" className={ds.linkButton} onClick={() => void group.copyRoomId()}>
            <Copy size={13} /> {group.copied ? "Copied!" : "Copy code"}
          </button>
          <button type="button" className={ds.linkButton} onClick={() => void group.shareRoomId()}>
            <Share2 size={13} /> Share
          </button>
        </div>
      </div>
      <div className={ds.memberHeading}>
        <span>Members · {group.memberCount} / {delegateConfig.maxGroupSize}</span>
        <button type="button" className={ds.linkButton} onClick={() => void group.refreshRoom()} disabled={group.busy}>
          <RotateCcw size={12} className={group.busy ? ds.spin : undefined} /> Refresh
        </button>
      </div>
      <ul className={ds.memberList} aria-live="polite">
        {room?.owner && <MemberRow member={room.owner} owner />}
        {room?.users.map((member, i) => (
          <MemberRow key={member.uid || member.email || i} member={member} />
        ))}
      </ul>
      {room && room.users.length === 0 && (
        <p className={ds.emptyMembers}>No members have joined yet. Share the room code to gather your fellowship.</p>
      )}
    </Letter>
  );
}

const MODES: Array<{ id: GroupMode; label: string; Icon: typeof Crown }> = [
  { id: "create", label: "Create a room", Icon: Crown },
  { id: "join", label: "Join a room", Icon: KeyRound },
];

function GroupForm({ group }: { group: Group }) {
  const { form, fieldErrors, mode, busy } = group;
  const blocked = group.soloConfirmed;
  const field = (name: "name" | "phone" | "college", label: string, props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className={`${styles.field} ${name === "name" ? styles.fullField : ""}`}>
      <div className={styles.fieldLabel}>
        <label htmlFor={`group-${name}`}>{label}</label>
      </div>
      <input
        id={`group-${name}`}
        name={name}
        value={form[name]}
        onChange={(e) =>
          group.updateField(
            name,
            name === "phone" ? sanitizePhoneInput(e.target.value) : sanitizeTextInput(e.target.value, name),
          )
        }
        aria-invalid={Boolean(fieldErrors[name])}
        aria-describedby={fieldErrors[name] ? `group-${name}-error` : undefined}
        disabled={busy || blocked}
        required
        {...props}
      />
      {fieldErrors[name] && <p id={`group-${name}-error`} className={ds.fieldError}>{fieldErrors[name]}</p>}
    </div>
  );

  return (
    <>
      {blocked && (
        <ParchmentNotice
          tone="warning"
          icon={<ShieldCheck size={15} />}
          action={<Link href="/delegate-registration">View pass</Link>}
        >
          You already hold an individual delegate pass, so you cannot create or join a group.
        </ParchmentNotice>
      )}
      <div className={ds.modeTabs} role="tablist" aria-label="Group registration mode">
        {MODES.map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`group-tab-${id}`}
            aria-selected={mode === id}
            aria-controls="group-panel"
            className={ds.modeTab}
            onClick={() => group.setMode(id)}
            disabled={busy}
          >
            <Icon size={13} /> {label}
          </button>
        ))}
      </div>
      <form
        id="group-panel"
        role="tabpanel"
        aria-labelledby={`group-tab-${mode}`}
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          void (mode === "create" ? group.createRoom() : group.joinRoom());
        }}
      >
        <div className={styles.fields}>
          {field("name", "Full Name", { autoComplete: "name", placeholder: "As written on your college ID", maxLength: 80 })}
          {field("phone", "Contact Number", { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "e.g. +91 98765 43210", maxLength: 25 })}
          {field("college", "College / Institute", { autoComplete: "organization", placeholder: "Your academy of study", maxLength: 160 })}
          {mode === "join" && (
            <div className={`${styles.field} ${styles.fullField}`}>
              <div className={styles.fieldLabel}>
                <label htmlFor="group-roomId">Room Code</label>
                <small>{form.roomId.length}/{delegateConfig.roomIdLength}</small>
              </div>
              <input
                id="group-roomId"
                name="roomId"
                className={ds.roomInput}
                value={form.roomId}
                onChange={(e) => group.updateField("roomId", e.target.value)}
                autoComplete="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder="Code shared by your captain"
                maxLength={delegateConfig.roomIdLength}
                aria-invalid={Boolean(fieldErrors.roomId)}
                aria-describedby={fieldErrors.roomId ? "group-roomId-error" : undefined}
                disabled={busy || blocked}
                required
              />
              {fieldErrors.roomId && <p id="group-roomId-error" className={ds.fieldError}>{fieldErrors.roomId}</p>}
            </div>
          )}
        </div>
        <button className={styles.waxButton} type="submit" disabled={busy || blocked}>
          <WaxSeal small />
          <span>{busy ? "CASTING…" : mode === "create" ? "CREATE MY ROOM" : "JOIN THIS ROOM"}</span>
          {busy ? <Loader2 size={15} className={ds.spin} aria-hidden="true" /> : mode === "create" ? <Crown size={15} aria-hidden="true" /> : <DoorOpen size={15} aria-hidden="true" />}
        </button>
      </form>
    </>
  );
}

function RoomActions({ group }: { group: Group }) {
  const { membership, busy, roomPaid } = group;

  if (roomPaid) {
    return (
      <div className={ds.confirmed}>
        <WaxSeal />
        <div className={ds.confirmedStamp}>PAID &amp; VERIFIED</div>
        <p>Every pass in this room is sealed. See you at BIT Patna!</p>
        <DelegateTicket />
      </div>
    );
  }

  if (membership.isOwner) {
    return (
      <>
        <p className={styles.formIntro}>
          When your fellowship has gathered, pay once for the whole room: ₹{delegateConfig.fees.standard} × {group.memberCount || 1} ={" "}
          ₹{(delegateConfig.fees.standard * (group.memberCount || 1)).toLocaleString("en-IN")}. A room holds up to {delegateConfig.maxGroupSize} delegates. Members can no longer leave after payment.
        </p>
        <button className={styles.waxButton} type="button" onClick={() => void group.pay()} disabled={busy}>
          <WaxSeal small />
          <span>{busy ? "OPENING THE GRINGOTTS VAULT…" : `PAY FOR ${group.memberCount || 1} ${group.memberCount === 1 ? "PASS" : "PASSES"}`}</span>
          {busy ? <Loader2 size={15} className={ds.spin} aria-hidden="true" /> : <ShieldCheck size={15} aria-hidden="true" />}
        </button>
        <div className={ds.secondaryRow}>
          <button type="button" className={`${ds.linkButton} ${ds.dangerButton}`} onClick={() => void group.deleteRoom()} disabled={busy}>
            <Trash2 size={13} /> Delete room
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      <ParchmentNotice tone="info" icon={<Users size={15} />}>
        You have joined this room. Your captain completes the payment for the whole contingent.
      </ParchmentNotice>
      <div className={ds.secondaryRow}>
        <button type="button" className={`${ds.linkButton} ${ds.dangerButton}`} onClick={() => void group.leaveRoom()} disabled={busy}>
          <DoorOpen size={13} /> Leave room
        </button>
      </div>
    </>
  );
}

function GroupDesk() {
  const group = useDelegateGroup();
  const pathname = usePathname();
  const { phase, membership } = group;

  return (
    <>
      <div className={styles.welcomeStack}>
        <RoomLedger group={group} />
      </div>
      <Parchment
        folio={<><Feather size={13} /> THE CONTINGENT PARCHMENT</>}
        page="II / XXVII"
        labelledBy="group-delegate-title"
      >
        <div className={styles.formHeading}>
          <div>
            <p className={styles.letterKicker}>Group delegate pass</p>
            <h2 id="group-delegate-title">
              {membership.roomId ? <>Your <em>room.</em></> : <>Gather your <em>fellowship.</em></>}
            </h2>
          </div>
          <Users size={32} strokeWidth={1} aria-hidden="true" />
        </div>

        {phase === "auth" || phase === "loading" ? (
          <ParchmentNotice icon={<Loader2 size={15} className={ds.spin} />}>
            {phase === "auth" ? "Reading your castle key…" : "Searching the castle for your room…"}
          </ParchmentNotice>
        ) : phase === "guest" ? (
          <ParchmentNotice
            icon={<LockKeyhole size={15} />}
            action={<Link href={`/login?next=${encodeURIComponent(pathname)}`}><LockKeyhole size={13} />Sign in</Link>}
          >
            Sign in with your verified account to create or join a group room.
          </ParchmentNotice>
        ) : membership.roomId ? (
          <RoomActions group={group} />
        ) : group.blocked ? (
          <ParchmentNotice tone="info" icon={<ShieldCheck size={15} />}>
            {group.blocked}
          </ParchmentNotice>
        ) : (
          <GroupForm group={group} />
        )}

        {group.notice && <ParchmentNotice tone="info" icon={<BookOpen size={15} />}>{group.notice}</ParchmentNotice>}
        {group.error && <ParchmentNotice tone="error" icon={<AlertTriangle size={15} />}>{group.error}</ParchmentNotice>}
        <p className={styles.privacyNote}>
          Room details refresh automatically while this page is open.
        </p>
      </Parchment>
    </>
  );
}

export function DelegateGroup() {
  const { user } = useAuth();
  return (
    <DelegateChamber
      kicker="TECHNIKA ’27 · BIT PATNA · DELEGATE ENCLAVE"
      title="Group"
      emphasis="Registration"
      copy={<>Your college. Your colours. Your moment.<br />Bring the whole contingent to the conclave.</>}
      volume="THE COLLEGE CONTINGENT"
      backHref="/delegate"
      backLabel="Return to the enclave"
      footnote="A room keeps your contingent together — one captain, one payment, every pass sealed."
    >
      {/* Keyed by account so a sign-out or account switch clears room state. */}
      <GroupDesk key={user?.id || "guest"} />
    </DelegateChamber>
  );
}
