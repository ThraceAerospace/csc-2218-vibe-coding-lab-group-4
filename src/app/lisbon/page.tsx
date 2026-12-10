"use client";

import Link from "next/link";
import { GameFrame } from "../game-ui";
import { useGame } from "../game-state";
import voyage from "../../data/voyages/portuguese.json";

export default function LisbonPage() {
  const { game, start } = useGame();
  const won = game.outcome === "won";
  return <GameFrame title="Casa da Índia" subtitle="Lisbon · Voyage summary" status={`Seed ${game.seed} · ${game.turn} days at sea`} backHref="/" footer={<><button className="game-button game-button--gold" onClick={() => start(Math.floor(Math.random() * 999999) + 1)}>Start a new voyage</button><Link className="game-button game-button--dark" href="/cargo">Manage save</Link></>}>
    <div className="illustrated-screen illustrated-screen--lisbon" style={{ backgroundImage: "linear-gradient(#0006,#0006),url('/lisbon.jpg')" }}><section className="parchment-card parchment-card--celebration"><h2>{won ? "Voyage successful!" : "Voyage failed"}</h2><p>{won ? "You returned from Goa with the pepper cargo. The crown rewards your crew." : game.outcome === "playing" ? "Your voyage is still underway. Continue sailing from the route map." : "The crew did not return to Lisbon with the required cargo."}</p><div className="profit-summary"><p>Cargo returned: {game.pepper} / {voyage.requiredCargo} pepper crates</p><p>Surviving crew: {game.crew} · Crew health: {game.crewHealth}% · Morale: {game.morale}%</p><p>Hull condition: {game.health}%</p><p>Final gold: {game.gold}</p><strong>{won ? `+${voyage.requiredCargo * 10} GOLD TRADE PROFIT` : "NO REWARD"}</strong><p>Seed {game.seed} · {game.turn} voyage days</p></div>{game.log.map((entry, index) => <p key={`${entry}-${index}`}>{entry}</p>)}</section></div>
  </GameFrame>;
}
