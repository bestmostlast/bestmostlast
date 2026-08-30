import Head from "next/head";
import { useEffect, useMemo, useRef, useState } from "react";
import SiteHeader from "../components/SiteHeader";
import SiteFooter from "../components/SiteFooter";
import PitchHeatmap from "../components/PitchHeatmap";
import { MATCH, EVENTS, buildMomentum, pitchFrame } from "../lib/fbSamsunHeatmap";

// Diverging blue<->red pair (dataviz skill default), gray at the neutral midpoint.
const HOME_COLOR = "#3987e5"; // Fenerbahçe pressure
const AWAY_COLOR = "#e66767"; // Samsunspor pressure
const NEUTRAL = "#383835";

function cellColor(value) {
  const t = Math.abs(value); // 0..1
  const hex = value >= 0 ? HOME_COLOR : AWAY_COLOR;
  return mix(NEUTRAL, hex, t);
}

function mix(hexA, hexB, t) {
  const a = toRgb(hexA), b = toRgb(hexB);
  const r = Math.round(a[0] + (b[0] - a[0]) * t);
  const g = Math.round(a[1] + (b[1] - a[1]) * t);
  const bl = Math.round(a[2] + (b[2] - a[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

function toRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export default function FenerbahceSamsunHeatmap() {
  const rows = useMemo(() => buildMomentum(), []);
  const [active, setActive] = useState(null);
  const [tableView, setTableView] = useState(false);
  const [playMinute, setPlayMinute] = useState(1);
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    if (!playing) return undefined;
    timerRef.current = setInterval(() => {
      setPlayMinute((m) => {
        if (m >= rows.length) {
          setPlaying(false);
          return rows.length;
        }
        return m + 1;
      });
    }, 220);
    return () => clearInterval(timerRef.current);
  }, [playing, rows.length]);

  const shown = active ?? rows[rows.length - 1];
  const playRow = rows[playMinute - 1];
  const frame = useMemo(() => pitchFrame(playRow.minute, playRow.value), [playRow]);

  return (
    <>
      <Head>
        <title>Fenerbahçe v Samsunspor — Minute-by-Minute Heatmap — BEST</title>
        <meta
          name="description"
          content="Minute-by-minute attacking-momentum heatmap for Fenerbahçe 3-2 Samsunspor, Süper Lig week 25."
        />
      </Head>
      <div className="min-h-screen bg-ink text-silver flex flex-col">
        <SiteHeader active="/fenerbahce-samsunspor-heatmap" />

        <main className="max-w-5xl w-full mx-auto px-5 sm:px-6 py-10 flex-1">
          <p className="text-xs font-bold uppercase tracking-widest text-steel mb-2">
            {MATCH.competition}
          </p>
          <h1 className="text-2xl sm:text-3xl font-black text-silver mb-1">
            <span style={{ color: HOME_COLOR }}>{MATCH.home}</span>{" "}
            <span className="text-gold">{MATCH.scoreHome}–{MATCH.scoreAway}</span>{" "}
            <span style={{ color: AWAY_COLOR }}>{MATCH.away}</span>
          </h1>
          <p className="text-steel text-sm mb-6">{MATCH.venue}</p>

          <div className="rounded-lg border border-shadow bg-gunmetal/20 px-4 py-3 mb-6 text-xs text-steel leading-relaxed">
            Goal minutes and scorers are the real reported match events. Per-minute
            attacking momentum below is a <span className="text-silver font-semibold">modeled, illustrative curve</span> anchored
            to those events — no public source publishes a proprietary minute-by-minute
            momentum feed for this match, so treat the shading as an approximation of
            the run of play, not measured data.
          </div>

          {/* Animated on-pitch distribution */}
          <h2 className="text-xs font-bold uppercase tracking-widest text-steel mb-3">
            On-pitch attacking distribution
          </h2>
          <PitchHeatmap frame={frame} />
          <div className="flex items-center gap-3 mt-3 mb-8">
            <button
              onClick={() => {
                if (!playing && playMinute >= rows.length) setPlayMinute(1);
                setPlaying((p) => !p);
              }}
              className="w-9 h-9 shrink-0 rounded-full bg-brand text-ink font-black flex items-center justify-center hover:brightness-110 transition"
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? "❚❚" : "▶"}
            </button>
            <input
              type="range"
              min={1}
              max={rows.length}
              value={playMinute}
              onChange={(e) => {
                setPlaying(false);
                setPlayMinute(Number(e.target.value));
              }}
              className="flex-1 accent-brand"
            />
            <span className="w-16 text-right text-sm font-black tabular-nums text-silver shrink-0">
              {playRow.minute > 90 ? `90+${playRow.minute - 90}'` : `${playRow.minute}'`}
            </span>
          </div>

          <h2 className="text-xs font-bold uppercase tracking-widest text-steel mb-3">
            Minute-by-minute momentum strip
          </h2>

          {/* Info panel driven by hover/focus */}
          <div className="rounded-xl border border-shadow bg-gunmetal/30 px-4 py-3 mb-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-silver font-bold text-sm">
                Minute {shown.minute > 90 ? `90+${shown.minute - 90}` : shown.minute}
              </p>
              <p className="text-steel text-xs mt-0.5">
                {shown.event
                  ? shown.event.note
                  : shown.value >= 0
                  ? `${MATCH.home} pressure`
                  : `${MATCH.away} pressure`}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p
                className="text-lg font-black tabular-nums"
                style={{ color: shown.value >= 0 ? HOME_COLOR : AWAY_COLOR }}
              >
                {shown.value >= 0 ? "+" : ""}
                {shown.value.toFixed(2)}
              </p>
              <p className="text-[10px] text-steel uppercase tracking-widest">momentum</p>
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center gap-4 mb-4 text-[11px] text-steel">
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-sm" style={{ background: AWAY_COLOR }} />
              {MATCH.away} pressure
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-sm" style={{ background: NEUTRAL }} />
              Neutral
            </span>
            <span className="flex items-center gap-1.5">
              <span className="inline-block w-3 h-3 rounded-sm" style={{ background: HOME_COLOR }} />
              {MATCH.home} pressure
            </span>
            <button
              onClick={() => setTableView((v) => !v)}
              className="ml-auto px-2.5 py-1 rounded border border-shadow text-steel hover:text-silver hover:border-steel transition-colors"
            >
              {tableView ? "Show heatmap" : "Show as table"}
            </button>
          </div>

          {tableView ? (
            <div className="overflow-x-auto rounded-lg border border-shadow">
              <table className="w-full text-xs">
                <thead className="bg-gunmetal/40 text-steel uppercase tracking-widest">
                  <tr>
                    <th className="text-left px-3 py-2">Minute</th>
                    <th className="text-left px-3 py-2">Momentum</th>
                    <th className="text-left px-3 py-2">Note</th>
                  </tr>
                </thead>
                <tbody>
                  {rows
                    .filter((r) => r.event || r.minute % 5 === 0)
                    .map((r) => (
                      <tr key={r.minute} className="border-t border-shadow/50">
                        <td className="px-3 py-1.5 tabular-nums text-silver">
                          {r.minute > 90 ? `90+${r.minute - 90}` : r.minute}'
                        </td>
                        <td
                          className="px-3 py-1.5 tabular-nums font-semibold"
                          style={{ color: r.value >= 0 ? HOME_COLOR : AWAY_COLOR }}
                        >
                          {r.value >= 0 ? "+" : ""}
                          {r.value.toFixed(2)}
                        </td>
                        <td className="px-3 py-1.5 text-steel">{r.event ? r.event.note : "—"}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-shadow bg-gunmetal/10 p-3">
              <div className="flex gap-[2px] min-w-[900px]" onMouseLeave={() => setActive(null)}>
                {rows.map((r) => (
                  <button
                    key={r.minute}
                    onMouseEnter={() => setActive(r)}
                    onFocus={() => setActive(r)}
                    aria-label={`Minute ${r.minute}, momentum ${r.value}${r.event ? `, ${r.event.note}` : ""}`}
                    className="relative flex-1 h-16 rounded-[2px] outline-none focus-visible:ring-2 focus-visible:ring-gold"
                    style={{ background: cellColor(r.value) }}
                  >
                    {r.event && (
                      <span className="absolute inset-x-0 -top-0.5 h-1 rounded-full bg-white" />
                    )}
                  </button>
                ))}
              </div>
              <div className="flex justify-between text-[10px] text-steel mt-2 px-0.5">
                <span>1'</span>
                <span>45'</span>
                <span>HT / 46'</span>
                <span>90'</span>
                <span>90+5'</span>
              </div>
            </div>
          )}

          {/* Goal timeline */}
          <div className="mt-8">
            <h2 className="text-xs font-bold uppercase tracking-widest text-steel mb-3">Goals</h2>
            <ol className="space-y-2">
              {EVENTS.map((e) => (
                <li key={e.minute} className="flex items-center gap-3 text-sm">
                  <span
                    className="w-10 shrink-0 text-right font-black tabular-nums"
                    style={{ color: e.team === "home" ? HOME_COLOR : AWAY_COLOR }}
                  >
                    {e.minute > 90 ? `90+${e.minute - 90}` : e.minute}'
                  </span>
                  <span className="text-silver font-semibold">{e.player}</span>
                  <span className="text-steel">— {e.note}</span>
                </li>
              ))}
            </ol>
          </div>
        </main>

        <SiteFooter />
      </div>
    </>
  );
}
