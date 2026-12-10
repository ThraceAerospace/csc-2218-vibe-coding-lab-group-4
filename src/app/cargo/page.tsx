"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { GameFrame } from "../game-ui";
import { ResourceSummary } from "../resource-summary";
import { useGame, type GameState } from "../game-state";
import voyage from "../../data/voyages/portuguese.json";

export default function CargoPage() {
  const { game, update } = useGame();
  const fileRef = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState("");
  function exportSave() { const blob = new Blob([JSON.stringify(game, null, 2)], { type: "application/json" }); const url = URL.createObjectURL(blob); const anchor = document.createElement("a"); anchor.href = url; anchor.download = `spice-route-seed-${game.seed}.json`; anchor.click(); URL.revokeObjectURL(url); }
  async function importSave(file?: File) { if (!file) return; try { const value = JSON.parse(await file.text()) as GameState; if (!["seed","turn","leg","gold","food","wood","crew","pepper"].every((key) => typeof value[key as keyof GameState] === "number") || value.leg < 0 || value.leg > 4) throw new Error(); update(() => ({ ...value, legDelay: value.legDelay ?? 0, docked: value.docked ?? true, crewHealth: value.crewHealth ?? value.health ?? 100, tradeGoods: value.tradeGoods ?? { wood: value.wood, sails: value.sails, rope: 0, food: value.food, gunpowder: 4, tools: 0 }, marketStock: value.marketStock ?? Object.fromEntries(voyage.stops.map((stop, index) => [index, { ...stop.stock }])) })); setMessage("Voyage imported."); } catch { setMessage("That save file is not valid."); } }
  return <GameFrame title="Ship & Crew" subtitle="Cargo management" status={`Day ${game.turn} · ${game.crew} crew`} backHref="/" footer={<><Link className="game-button game-button--gold" href="/">Back to voyage map</Link><Link className="game-button game-button--dark" href="/feitoria">Goa trading post</Link></>}>
    <div className="illustrated-screen illustrated-screen--cargo"><section className="parchment-card parchment-card--narrow"><p className="card-kicker">Ship stores and crew health</p><h2>Manage your voyage</h2><ResourceSummary game={game}/><div className="price-list"><div><span>Repair hull (2 wood)</span><button className="small-action" disabled={game.wood < 2 || game.health >= 100} onClick={() => update((s) => ({ ...s, wood: s.wood - 2, health: Math.min(100, s.health + 25), log: ["Repaired the hull.", ...s.log] }))}>Repair +25 hull</button></div><div><span>Treat {game.disease} (30 gold)</span><button className="small-action" disabled={game.gold < 30 || game.disease === "None"} onClick={() => update((s) => ({ ...s, gold: s.gold - 30, disease: "None", crewHealth: Math.min(100, s.crewHealth + 10), log: ["The crew received treatment.", ...s.log] }))}>Treat crew</button></div><div><span>Food supply · 10 food for 20 gold</span><button className="small-action" disabled={game.gold < 20} onClick={() => update((s) => ({ ...s, gold: s.gold - 20, food: s.food + 10, log: ["Purchased food supplies.", ...s.log] }))}>Buy provisions</button></div></div><div className="save-tools"><button className="game-button game-button--dark" onClick={exportSave}>Export save</button><button className="game-button game-button--dark" onClick={() => fileRef.current?.click()}>Import save</button><input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(event) => importSave(event.target.files?.[0])}/></div><p aria-live="polite">{message}</p></section></div>
  </GameFrame>;
}
