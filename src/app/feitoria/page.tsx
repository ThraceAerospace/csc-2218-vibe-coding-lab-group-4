"use client";

import Link from "next/link";
import { GameFrame } from "../game-ui";
import { ResourceSummary } from "../resource-summary";
import { useGame } from "../game-state";
import voyage from "../../data/voyages/portuguese.json";

export default function FeitoriaPage() {
  const { game, update } = useGame();
  const canBuy = game.leg === 2 && game.outcome === "playing";
  const cargoCost = voyage.requiredCargo * 12;
  function buy() { update((state) => state.gold < cargoCost || state.pepper >= voyage.requiredCargo ? state : { ...state, gold: state.gold - cargoCost, pepper: state.pepper + voyage.requiredCargo, trust: Math.min(100, state.trust + 10), log: [`Bought ${voyage.requiredCargo} pepper crates in Goa for ${cargoCost} gold.`, ...state.log].slice(0, 8) }); }
  return <GameFrame title="Feitoria de Goa" subtitle="Goa · 1510" status={`Gold ${game.gold} · Trust ${game.trust}/100`} backHref="/" footer={<><Link className="game-button game-button--gold" href="/">Return to voyage map</Link><Link className="game-button game-button--dark" href="/cargo">Ship & crew</Link></>}>
    <div className="illustrated-screen" style={{ backgroundImage: "linear-gradient(#0005,#0005),url('/feitoria.jpg')" }}><section className="parchment-card"><p className="card-kicker">Friendly trading post · {canBuy ? "Docked" : "Not docked"}</p><h2>Trade for the King’s cargo</h2><p>Buy {voyage.requiredCargo} pepper crates for {cargoCost} gold, then return them to Lisbon to complete the voyage.</p><div className="price-list"><div><span>Black pepper · {voyage.requiredCargo} crates</span><strong>{cargoCost} gold</strong></div><div><span>Sell in Lisbon</span><strong>{voyage.requiredCargo * 22} gold</strong></div><div><span>Your cargo</span><strong>{game.pepper} crates</strong></div></div><ResourceSummary game={game}/><button className="game-button game-button--gold" onClick={buy} disabled={!canBuy || game.gold < cargoCost || game.pepper >= voyage.requiredCargo}>{game.pepper >= voyage.requiredCargo ? "Cargo purchased" : canBuy ? "Buy pepper cargo" : "Sail to Goa to trade"}</button></section></div>
  </GameFrame>;
}
