import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { MgLoading, MgNotice } from "../MgState";
import { Bidi } from "../system/MgmtSystemPage";
import { dm, today } from "../plan/plan";
import { CHANNEL, dayOf, heList, isStale, lastDay, useDist, type Dist, type Out } from "./distribution";
import "../system/system.css";
import "../plan/plan.css";
import "./distribution.css";

/** Loads the numbers once per screen and draws the non-data states the same way everywhere. */
export function WithDist({ children }: { children: (d: Dist) => ReactNode }) {
  const st = useDist();
  if (st.error != null) return <section className="mg-panel"><MgNotice error={st.error} onRetry={st.reload} /></section>;
  return st.data ? <>{children(st.data)}</> : <MgLoading />;
}

export const DistBack = () => <Link className="sy-backlink" to="/m/distribution"><span aria-hidden="true">›</span> להפצה</Link>;

/** Which week the numbers are about; when the builder stopped, that is said here, on every screen. */
export function Head({ d, title, week }: { d: Dist; title: string; week?: boolean }) {
  return (
    <div className="mg-page-head"><div className="mg-head-text">
      {week && <p className="pl-kicker">הפצה, <bdi>7</bdi> ימים, עד {lastDay(d) >= today(new Date(Date.now() - 864e5)) ? "אתמול " : ""}<bdi>{dm(lastDay(d))}</bdi></p>}
      <h1><Bidi t={title} /></h1>
      {isStale(d, today()) && <p className="mg-sub mg-stale">המספרים לא התעדכנו מאז <bdi>{dm(dayOf(d.updated))}</bdi>.</p>}
    </div></div>
  );
}

export const N = ({ v }: { v: number }) => <bdi>{v.toLocaleString("en-US")}</bdi>;
export const Where = ({ o }: { o: Out }) => <><bdi>{dm(o.day)}</bdi>, {heList(o.parts.map((p) => CHANNEL[p.channel] ?? p.channel))}</>;

export const SentTo = ({ o }: { o: Out }) => (o.of != null && o.of > 1 ? <>, נשלח ל־<bdi>{o.of}</bdi> קבוצות</> : null);
export const ListNote = ({ t }: { t: string }) => (t ? <p className="sy-s di-lede"><Bidi t={t} /></p> : null);

/** "הודעה" alone says nothing: the builder never copies a message's words, so the screen says to whom it went. One spelling of Itra on every screen. */
export const titleOf = (o: Out) => (o.title === "הודעה" && (o.of ?? 0) > 1 ? "הודעה לקבוצות" : o.title.replace(/^עיטרא/, "עטרא"));
