"use client";

import voyage from "../data/voyages/portuguese.json";
import { useGame } from "./game-state";

const goods = [
  { key: "food", label: "Food", unit: "provisions" },
  { key: "wood", label: "Wood", unit: "planks" },
  { key: "sails", label: "Sails", unit: "sails" },
  { key: "rope", label: "Rope", unit: "coils" },
  { key: "gunpowder", label: "Gunpowder", unit: "kegs" },
  { key: "tools", label: "Tools", unit: "kits" },
  { key: "pepper", label: "Pepper", unit: "crates" },
] as const;
type Good = (typeof goods)[number]["key"];

function carried(state: ReturnType<typeof useGame>["game"], item: Good) {
  if (item === "pepper") return state.pepper;
  if (item === "food" || item === "wood" || item === "sails") return state[item];
  return state.tradeGoods[item];
}

export function PortMarket({ portIndex, canTrade }: { portIndex: number; canTrade: boolean }) {
  const { game, update } = useGame();
  const stop = voyage.stops[portIndex];
  const hasGoaAccess = portIndex !== 2 || game.portDisposition === "friendly";

  function buy(item: Good, quantity = 1) {
    const cost = stop.prices[item] * quantity;
    update((state) => {
      if (!canTrade || state.gold < cost || !hasGoaAccess || (state.marketStock[portIndex]?.[item] ?? 0) < quantity) return state;
      const marketStock = { ...state.marketStock, [portIndex]: { ...state.marketStock[portIndex], [item]: state.marketStock[portIndex][item] - quantity } };
      if (item === "pepper") return { ...state, gold: state.gold - cost, pepper: state.pepper + quantity, marketStock, log: [`Bought ${quantity} pepper crate${quantity === 1 ? "" : "s"} at ${stop.name} for ${cost} gold.`, ...state.log].slice(0, 8) };
      const tradeGoods = { ...state.tradeGoods, [item]: carried(state, item) + quantity };
      return { ...state, gold: state.gold - cost, food: item === "food" ? state.food + quantity : state.food, wood: item === "wood" ? state.wood + quantity : state.wood, sails: item === "sails" ? state.sails + quantity : state.sails, tradeGoods, marketStock, log: [`Bought ${quantity} ${goods.find((good) => good.key === item)?.unit} at ${stop.name} for ${cost} gold.`, ...state.log].slice(0, 8) };
    });
  }

  function sell(item: Good) {
    const proceeds = Math.max(1, Math.floor(stop.prices[item] * 0.55));
    update((state) => {
      const owned = carried(state, item);
      if (!canTrade || owned < 1 || !hasGoaAccess) return state;
      const marketStock = { ...state.marketStock, [portIndex]: { ...state.marketStock[portIndex], [item]: (state.marketStock[portIndex]?.[item] ?? 0) + 1 } };
      if (item === "pepper") return { ...state, gold: state.gold + proceeds, pepper: state.pepper - 1, marketStock, log: [`Sold 1 pepper crate at ${stop.name} for ${proceeds} gold.`, ...state.log].slice(0, 8) };
      const tradeGoods = { ...state.tradeGoods, [item]: owned - 1 };
      return { ...state, gold: state.gold + proceeds, food: item === "food" ? state.food - 1 : state.food, wood: item === "wood" ? state.wood - 1 : state.wood, sails: item === "sails" ? state.sails - 1 : state.sails, tradeGoods, marketStock, log: [`Sold 1 ${goods.find((good) => good.key === item)?.unit} at ${stop.name} for ${proceeds} gold.`, ...state.log].slice(0, 8) };
    });
  }

  return <section className="port-market" aria-label={`${stop.name} trading post`}>
    <div className="port-market__heading"><div><p className="card-kicker">Trading post</p><h3>{stop.name}</h3></div><span>{game.portDisposition === "hostile" && portIndex === 2 ? "Hostile port" : "Open market"}</span></div>
    {!canTrade && <p className="port-market__notice">Dock at this port to trade.</p>}
    {canTrade && !hasGoaAccess && <div className="port-market__notice"><span>The Goa authorities demand a 100 gold port levy before trading.</span><button className="small-action" disabled={game.gold < 100} onClick={() => update((state) => ({ ...state, gold: state.gold - 100, trust: Math.min(100, state.trust + 25), portDisposition: "friendly", log: ["Paid a 100 gold port levy and secured trading access in Goa.", ...state.log].slice(0, 8) }))}>Pay 100 gold levy</button></div>}
    <div className="port-market__table" role="table" aria-label={`${stop.name} market prices`}>
      <div className="port-market__row port-market__row--head" role="row"><span role="columnheader">Goods</span><span role="columnheader">In stock</span><span role="columnheader">Buy</span><span role="columnheader">Sell</span></div>
      {goods.map((good) => {
        const item = good.key;
        const owned = carried(game, item);
        const stock = game.marketStock[portIndex]?.[item] ?? 0;
        const buyPrice = stop.prices[item];
        const sellPrice = Math.max(1, Math.floor(buyPrice * 0.55));
        return <div className="port-market__row" role="row" key={item}><strong role="cell">{good.label}<small>{owned} aboard</small></strong><span role="cell">{stock}</span><button role="cell" className="small-action" disabled={!canTrade || !hasGoaAccess || !stock || game.gold < buyPrice} onClick={() => buy(item)}>Buy · {buyPrice}g</button><button role="cell" className="small-action" disabled={!canTrade || !hasGoaAccess || owned < 1} onClick={() => sell(item)}>Sell · {sellPrice}g</button></div>;
      })}
    </div>
    {portIndex === 2 && <button className="game-button game-button--gold port-market__bulk" disabled={!canTrade || !hasGoaAccess || game.pepper >= voyage.requiredCargo || (game.marketStock[portIndex]?.pepper ?? 0) < voyage.requiredCargo - game.pepper || game.gold < stop.prices.pepper * (voyage.requiredCargo - game.pepper)} onClick={() => buy("pepper", voyage.requiredCargo - game.pepper)}>Buy voyage cargo · {Math.max(0, voyage.requiredCargo - game.pepper)} crates · {stop.prices.pepper * Math.max(0, voyage.requiredCargo - game.pepper)} gold</button>}
    <p className="port-market__gold">Purse: <strong>{game.gold} gold</strong></p>
  </section>;
}
