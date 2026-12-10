import { useMemo, useState } from "react";
import { SAMPLE, FACTS, DEFAULT_VOICE, runChecks, gate, applyFix, xThread, linkedIn, discord } from "./pipeline.js";

const KIND = { fact: "Fact", link: "Link", voice: "Voice", seo: "SEO" };
const BLOCKS = new Set(["fact", "link"]);

function Issue({ i, onFix, override, onOverride }) {
  const key = i.kind + ":" + i.text;
  const [reason, setReason] = useState("");
  const [open, setOpen] = useState(false);
  const blocking = BLOCKS.has(i.kind);
  return (
    <li className={`border-l-[3px] py-3 pl-3 ${override ? "border-moss opacity-70" : blocking ? "border-rust" : "border-amber"}`}>
      <p className="text-[13px] font-semibold">
        <span className={override ? "text-moss" : blocking ? "text-rust" : "text-amber"}>{KIND[i.kind]}{blocking && !override ? ", blocks publish" : ""}</span>
        <span className="font-normal text-mute"> · {i.msg}</span>
      </p>
      <p className="mt-1 line-clamp-2 text-[13.5px] leading-snug text-ink/80">“{i.text}”</p>
      {override ? (
        <p className="mt-1 text-[12.5px] text-moss">Overridden: {override}</p>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-2 text-[13px]">
          {i.fix && (
            <button className="bg-ink px-2.5 py-1 font-semibold text-paper hover:bg-moss" onClick={() => onFix(i)}>
              {i.kind === "fact" ? `Use source value ${i.fix.to.toLocaleString("en-US")}` : i.kind === "link" ? "Point to /learn" : `Remove “${i.fix.word}”`}
            </button>
          )}
          {blocking && !open && <button className="underline underline-offset-2" onClick={() => setOpen(true)}>Override with a reason</button>}
          {open && (
            <form className="flex w-full gap-2" onSubmit={(e) => { e.preventDefault(); if (reason.trim()) onOverride(key, reason.trim()); }}>
              <input aria-label="Reason for override" className="min-w-0 flex-1 border border-line bg-paper px-2 py-1" placeholder="e.g. confirmed with ops" value={reason} onChange={(e) => setReason(e.target.value)} />
              <button className="border border-ink px-2.5 py-1 font-semibold" disabled={!reason.trim()}>Save</button>
            </form>
          )}
        </div>
      )}
    </li>
  );
}

function Copy({ text }) {
  const [done, setDone] = useState(false);
  return (
    <button className="text-[12.5px] underline underline-offset-2" onClick={() => { navigator.clipboard?.writeText(text); setDone(true); setTimeout(() => setDone(false), 1200); }}>
      {done ? "Copied" : "Copy"}
    </button>
  );
}

export default function Pipeline() {
  const [md, setMd] = useState(SAMPLE);
  const [overrides, setOverrides] = useState({});
  const [approved, setApproved] = useState(false);
  const [banned, setBanned] = useState(DEFAULT_VOICE.banned.join(", "));
  const [tab, setTab] = useState("x");
  const [log, setLog] = useState([{ t: "Draft in", m: "Sample draft loaded from the brief. It has a wrong number, a dead link and two voice problems on purpose." }]);

  const voice = useMemo(() => ({ ...DEFAULT_VOICE, banned: banned.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean) }), [banned]);
  const checks = useMemo(() => runChecks(md, voice), [md, voice]);
  const g = gate(checks, overrides, approved);
  const url = `https://www.grass.io/learn/${checks.meta.slug}`;
  const all = [...checks.facts, ...checks.links, ...checks.voice, ...checks.seo];
  const outputs = { x: xThread(md, url), li: [linkedIn(md, url)], dc: [discord(md, url)] };

  const add = (m) => setLog((l) => [{ t: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), m }, ...l].slice(0, 8));
  const edit = (v) => { setMd(v); if (approved) { setApproved(false); add("Draft changed after approval, so approval was cleared."); } };
  const fix = (i) => { edit(applyFix(md, i)); add(`Fixed ${KIND[i.kind].toLowerCase()}: ${i.msg}.`); };
  const reset = () => { setMd(SAMPLE); setOverrides({}); setApproved(false); setBanned(DEFAULT_VOICE.banned.join(", ")); setLog([{ t: "Reset", m: "Sample draft loaded again." }]); };

  return (
    <section aria-label="Pipeline demo" className="border border-ink bg-paper">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-ink px-4 py-3">
        <p className="text-[14px]"><span className="font-semibold">Post:</span> {checks.meta.title || "untitled"} <span className="text-mute">· /learn/{checks.meta.slug}</span></p>
        <button className="text-[13px] underline underline-offset-2" onClick={reset}>Reset demo</button>
      </div>

      <div className="grid lg:grid-cols-[1.1fr_1fr_1fr]">
        <div className="border-b border-line p-4 lg:border-b-0 lg:border-r">
          <h3 className="disp text-[19px]">1. Draft</h3>
          <p className="mt-1 text-[13px] text-mute">In production an LLM writes this from the brief and the source sheet. Edit it and every check reruns.</p>
          <textarea aria-label="Draft in Markdown" className="mt-3 h-[430px] w-full resize-y border border-line bg-white p-3 font-mono text-[12.5px] leading-[1.55]" value={md} onChange={(e) => edit(e.target.value)} spellCheck="false" />
          <details className="mt-3 text-[13px]">
            <summary className="cursor-pointer font-semibold">Source sheet: the only facts a draft may state ({FACTS.length})</summary>
            <ul className="mt-2 space-y-1.5 text-mute">{FACTS.map((f) => <li key={f.id}><span className="font-semibold text-ink">{f.id}</span> {f.text}</li>)}</ul>
          </details>
        </div>

        <div className="border-b border-line p-4 lg:border-b-0 lg:border-r">
          <h3 className="disp text-[19px]">2. Checks and approval</h3>
          <p className="mt-1 text-[13px] text-mute">Facts and links block publishing. Voice and SEO only warn.</p>
          <label className="mt-3 block text-[12.5px] font-semibold">Banned words (brand voice)
            <input className="mt-1 w-full border border-line bg-white px-2 py-1 font-normal" value={banned} onChange={(e) => setBanned(e.target.value)} />
          </label>
          {all.length === 0 ? <p className="mt-4 text-[14px] text-moss">No issues. Ready for a person to approve.</p> : (
            <ul className="mt-3 max-h-[330px] space-y-1 overflow-auto pr-1">
              {all.map((i) => <Issue key={i.kind + i.text + i.msg} i={i} onFix={fix} override={overrides[i.kind + ":" + i.text]} onOverride={(k, r) => { setOverrides((o) => ({ ...o, [k]: r })); add(`Override saved: “${r}”.`); }} />)}
            </ul>
          )}
          <div className="mt-4 border-t border-line pt-4">
            <label className="flex items-center gap-2 text-[14px]">
              <input type="checkbox" checked={approved} disabled={g.blocking.length > 0} onChange={(e) => { setApproved(e.target.checked); add(e.target.checked ? "Approved by editor." : "Approval removed."); }} />
              I’ve read it and approve it {g.blocking.length > 0 && <span className="text-rust">({g.blocking.length} blocking)</span>}
            </label>
            <button className="mt-3 w-full bg-moss px-4 py-2.5 font-semibold text-paper disabled:cursor-not-allowed disabled:bg-line disabled:text-mute" disabled={!g.canPublish} onClick={() => add(`Sent to CMS as “scheduled”, plus ${outputs.x.length} X posts, 1 LinkedIn and 1 Discord draft queued for a person to post. (Demo: nothing actually sent.)`)}>
              Publish and queue social drafts
            </button>
          </div>
          <ol className="mt-4 space-y-1.5 text-[12.5px]" aria-label="Run log">
            {log.map((l, k) => <li key={k} className="text-mute"><span className="font-semibold text-ink">{l.t}</span> {l.m}</li>)}
          </ol>
        </div>

        <div className="p-4">
          <h3 className="disp text-[19px]">3. Everywhere else</h3>
          <p className="mt-1 text-[13px] text-mute">Built from the same draft, so a fix above shows up here too.</p>
          <div className="mt-3 flex gap-1 text-[13px]" role="tablist">
            {[["x", `X thread (${outputs.x.length})`], ["li", "LinkedIn"], ["dc", "Discord"], ["meta", "SEO"]].map(([k, l]) => (
              <button key={k} role="tab" aria-selected={tab === k} className={`px-2.5 py-1 ${tab === k ? "bg-ink text-paper" : "border border-line"}`} onClick={() => setTab(k)}>{l}</button>
            ))}
          </div>
          <div className="mt-3 max-h-[470px] space-y-2 overflow-auto pr-1">
            {tab === "meta" ? (
              <dl className="space-y-3 text-[13.5px]">
                {[["Title", checks.meta.title, 60], ["Slug", checks.meta.slug], ["Description", checks.meta.desc, 155]].map(([k, v, max]) => (
                  <div key={k}><dt className="font-semibold">{k} {max && <span className={`font-normal ${v.length > max ? "text-rust" : "text-mute"}`}>{v.length}/{max}</span>}</dt><dd className="mt-0.5 text-ink/80">{v}</dd></div>
                ))}
              </dl>
            ) : outputs[tab].map((p, k) => (
              <div key={k} className="border border-line bg-white p-3">
                <p className="whitespace-pre-wrap text-[13.5px] leading-snug">{p}</p>
                <div className="mt-2 flex justify-between text-[12px] text-mute">
                  <span className={tab === "x" && p.length > 280 ? "text-rust" : ""}>{p.length}{tab === "x" ? "/280" : " chars"}</span><Copy text={p} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
