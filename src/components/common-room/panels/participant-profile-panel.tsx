import type { ReactNode } from "react";
import { useRegisteredEvents } from "@/components/events/use-registered-events";
import { houseThemes } from "@/lib/houses";
import { unavailableSources } from "@/lib/common-room/content";
import type { RoomParticipant } from "@/lib/common-room/types";
import styles from "../common-room.module.css";

export function ParticipantProfilePanel({ participant, accountActions }: { participant: RoomParticipant; accountActions: ReactNode }) {
  const { loading, error, registrations } = useRegisteredEvents(participant.id);
  return <article>
    <p>Your own account details, kept here in your travelling chest.</p>
    <dl className={styles.profile}>{[["Display name", participant.displayName], ["Your email", participant.email || "Not available"], ["Assigned house", houseThemes[participant.house].name], ["College", participant.college || "Not provided"]].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    <section className={styles.notice}>
      <h4>Registered events</h4>
      {loading || error ? (
        <p role="status">{loading ? "Loading your registered events…" : "Could not load your registered events."}</p>
      ) : registrations.length === 0 ? (
        <p>You have no registered events yet.</p>
      ) : (
        <ul>
          {registrations.map(({ id, event, status }) => (
            <li key={id}>
              <strong>{event?.name ?? id}</strong>
              {" · "}{[event?.date, event?.time, event?.venue, status].filter((value) => value && value !== "TBD").join(" · ")}
            </li>
          ))}
        </ul>
      )}
    </section>
    <section className={styles.notice}><h4>Participation history</h4><p>{unavailableSources.history.message}</p></section>
    <div className={styles.profileActions}>{accountActions}</div>
  </article>;
}
