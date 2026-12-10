"use client";

import Link from "next/link";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { GameFrame } from "./game-ui";
import { advance, useGame } from "./game-state";
import { PortMarket } from "./port-market";
import voyage from "../data/voyages/portuguese.json";

const stops = voyage.stops;
const route = [{ x: 18, y: 22 }, { x: 33, y: 58 }, { x: 52, y: 76 }, { x: 70, y: 58 }, { x: 82, y: 27 }];

export default function Home() {
  const { game, ready, start, update } = useGame();
  const [seed, setSeed] = useState("1510");
  const [portOpen, setPortOpen] = useState(true);
  const [selectedPort, setSelectedPort] = useState<number | null>(null);
  const [dayProgress, setDayProgress] = useState(0);
  const dayProgressRef = useRef(0);
  const [paused, setPaused] = useState(false);
  const leg = Math.min(game.leg, stops.length - 1);
  const location = stops[leg].name;
  const activePort = selectedPort ?? leg;
  const forecast = (game.seed * 9301 + (game.turn + 1) * 49297) % 233280 / 233280;
  const forecastWind = forecast < 0.28 ? "favorable" : forecast > 0.76 ? "headwind" : "steady";
  const dailySpeed = forecastWind === "favorable" ? 1.25 : forecastWind === "headwind" ? 0.75 : 1;
  const legFraction = Math.min(1, (game.legDay + dayProgress / 30 * dailySpeed) / Math.max(1, stops[leg].daysToNext));
  const nextPoint = route[Math.min(leg + 1, route.length - 1)];
  const here = { x: route[leg].x + (nextPoint.x - route[leg].x) * legFraction, y: route[leg].y + (nextPoint.y - route[leg].y) * legFraction };
  const portIndices = [0, 1, 2, 3, 4];
  const sailing = !paused && !portOpen && !game.docked && !game.pirateEncounter && game.outcome === "playing" && leg < stops.length - 1;

  const travelDay = useCallback(() => {
    if (game.outcome !== "playing" || game.docked || game.pirateEncounter || game.leg >= stops.length - 1) return;
    const moved = advance(game);
    if (moved.outcome === "playing") {
      moved.legDay += moved.wind === "favorable" ? 1.25 : moved.wind === "headwind" ? 0.75 : 1;
      if (moved.legDay >= stops[game.leg].daysToNext) {
        moved.leg = Math.min(stops.length - 1, game.leg + 1);
        moved.legDay = 0;
        moved.docked = true;
        moved.log.unshift(`Landfall at ${stops[moved.leg].name}.`);
        if (moved.leg === stops.length - 1) {
          moved.outcome = moved.pepper >= voyage.requiredCargo ? "won" : "lost";
          if (moved.outcome === "won") { moved.gold += moved.pepper * 22; moved.log.unshift(`Returned to Lisbon with the required cargo. Sold pepper for ${moved.pepper * 22} gold.`); }
          else moved.log.unshift("Returned to Lisbon without the required cargo.");
        }
        setSelectedPort(null);
        setPortOpen(true);
      }
    }
    update(() => moved);
  }, [game, update]);

  function castOff() {
    setPortOpen(false);
    if (game.docked && activePort === leg) update((state) => ({ ...state, docked: false, log: [`Cast off from ${location}.`, ...state.log].slice(0, 8) }));
  }

  useEffect(() => {
    if (!ready || !sailing) return;
    const timer = window.setInterval(() => {
      const elapsed = dayProgressRef.current + 1;
      dayProgressRef.current = elapsed;
      if (elapsed >= 30) {
        dayProgressRef.current = 0;
        setDayProgress(0);
        travelDay();
      } else setDayProgress(elapsed);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [ready, sailing, travelDay]);

  if (!ready) return <main className="game-screen" aria-busy="true">Loading saved voyage…</main>;

  function answerPirates(choice: "fight" | "flee" | "pay") {
    update((old) => {
      const moved = { ...old, log: [...old.log], pirateEncounter: false };
      const roll = (old.seed * 9301 + (old.turn + 17) * 49297) % 233280 / 233280;
      if (choice === "fight") {
        if (roll < 0.45) { moved.morale = Math.max(0, moved.morale - 5); moved.log.unshift("The crew repelled the pirates and protected the cargo."); }
        else if (roll < 0.76) { moved.crew = Math.max(0, moved.crew - 1); moved.gold = Math.max(0, moved.gold - 35); moved.log.unshift("The pirates boarded the ship. A sailor was killed and they stole 35 gold."); }
        else { const stolen = Math.min(moved.pepper, 20); moved.pepper -= stolen; moved.wood = Math.max(0, moved.wood - 2); moved.log.unshift(`The pirates ransacked the hold, stealing ${stolen} pepper and damaging the ship.`); if (stolen > 0 && moved.pepper === 0) moved.outcome = "lost"; }
      } else if (choice === "flee") {
        moved.sails = Math.max(0, moved.sails - 1);
        if (roll > 0.65) { moved.crew = Math.max(0, moved.crew - 1); moved.food = Math.max(0, moved.food - 20); moved.log.unshift("The pirates caught the ship during its escape, killing a sailor and stealing provisions."); }
        else moved.log.unshift("You escaped the pirates, but the chase cost you a sail.");
      } else {
        moved.gold = Math.max(0, moved.gold - 60); moved.pepper = Math.max(0, moved.pepper - 3);
        moved.log.unshift("You paid the pirates to leave. They took 60 gold and 3 pepper.");
      }
      if (moved.health <= 0 || moved.crewHealth <= 0 || moved.crew <= 0 || moved.wood <= 0 || moved.gold <= 0) moved.outcome = "lost";
      if (moved.outcome === "lost") moved.log.unshift("The voyage has failed.");
      return moved;
    });
  }

  function visitPort(index: number) {
    setSelectedPort(index);
    setPortOpen(true);
  }

  return <GameFrame title="The Portuguese Spice Route" subtitle="Lisbon · Goa · 1510" status={`Day ${game.turn} · ${location}`} footer={<>
    <button className="game-button game-button--gold" onClick={() => setPaused(!paused)} disabled={portOpen || game.docked || game.pirateEncounter || game.outcome !== "playing" || leg >= stops.length - 1}>{paused ? "Resume sailing" : sailing ? "Pause sailing" : game.docked ? "Trading post open" : game.pirateEncounter ? "Encounter underway" : portOpen ? "Route chart open" : "Voyage complete"}</button>
    <Link className="game-button game-button--dark" href="/cargo">Open ship & crew</Link>
    {leg === 2 && game.outcome === "playing" && <Link className="game-button game-button--gold" href="/feitoria">Open Goa market</Link>}
    {game.outcome !== "playing" && <Link className="game-button game-button--gold" href="/lisbon">Voyage summary</Link>}
  </>}>
    <div className="game-dashboard map-dashboard">
      <div className="voyage-map" aria-label={`Voyage map, ${location}`}>
        <div className="map-world" style={{ transform: `translate(calc(50% - ${here.x}%), calc(50% - ${here.y}%))` }}>
          <svg className="map-route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points={route.map((point) => `${point.x},${point.y}`).join(" ")} /></svg>
          {portIndices.map((index) => <button key={index} className={`map-port ${index === leg ? "map-port--active" : ""}`} style={{ left: `${route[index].x}%`, top: `${route[index].y}%` }} onClick={() => visitPort(index)} aria-label={`Open ${stops[index].name} port`}>{stops[index].name}</button>)}
        </div>
        <Image className="map-ship map-ship--center" src="/newboat2.png" alt="Your ship" width={111} height={115} />
        <div className="map-resource map-resource--left"><b>SHIP STORES</b><span>🪙 {game.gold} gold</span><span>🥖 {game.food} food</span><span>👥 {game.crew} crew · {game.morale}% morale</span><span>🌶️ {game.pepper} pepper</span></div>
        <aside className="map-crew-panel" aria-label="Crew health and voyage mechanics">
          <h2>Crew & mechanics</h2>
          <div className="crew-meter"><span><b>Crew health</b><strong>{game.crewHealth}%</strong></span><progress max={100} value={game.crewHealth} aria-label={`Crew health ${game.crewHealth}%`} /></div>
          <div className="crew-meter"><span><b>Morale</b><strong>{game.morale}%</strong></span><progress max={100} value={game.morale} aria-label={`Crew morale ${game.morale}%`} /></div>
          <div className="crew-condition"><span>Members aboard</span><strong>{game.crew}</strong></div>
          <div className="crew-condition"><span>Condition</span><strong>{game.disease}</strong></div>
          <div className="crew-condition"><span>Food each day</span><strong>{game.wind === "headwind" ? 10 : 8} rations</strong></div>
          <div className="crew-condition"><span>Wages each day</span><strong>{game.crew * game.payRate} gold</strong></div>
          <div className="crew-condition"><span>Current wind</span><strong>{game.wind}</strong></div>
        </aside>
        <div className="map-resource map-resource--right"><b>VESSEL</b><span>⛵ {game.sails} sails · 🪵 {game.wood} wood</span><span>❤️ {game.health}% hull</span><span>🧭 Compass {game.compass}% · Map {game.map}%</span></div>
        <section className="map-event" aria-live="polite" aria-atomic="true"><strong>Daily event</strong><span>{game.log[0]}</span></section>
        <div className="map-compass">Day {game.turn} · {game.wind} wind</div>
        <div className="map-travel"><b>{location}</b><span>{leg < stops.length - 1 ? `${(game.legDay + dayProgress / 30 * dailySpeed).toFixed(1)} / ${stops[leg].daysToNext} days to ${stops[leg + 1].name}` : "Voyage complete"}</span><small>1 in-game day ≈ 30 seconds</small></div>
      </div>
      {portOpen && !game.pirateEncounter && <div className="map-dialog-backdrop" onClick={() => setPortOpen(false)}><section className="map-dialog map-dialog--port" role="dialog" aria-modal="true" aria-labelledby="port-title" onClick={(event) => event.stopPropagation()}><button className="dialog-close" onClick={() => setPortOpen(false)} aria-label="Close port window">×</button><p className="card-kicker">{activePort === leg && game.docked ? `Trading post · Day ${game.turn}` : "Route stop"}</p><h2 id="port-title">{stops[activePort].name}</h2>{activePort === leg && game.docked ? <PortMarket portIndex={leg} canTrade={game.outcome === "playing"} /> : <p>{activePort === leg ? "You are at sea. Close this chart to continue sailing." : "Planned stop · trade goods will be available when you dock."}</p>}<div className="port-actions">{activePort === leg && <Link className="game-button game-button--dark" href="/cargo">Ship & crew</Link>}<button className="game-button game-button--gold" onClick={activePort === leg && game.docked ? castOff : () => setPortOpen(false)}>{activePort === leg && game.docked ? "Depart this port" : "Close chart"}</button></div></section></div>}
      {game.pirateEncounter && <div className="map-dialog-backdrop"><section className="map-dialog" role="dialog" aria-modal="true"><p className="card-kicker">At sea · Day {game.turn}</p><h2>Pirates approach!</h2><p>Choose how your crew will respond.</p><div className="port-actions"><button className="game-button game-button--gold" onClick={() => answerPirates("fight")}>Fight · risk a crew member</button><button className="game-button game-button--dark" onClick={() => answerPirates("flee")} disabled={game.sails < 1}>Flee · lose a sail</button><button className="game-button game-button--dark" onClick={() => answerPirates("pay")}>Pay · 60 gold and cargo</button></div></section></div>}
      {game.leg === 0 && game.turn === 0 && <div className="seed-box"><label htmlFor="seed">Voyage seed</label><input id="seed" value={seed} onChange={(event) => setSeed(event.target.value)} inputMode="numeric"/><button className="small-action" onClick={() => { dayProgressRef.current = 0; setDayProgress(0); setPaused(false); setPortOpen(true); start(Number(seed)); }}>New voyage</button></div>}
      {game.outcome !== "playing" && <div className="map-dialog-backdrop"><section className="map-dialog" role="dialog" aria-modal="true"><h2>{game.outcome === "won" ? "Voyage successful" : "Voyage failed"}</h2><p>{game.outcome === "won" ? "The pepper has returned to Lisbon." : "The crew returned without the required cargo."}</p><Link className="game-button game-button--gold" href="/lisbon">Voyage summary</Link></section></div>}
    </div>
  </GameFrame>;
}
