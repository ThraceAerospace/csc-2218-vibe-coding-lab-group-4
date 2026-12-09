"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { GameFrame } from "../game-ui";
import { ResourceSummary } from "../resource-summary";
import { useGame } from "../game-state";

const items = {
  wood: { label: "Wood", value: 3 },
  sails: { label: "Sails", value: 8 },
  rope: { label: "Rope", value: 4 },
  food: { label: "Food", value: 2 },
  gunpowder: { label: "Gunpowder", value: 10 },
  tools: { label: "Tools", value: 6 },
} as const;
type Item = keyof typeof items;
type Bundle = Partial<Record<Item, number>>;
type Trader = { name: string; stock: Bundle; likes: Partial<Record<Item, number>> };
const initialTrader: Trader = {
  name: "Goa merchant",
  stock: { food: 10, wood: 6, tools: 4, rope: 5 },
  likes: { gunpowder: 1.3, sails: 1.2 },
};
const stockPivot = 5;
const stockSensitivity = 0.06;
const botMargin = 1.1;
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

export default function FeitoriaPage() {
  const { game, update } = useGame();
  const canTrade = game.leg === 2 && game.outcome === "playing";
  const [trading, setTrading] = useState(false);
  const [player, setPlayer] = useState<Bundle>(() => ({ ...game.tradeGoods, wood: game.wood, sails: game.sails, food: game.food }));
  const [trader, setTrader] = useState<Trader>(() => structuredClone(initialTrader));
  const [offer, setOffer] = useState<Bundle>({});
  const [ask, setAsk] = useState<Bundle>({});
  const [message, setMessage] = useState("");

  const agreement = useMemo(() => {
    const worth = (bundle: Bundle) => Object.entries(bundle).reduce((sum, [key, quantity]) => {
      const item = key as Item;
      const stock = (trader.stock[item] ?? 0) + (ask[item] ?? 0);
      const scarcity = clamp(1 + (stockPivot - stock) * stockSensitivity, 0.7, 1.5);
      return sum + items[item].value * scarcity * (trader.likes[item] ?? 1) * (quantity ?? 0);
    }, 0);
    const offered = worth(offer);
    const requested = worth(ask);
    const hasItems = Object.values(offer).some(Boolean) || Object.values(ask).some(Boolean);
    const ratio = requested === 0 ? (offered > 0 ? Infinity : 0) : offered / requested;
    return { hasItems, ratio, fair: hasItems && ratio >= botMargin, fill: !hasItems ? 0 : ratio === Infinity ? 100 : clamp(ratio / (2 * botMargin), 0, 1) * 100 };
  }, [ask, offer, trader]);

  function moveOne(from: Bundle, setFrom: (next: Bundle) => void, to: Bundle, setTo: (next: Bundle) => void, item: Item) {
    if ((from[item] ?? 0) < 1) return;
    const nextFrom = { ...from, [item]: (from[item] ?? 0) - 1 };
    if (nextFrom[item] === 0) delete nextFrom[item];
    setFrom(nextFrom);
    setTo({ ...to, [item]: (to[item] ?? 0) + 1 });
    setMessage("");
  }

  function leaveTrade() {
    const nextPlayer = { ...player };
    const nextStock = { ...trader.stock };
    for (const [key, quantity] of Object.entries(offer)) nextPlayer[key as Item] = (nextPlayer[key as Item] ?? 0) + (quantity ?? 0);
    for (const [key, quantity] of Object.entries(ask)) nextStock[key as Item] = (nextStock[key as Item] ?? 0) + (quantity ?? 0);
    setPlayer(nextPlayer);
    setTrader({ ...trader, stock: nextStock });
    setOffer({}); setAsk({}); setTrading(false); setMessage("");
  }

  function proposeTrade() {
    if (!agreement.hasItems) return;
    if (!agreement.fair) { setMessage(agreement.ratio >= botMargin * 0.85 ? "Close. Add a little more." : "The merchant declines this offer."); return; }
    const nextPlayer = { ...player };
    const nextStock = { ...trader.stock };
    for (const [key, quantity] of Object.entries(offer)) nextStock[key as Item] = (nextStock[key as Item] ?? 0) + (quantity ?? 0);
    for (const [key, quantity] of Object.entries(ask)) {
      nextPlayer[key as Item] = (nextPlayer[key as Item] ?? 0) + (quantity ?? 0);
      nextStock[key as Item] = Math.max(0, (nextStock[key as Item] ?? 0) - (quantity ?? 0));
    }
    setPlayer(nextPlayer); setTrader({ ...trader, stock: nextStock }); setOffer({}); setAsk({}); setMessage("Deal! Pleasure doing business.");
    update((state) => ({ ...state, tradeGoods: { ...state.tradeGoods, ...nextPlayer }, wood: nextPlayer.wood ?? state.wood, sails: nextPlayer.sails ?? state.sails, food: nextPlayer.food ?? state.food, log: ["Completed a trade with the Goa merchant.", ...state.log].slice(0, 8) }));
  }

  const inventoryRows = (inventory: Bundle, table: Bundle, send: (item: Item) => void, returnItem: (item: Item) => void, side: "player" | "trader") => (Object.keys(items) as Item[]).map((item) => <div className="trade-item" key={item}><span>{items[item].label}</span><strong>{inventory[item] ?? 0}</strong><button className="small-action" aria-label={side === "player" ? `Return one ${items[item].label}` : `Ask for one ${items[item].label}`} disabled={!table[item]} onClick={() => returnItem(item)}>←</button><button className="small-action" aria-label={side === "player" ? `Offer one ${items[item].label}` : `Place one ${items[item].label} on request`} disabled={!inventory[item]} onClick={() => send(item)}>→</button></div>);

  return <GameFrame title="Feitoria de Goa" subtitle="Goa · 1510" status={`Gold ${game.gold} · Trust ${game.trust}/100`} backHref="/" footer={<><Link className="game-button game-button--gold" href="/">Return to voyage map</Link><Link className="game-button game-button--dark" href="/cargo">Ship & crew</Link></>}>
    <div className="illustrated-screen" style={{ backgroundImage: "linear-gradient(#0005,#0005),url('/feitoria.jpg')" }}>
      {!trading ? <section className="parchment-card"><p className="card-kicker">Friendly trading post · {canTrade ? "Docked" : "Not docked"}</p><h2>Trade with the Goa merchant</h2><p>Offer goods and request supplies. The merchant weighs each item by value, stock, and preference.</p><div className="price-list"><div><span>Merchant’s goods</span><strong>Food, wood, tools, rope</strong></div><div><span>Your cargo</span><strong>{game.pepper} pepper crates</strong></div></div><ResourceSummary game={game}/><button className="game-button game-button--gold" onClick={() => setTrading(true)} disabled={!canTrade}>{canTrade ? "Stay and trade" : "Sail to Goa to trade"}</button></section>
      : <section className="parchment-card parchment-card--trade"><p className="card-kicker">Negotiating with {trader.name}</p><h2>Trade goods</h2><div className="trade-grid"><section className="trade-box"><h3>Your inventory</h3>{inventoryRows(player, offer, (item) => moveOne(player, setPlayer, offer, setOffer, item), (item) => moveOne(offer, setOffer, player, setPlayer, item), "player")}</section><section className="trade-box trade-box--table"><div><h3>Your offering</h3>{Object.entries(offer).map(([item, quantity]) => <p key={item}>{items[item as Item].label} × {quantity}</p>)}</div><div><h3>Your request</h3>{Object.entries(ask).map(([item, quantity]) => <p key={item}>{items[item as Item].label} × {quantity}</p>)}</div></section><section className="trade-box"><h3>{trader.name}’s inventory</h3>{inventoryRows(trader.stock, ask, (item) => moveOne(trader.stock, (stock) => setTrader({ ...trader, stock }), ask, setAsk, item), (item) => moveOne(ask, setAsk, trader.stock, (stock) => setTrader({ ...trader, stock }), item), "trader")}</section></div><div className="trade-agreement"><div className="trade-agreement__label"><span>Trade agreement</span><strong>{!agreement.hasItems ? "" : agreement.fair ? "Fair" : "Not fair yet"}</strong></div><div className="trade-agreement__track" role="progressbar" aria-label="Trade agreement" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(agreement.fill)}><span className={agreement.fair ? "is-fair" : ""} style={{ width: `${agreement.fill}%` }}/></div></div><p className="trade-message" aria-live="polite">{message || (!agreement.hasItems ? "Put something on the table and we’ll talk." : agreement.fair ? "That looks fair to me. Shall we?" : "The merchant wants a better offer.")}</p><ResourceSummary game={game}/><div className="save-tools"><button className="game-button game-button--gold" disabled={!agreement.hasItems} onClick={proposeTrade}>Propose trade</button><button className="game-button game-button--dark" onClick={leaveTrade}>Back to the feitoria</button></div></section>}
    </div>
  </GameFrame>;
}
