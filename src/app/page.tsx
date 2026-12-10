"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { GameFrame } from "./game-ui";
import { advance, useGame } from "./game-state";
import voyage from "../data/voyages/portuguese.json";

const stops = voyage.stops;
const route = [{ x: 18, y: 22 }, { x: 33, y: 58 }, { x: 52, y: 76 }, { x: 70, y: 58 }, { x: 82, y: 27 }];

export default function Home() {
  const { game, ready, start, update } = useGame();
  const [seed, setSeed] = useState("1510");
  const [portOpen, setPortOpen] = useState(true);
  const [selectedPort, setSelectedPort] = useState<number | null>(null);
  if (!ready) return <main className="game-screen" aria-busy="true">Loading saved voyage…</main>;
  const leg = Math.min(game.leg, stops.length - 1);
  const location = stops[leg].name;
  const activePort = selectedPort ?? leg;
  const here = route[leg];
  const portIndices = [0, 1, 2, 3, 4];

  function travelDay() {
    const roll = (game.seed * 9301 + (game.turn + 1) * 49297) % 233280 / 233280;
    const nextWind = roll < 0.28 ? "favorable" : roll > 0.76 ? "headwind" : "steady";
    const progress = game.legDay + (nextWind === "favorable" ? 1.25 : nextWind === "headwind" ? 0.75 : 1);
    if (progress >= stops[leg].daysToNext) { setPortOpen(true); setSelectedPort(null); }
    update((old) => {
      if (old.outcome !== "playing" || old.pirateEncounter || old.leg >= stops.length - 1) return old;
      const moved = advance(old);
      if (moved.outcome !== "playing") return moved;
      const days = stops[old.leg].daysToNext;
      if (moved.wind === "favorable") moved.legDay += 1.25;
      else if (moved.wind === "headwind") moved.legDay += 0.75;
      else moved.legDay += 1;
      if (moved.legDay >= days) {
        moved.leg = Math.min(stops.length - 1, old.leg + 1);
        moved.legDay = 0;
        moved.log.unshift(`Landfall at ${stops[moved.leg].name}.`);
        if (moved.leg === stops.length - 1) {
          moved.outcome = moved.pepper >= voyage.requiredCargo ? "won" : "lost";
          if (moved.outcome === "won") { moved.gold += moved.pepper * 22; moved.log.unshift(`Returned to Lisbon with the required cargo. Sold pepper for ${moved.pepper * 22} gold.`); }
          else moved.log.unshift("Returned to Lisbon without the required cargo.");
        }
      }
      return moved;
    });
  }

  function answerPirates(choice: "fight" | "flee" | "pay") {
    update((old) => {
      const moved = { ...old, log: [...old.log], pirateEncounter: false };
      if (choice === "fight") {
        moved.crew = Math.max(1, moved.crew - 1); moved.morale = Math.max(0, moved.morale - 8);
        moved.log.unshift("The crew drove off the pirates, but one sailor was lost.");
      } else if (choice === "flee") {
        moved.sails = Math.max(0, moved.sails - 1); moved.legDay = Math.max(0, moved.legDay - 1);
        moved.log.unshift("You fled the pirates, losing a sail and a day of progress.");
      } else {
        moved.gold = Math.max(0, moved.gold - 60); moved.pepper = Math.max(0, moved.pepper - 3);
        moved.log.unshift("You paid the pirates to leave. They took 60 gold and 3 pepper.");
      }
      return moved;
    });
  }

  function visitPort(index: number) {
    setSelectedPort(index);
    setPortOpen(true);
  }

  return <GameFrame title="The Portuguese Spice Route" subtitle="Lisbon · Goa · 1510" status={`Day ${game.turn} · ${location}`} footer={<>
    <button className="game-button game-button--gold" onClick={travelDay} disabled={game.outcome !== "playing" || game.pirateEncounter || leg >= stops.length - 1}>{game.pirateEncounter ? "Resolve pirate encounter" : `Sail one day · ${Math.max(0, stops[leg].daysToNext - Math.floor(game.legDay))} days to port`}</button>
    <Link className="game-button game-button--dark" href="/cargo">Ship & crew</Link>
  </>}>
    <div className="game-dashboard map-dashboard">
      <div className="voyage-map" aria-label={`Voyage map, ${location}`}>
        <div className="map-world" style={{ transform: `translate(calc(50% - ${here.x}%), calc(50% - ${here.y}%))` }}>
          <svg className="map-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={route.map((point) => `${point.x},${point.y}`).join(" ")} /></svg>
          {portIndices.map((index) => <button key={index} className={`map-port ${index === leg ? "map-port--active" : ""}`} style={{ left: `${route[index].x}%`, top: `${route[index].y}%` }} onClick={() => visitPort(index)} aria-label={`Open ${stops[index].name} port`}>{stops[index].name}</button>)}
        </div>
        <Image className="map-ship map-ship--center" src="/newboat2.png" alt="Your ship" width={72} height={50} />
        <div className="map-resource map-resource--left"><b>SHIP STORES</b><span>🪙 {game.gold} gold</span><span>🥖 {game.food} food</span><span>👥 {game.crew} crew</span></div>
        <div className="map-resource map-resource--right"><b>VESSEL</b><span>⛵ {game.sails} sails</span><span>🪵 {game.wood} wood</span><span>❤️ {game.health}% hull</span></div>
        <div className="map-compass">Day {game.turn} · {game.wind} wind</div>
        <div className="map-travel"><b>{location}</b><span>{leg < stops.length - 1 ? `${Math.min(game.legDay, stops[leg].daysToNext)} / ${stops[leg].daysToNext} days to ${stops[leg + 1].name}` : "Voyage complete"}</span></div>
      </div>
      {portOpen && !game.pirateEncounter && <div className="map-dialog-backdrop" onClick={() => setPortOpen(false)}><section className="map-dialog" role="dialog" aria-modal="true" aria-labelledby="port-title" onClick={(event) => event.stopPropagation()}><button className="dialog-close" onClick={() => setPortOpen(false)} aria-label="Close port window">×</button><p className="card-kicker">{activePort === leg ? `Port of call · Day ${game.turn}` : "Port chart · planned stop"}</p><h2 id="port-title">{stops[activePort].name}</h2><p>{activePort === 2 ? "The Goa market trades pepper and supplies." : "Rest, resupply, and prepare the ship before sailing."}</p><div className="port-actions">{activePort === 2 && activePort === leg && <Link className="game-button game-button--gold" href="/feitoria">Trade at Goa</Link>}{activePort === leg && <Link className="game-button game-button--dark" href="/cargo">Manage ship & crew</Link>}<button className="game-button game-button--dark" onClick={() => setPortOpen(false)}>{activePort === leg ? "Cast off" : "Close chart"}</button></div></section></div>}
      {game.pirateEncounter && <div className="map-dialog-backdrop"><section className="map-dialog" role="dialog" aria-modal="true"><p className="card-kicker">At sea · Day {game.turn}</p><h2>Pirates approach!</h2><p>Choose how your crew will respond.</p><div className="port-actions"><button className="game-button game-button--gold" onClick={() => answerPirates("fight")}>Fight · risk a crew member</button><button className="game-button game-button--dark" onClick={() => answerPirates("flee")} disabled={game.sails < 1}>Flee · lose a sail</button><button className="game-button game-button--dark" onClick={() => answerPirates("pay")}>Pay · 60 gold and cargo</button></div></section></div>}
      {game.leg === 0 && game.turn === 0 && <div className="seed-box"><label htmlFor="seed">Voyage seed</label><input id="seed" value={seed} onChange={(event) => setSeed(event.target.value)} inputMode="numeric"/><button className="small-action" onClick={() => start(Number(seed))}>New voyage</button></div>}
      {game.outcome !== "playing" && <div className="map-dialog-backdrop"><section className="map-dialog" role="dialog" aria-modal="true"><h2>{game.outcome === "won" ? "Voyage successful" : "Voyage failed"}</h2><p>{game.outcome === "won" ? "The pepper has returned to Lisbon." : "The crew returned without the required cargo."}</p><Link className="game-button game-button--gold" href="/lisbon">Voyage summary</Link></section></div>}
    </div>
  </GameFrame>;
}
