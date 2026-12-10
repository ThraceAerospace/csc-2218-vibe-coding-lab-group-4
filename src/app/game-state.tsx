"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import voyage from "../data/voyages/portuguese.json";

export type GameState = {
  seed: number; turn: number; leg: number; legDay: number; legDelay: number; docked: boolean; pace: "leisurely" | "steady" | "pressing"; wind: "favorable" | "steady" | "headwind"; pirateEncounter: boolean; gold: number; food: number; wood: number;
  sails: number; compass: number; map: number; pepper: number; crew: number; payRate: number;
  morale: number; health: number; crewHealth: number; disease: string; trust: number; portDisposition: "friendly" | "hostile"; outcome: "playing" | "won" | "lost";
  tradeGoods: { wood: number; sails: number; rope: number; food: number; gunpowder: number; tools: number };
  marketStock: Record<number, { food: number; wood: number; sails: number; rope: number; gunpowder: number; tools: number; pepper: number }>;
  log: string[];
};

export const freshGame = (seed: number): GameState => ({
  seed: Math.abs(Math.floor(seed)) || 1, turn: 0, leg: 0, legDay: 0, legDelay: 0, docked: true, pace: "steady", wind: "steady", pirateEncounter: false, ...voyage.resources, pepper: 0,
  crew: 12, payRate: 2, morale: 80, health: 100, crewHealth: 100, disease: "None", trust: 50, portDisposition: seed % 5 === 0 ? "hostile" : "friendly", outcome: "playing",
  tradeGoods: { wood: voyage.resources.wood, sails: voyage.resources.sails, rope: 0, food: voyage.resources.food, gunpowder: 4, tools: 0 },
  marketStock: Object.fromEntries(voyage.stops.map((stop, index) => [index, { ...stop.stock }])), log: ["A new voyage leaves Lisbon."]
});

type GameContextValue = { game: GameState; ready: boolean; start: (seed: number) => void; update: (fn: (state: GameState) => GameState) => void; reset: () => void };
const GameContext = createContext<GameContextValue | null>(null);
const STORAGE_KEY = "spice-route-voyage-v1";

export function GameProvider({ children }: { children: ReactNode }) {
  const [game, setGame] = useState<GameState>(() => freshGame(1510));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const timeout = window.setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved) as GameState;
          setGame({ ...parsed, legDay: parsed.legDay ?? 0, legDelay: parsed.legDelay ?? 0, docked: parsed.docked ?? true, pace: parsed.pace ?? "steady", crewHealth: parsed.crewHealth ?? parsed.health ?? 100, wind: parsed.wind ?? "steady", pirateEncounter: parsed.pirateEncounter ?? false, portDisposition: parsed.portDisposition ?? "friendly", tradeGoods: parsed.tradeGoods ?? { wood: parsed.wood, sails: parsed.sails, rope: 0, food: parsed.food, gunpowder: 4, tools: 0 }, marketStock: parsed.marketStock ?? Object.fromEntries(voyage.stops.map((stop, index) => [index, { ...stop.stock }])) });
        }
      }
      catch { localStorage.removeItem(STORAGE_KEY); }
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(game)); }, [game, ready]);
  return <GameContext.Provider value={{ game, ready, start: (seed) => setGame(freshGame(seed)), update: (fn) => setGame(fn), reset: () => setGame(freshGame(1510)) }}>{children}</GameContext.Provider>;
}

export function useGame() { const context = useContext(GameContext); if (!context) throw new Error("GameProvider is missing"); return context; }

export function advance(state: GameState): GameState {
  if (state.outcome !== "playing") return state;
  const next = { ...state, turn: state.turn + 1, food: Math.max(0, state.food - (state.wind === "headwind" ? 10 : 8)), gold: Math.max(0, state.gold - state.crew * state.payRate), log: [...state.log] };
  const rand = (state.seed * 9301 + (state.turn + 1) * 49297) % 233280 / 233280;
  next.wind = rand < 0.28 ? "favorable" : rand > 0.76 ? "headwind" : "steady";
  if (next.wind === "favorable") next.log.unshift("Favorable winds fill the sails. The ship makes good time.");
  if (next.wind === "headwind") next.log.unshift("Headwinds slow the ship and consume extra provisions.");
  if (next.food === 0) { next.crewHealth = Math.max(0, next.crewHealth - 20); next.morale = Math.max(0, next.morale - 15); next.log.unshift("Food ran out. The crew is starving."); }
  if (next.disease !== "None") {
    next.crewHealth = Math.max(0, next.crewHealth - (next.disease === "Foodborne illness" ? 10 : 5));
    if (next.crewHealth > 0 && rand < (next.disease === "Foodborne illness" ? 0.12 : 0.05)) {
      next.crew = Math.max(0, next.crew - 1);
      next.log.unshift(`A crew member died from ${next.disease.toLowerCase()}.`);
    }
  }
  if (rand < voyage.eventChance) {
    const event = (state.seed + state.turn) % 7;
    if (event === 0) {
      next.wood = Math.max(0, next.wood - 2); next.health = Math.max(0, next.health - 12);
      next.legDelay += 1;
      if (rand > 0.5) { next.crew = Math.max(0, next.crew - 1); next.log.unshift("A storm swept a crew member overboard."); }
      next.log.unshift("A storm damaged the hull and drove the ship off course. Lost 2 wood and one day of progress.");
    }
    if (event === 1) { next.compass = Math.max(0, next.compass - 15); next.log.unshift("A squall damaged the compass."); }
    if (event === 2) { next.food = Math.min(200, next.food + 8); next.log.unshift("A favorable current helps the ship conserve provisions."); }
    if (event === 3) { next.disease = rand > 0.45 ? "Foodborne illness" : "Seasickness"; next.crewHealth = Math.max(0, next.crewHealth - 8); next.log.unshift(`${next.disease} spreads through the crew.`); }
    if (event === 4) { next.pirateEncounter = true; next.log.unshift("Pirate sails appear on the horizon! Choose how to respond."); }
    if (event === 5) { next.crew = Math.max(0, next.crew - 1); next.morale = Math.max(0, next.morale - 15); next.log.unshift("A crew member was lost in heavy seas."); }
    if (event === 6) {
      next.sails = Math.max(0, next.sails - 1); next.map = Math.max(0, next.map - 10); next.health = Math.max(0, next.health - 8); next.legDelay += 1;
      next.log.unshift("A storm tore a sail, damaged the ship, ruined part of the navigation map, and added a day off course.");
    }
  } else next.log.unshift("The voyage continues under clear skies.");
  if (next.health <= 0 || next.crewHealth <= 0 || next.crew <= 0 || next.wood <= 0 || next.gold === 0) { next.outcome = "lost"; next.log.unshift("The voyage has failed."); }
  return { ...next, log: next.log.slice(0, 8) };
}
