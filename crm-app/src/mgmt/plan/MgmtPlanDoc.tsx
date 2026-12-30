import { useParams } from "react-router-dom";
import { Bidi } from "../system/MgmtSystemPage";
import { MgNotice } from "../MgState";
import { PlanBack, WithPlan } from "./PlanParts";
import type { Block, Run } from "./plan";

const Text = ({ r }: { r: Run[] }) => (
  <>{r.map((x, i) => (x.href?.startsWith("https://") || x.href?.startsWith("http://") ? <a key={i} href={x.href} target="_blank" rel="noreferrer"><Bidi t={x.t} /></a> : x.b ? <b key={i}><Bidi t={x.t} /></b> : <Bidi key={i} t={x.t} />))}</>
);

function One({ b }: { b: Block }) {
  if (b.r) return b.h === 1 ? <h1><Text r={b.r} /></h1> : b.h === 2 ? <h2><Text r={b.r} /></h2> : <h3><Text r={b.r} /></h3>;
  if (b.p) return <p><Text r={b.p} /></p>;
  if (b.q) return <blockquote><Text r={b.q} /></blockquote>;
  if (b.ul) return <ul>{b.ul.map((x, i) => <li key={i}><Text r={x} /></li>)}</ul>;
  if (b.ol) return <ol>{b.ol.map((x, i) => <li key={i}><Text r={x} /></li>)}</ol>;
  if (b.head && b.rows) {
    const head = b.head;
    // On a phone each row becomes a small block and every cell carries its column name (plan.css).
    return (
      <table>
        <thead><tr>{head.map((c, i) => <th scope="col" key={i}><Text r={c} /></th>)}</tr></thead>
        <tbody>{b.rows.map((row, i) => <tr key={i}>{row.map((c, j) => <td key={j} data-h={j ? head[j]?.map((x) => x.t).join("") : undefined}><span><Text r={c} /></span></td>)}</tr>)}</tbody>
      </table>
    );
  }
  return null;
}

export function MgmtPlanDoc() {
  const { id } = useParams();
  return (
    <>
      <PlanBack />
      <WithPlan>
        {(p) => {
          const d = p.docs.find((x) => x.id === id);
          return d ? <article className="mg-panel pl-doc">{d.blocks.map((b, i) => <One key={i} b={b} />)}</article> : <section className="mg-panel"><MgNotice empty="הדוח הזה לא נמצא." /></section>;
        }}
      </WithPlan>
    </>
  );
}
