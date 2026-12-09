"use client";

import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { GameFrame } from "./game-ui";
import { advance, useGame } from "./game-state";
import { ResourceSummary } from "./resource-summary";
import voyage from "../data/voyages/portuguese.json";

const stops = voyage.stops;

export default function Home() {
  const { game, ready, start, update } = useGame();
  const [seed, setSeed] = useState("1510");
  if (!ready) return <main className="game-screen" aria-busy="true">Loading saved voyage…</main>;
  const location = stops[Math.min(game.leg, stops.length - 1)];
  const mapStops = [
    { left: "19%", top: "34%", zoom: 1, status: "In Lisbon · Ready to sail" },
    { left: "28%", top: "58%", zoom: 1.8, status: "Crossing the Atlantic · Kraken waters" },
    { left: "50%", top: "86%", zoom: 2.2, status: "Rounding the Cape · Storms ahead" },
    { left: "65%", top: "60%", zoom: 1.8, status: "Indian Ocean · Sea serpent waters" },
    { left: "77%", top: "40%", zoom: 1, status: "Arrived in Goa" },
  ];
  const mapStop = mapStops[Math.min(game.leg, mapStops.length - 1)];
  function sail() {
    update((old) => {
      if (old.leg >= 4) return old;
      const moved = advance(old);
      moved.leg = Math.min(4, old.leg + 1);
      if (moved.leg === stops.length - 1 && moved.outcome === "playing") {
        moved.outcome = moved.pepper >= voyage.requiredCargo ? "won" : "lost";
        if (moved.outcome === "won") { moved.gold += moved.pepper * 22; moved.log.unshift(`Returned to Lisbon with the required cargo. Sold pepper for ${moved.pepper * 22} gold.`); }
        else moved.log.unshift("Returned to Lisbon without the required cargo.");
      }
      if (moved.health <= 0 || moved.wood <= 0) moved.outcome = "lost";
      return moved;
    });
  }
  return <GameFrame title="The Portuguese Spice Route" subtitle="Lisbon · Goa · 1510" status={`Day ${game.turn} · ${location}`} footer={<>
    <button className="game-button game-button--gold" onClick={sail} disabled={game.outcome !== "playing" || game.leg >= 4}>{game.leg === 0 ? "Set sail for the Cape →" : game.leg === 1 ? "Continue to Goa →" : game.leg === 2 ? "Sail back to the Cape →" : "Return to Lisbon →"}</button>
    {location === "Goa" && <Link className="game-button game-button--dark" href="/feitoria">Trade at Goa</Link>}
    <Link className="game-button game-button--dark" href="/cargo">Ship & crew</Link>
  </>}>
    <div className="game-dashboard" style={{ backgroundImage: "linear-gradient(#13232caa,#13232caa),url('/ocean.jpg')" }}>
      <div className="voyage-map" aria-label={`Map of the voyage, ${game.leg * 25}% complete`}>
        <div className="voyage-map__canvas" style={{ transform: `scale(${mapStop.zoom})`, transformOrigin: `${mapStop.left} ${mapStop.top}` }}>
          <span className="map-port map-port--lisbon">Lisboa</span><span className="map-port map-port--cape">Cape</span><span className="map-port map-port--goa">Goa</span><span className="map-port map-port--locked">Malacca (locked)</span>
          <Image className="map-ship" src="/newboat2.png" alt="" width={72} height={50} style={{ left: mapStop.left, top: mapStop.top }} />
        </div>
        <span className="map-zoom">🔍 ZOOM {mapStop.zoom}× · {game.leg * 25}%</span>
      </div>
      <section className="parchment-card">
        <p className="card-kicker">Voyage {game.leg + 1} of 5 · {location} · {mapStop.status}</p>
        <h2>{game.outcome === "won" ? "Voyage complete" : game.outcome === "lost" ? "Voyage failed" : `Reach Goa and return with ${voyage.requiredCargo} pepper`}</h2>
        <div className="route-progress" aria-label={`Route progress ${game.leg} of 4`}>
          {stops.map((stop, index) => <span key={`${stop}-${index}`} className={index <= game.leg ? "route-stop route-stop--current" : "route-stop"}>{stop}</span>)}
        </div>
        <ResourceSummary game={game} />
        {game.leg === 0 && game.turn === 0 && <div className="new-voyage"><label htmlFor="seed">Voyage seed</label><input id="seed" value={seed} onChange={(event) => setSeed(event.target.value)} inputMode="numeric"/><button className="game-button game-button--dark" onClick={() => start(Number(seed))}>Start new voyage</button></div>}
        <p className="event-note" aria-live="polite">{game.log[0]}</p>
        {game.outcome !== "playing" && <Link className="game-button game-button--gold" href="/lisbon">View voyage summary</Link>}
      </section>
    </div>
  </GameFrame>;
}
