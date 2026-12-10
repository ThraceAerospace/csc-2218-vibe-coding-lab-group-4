import type { GameState } from "./game-state";

export function ResourceSummary({ game }: { game: GameState }) {
  return <div className="resource-grid"><span>Gold <b>{game.gold}</b></span><span>Food <b>{game.food}</b></span><span>Crew <b>{game.crew} · {game.payRate} gold/day</b></span><span>Crew health <b>{game.crewHealth}% · {game.disease}</b></span><span>Hull <b>{game.health}%</b></span><span>Morale <b>{game.morale}%</b></span><span>Pepper <b>{game.pepper}/20 crates</b></span><span>Repair wood <b>{game.wood}</b></span><span>Sails <b>{game.sails}</b></span><span>Compass <b>{game.compass}%</b></span><span>Map <b>{game.map}%</b></span></div>;
}
