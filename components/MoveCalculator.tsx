"use client";

import { useEffect, useMemo, useState } from "react";
import { computeCP, ivPercent } from "@/lib/cp";
import { getAllSpecies, getCpmForLevel } from "@/lib/data";
import {
  buffedPower,
  chargedDPS,
  chargedMoves,
  combatStats,
  damagePerEnergy,
  energyPerSecond,
  fastDPS,
  fastMoves,
  maxLevelForTrainer,
  suggestedMovesForSpecies,
  type BuffOptions,
} from "@/lib/moves";
import TypeBadge from "./TypeBadge";

const ALL = getAllSpecies();

const EFFECTIVENESS = [
  { label: "Neutral x1", value: 1 },
  { label: "Super effective x1.6", value: 1.6 },
  { label: "Not very effective x0.625", value: 0.625 },
  { label: "Double super effective x2.56", value: 1.6 * 1.6 },
  { label: "Double resist x0.39", value: 0.625 * 0.625 },
];

export default function MoveCalculator() {
  const [dexId, setDexId] = useState(ALL[0].dexId);
  const [fastId, setFastId] = useState("");
  const [chargedId, setChargedId] = useState("");
  const [trainerLevel, setTrainerLevel] = useState(40);
  const [level, setLevel] = useState(40);
  const [atk, setAtk] = useState(15);
  const [def, setDef] = useState(15);
  const [sta, setSta] = useState(15);
  const [effIdx, setEffIdx] = useState(0);
  const [weather, setWeather] = useState(false);
  const [shadow, setShadow] = useState(false);
  const [purified, setPurified] = useState(false);
  const [mega, setMega] = useState(false);
  const [dynamax, setDynamax] = useState(false);
  const [gigantamax, setGigantamax] = useState(false);

  const sp = useMemo(() => ALL.find((s) => s.dexId === dexId) ?? ALL[0], [dexId]);
  const moveset = useMemo(() => suggestedMovesForSpecies(sp), [sp]);
  const fastOptions = moveset.fast.length ? moveset.fast : fastMoves();
  const chargedOptions = moveset.charged.length ? moveset.charged : chargedMoves();

  useEffect(() => {
    setFastId(fastOptions[0]?.id ?? "");
    setChargedId(chargedOptions[0]?.id ?? "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sp]);

  const fast = fastOptions.find((m) => m.id === fastId) ?? fastOptions[0];
  const charged = chargedOptions.find((m) => m.id === chargedId) ?? chargedOptions[0];

  if (!fast || !charged) {
    return (
      <p className="muted">
        Not enough sample moves to calculate — run the game-master import for the full move set.
      </p>
    );
  }

  const maxLevel = maxLevelForTrainer(trainerLevel);
  const effLevel = Math.min(level, maxLevel);
  const ivs = { attack: atk, defense: def, stamina: sta };

  const stabFast = sp.types.includes(fast.type);
  const stabCharged = sp.types.includes(charged.type);
  const base: BuffOptions = {
    weather,
    shadow,
    purified,
    mega,
    dynamax,
    gigantamax,
    effectiveness: EFFECTIVENESS[effIdx].value,
  };
  const fastOpts: BuffOptions = { ...base, stab: stabFast };
  const chargedOpts: BuffOptions = { ...base, stab: stabCharged };

  const fastCount = Math.max(1, Math.ceil(charged.energy / Math.max(1, fast.energy)));
  const cycleSeconds = (fastCount * fast.durationMs + charged.durationMs) / 1000;
  const cycleDamage =
    fastCount * buffedPower(fast, fastOpts) + buffedPower(charged, chargedOpts);
  const rotationDPS = cycleDamage / cycleSeconds;

  const cs = combatStats(sp, ivs, effLevel, rotationDPS, base);
  const cp = computeCP(sp.stats, ivs, getCpmForLevel(effLevel));

  const Toggle = ({ on, set, label }: { on: boolean; set: (v: boolean) => void; label: string }) => (
    <button type="button" className={`flagchip${on ? " on" : ""}`} onClick={() => set(!on)}>
      {label}
    </button>
  );

  return (
    <div className="panel">
      <h2 style={{ marginTop: 0 }}>Move and stat calculator</h2>
      <p className="muted" style={{ marginTop: 0 }}>
        Pick a Pokémon and its fast + charged move, then adjust the level and battle buffs.
        Power is PvE; DPS is damage per second, DPE is damage per energy, TDO is total damage output.
      </p>

      <div className="row">
        <label>
          Pokémon{" "}
          <select value={dexId} onChange={(e) => setDexId(Number(e.target.value))}>
            {ALL.map((s) => (
              <option key={s.dexId} value={s.dexId}>
                #{s.dexId} {s.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="row" style={{ marginTop: 12 }}>
        <label>
          Fast move{" "}
          <select value={fast.id} onChange={(e) => setFastId(e.target.value)}>
            {fastOptions.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </label>
        <TypeBadge type={fast.type} />
        {stabFast && <span className="pill ok-pill">STAB</span>}

        <label>
          Charged move{" "}
          <select value={charged.id} onChange={(e) => setChargedId(e.target.value)}>
            {chargedOptions.map((m) => (
              <option key={m.id} value={m.id}>{m.name}</option>
            ))}
          </select>
        </label>
        <TypeBadge type={charged.type} />
        {stabCharged && <span className="pill ok-pill">STAB</span>}
      </div>

      <div className="row" style={{ marginTop: 12 }}>
        <label>
          Trainer level: {trainerLevel}{" "}
          <input
            type="range" min={1} max={50} value={trainerLevel}
            onChange={(e) => setTrainerLevel(Number(e.target.value))}
          />
        </label>
        <label>
          Pokémon level: {effLevel}{" "}
          <input
            type="range" min={1} max={50} step={0.5} value={level}
            onChange={(e) => setLevel(Number(e.target.value))}
          />
        </label>
        <span className="muted">max {maxLevel} at trainer {trainerLevel}</span>
      </div>

      <div className="row" style={{ marginTop: 12 }}>
        <label>ATK IV {atk}<input type="range" min={0} max={15} value={atk} onChange={(e) => setAtk(Number(e.target.value))} /></label>
        <label>DEF IV {def}<input type="range" min={0} max={15} value={def} onChange={(e) => setDef(Number(e.target.value))} /></label>
        <label>STA IV {sta}<input type="range" min={0} max={15} value={sta} onChange={(e) => setSta(Number(e.target.value))} /></label>
        <button className="btn btn-ghost" onClick={() => { setAtk(15); setDef(15); setSta(15); }}>Perfect IVs</button>
      </div>

      <div className="row" style={{ marginTop: 12 }}>
        <label>
          Target effectiveness{" "}
          <select value={effIdx} onChange={(e) => setEffIdx(Number(e.target.value))}>
            {EFFECTIVENESS.map((o, i) => (
              <option key={o.label} value={i}>{o.label}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="flagpicker" style={{ marginTop: 12 }}>
        <Toggle on={weather} set={setWeather} label="Weather boost" />
        <Toggle on={shadow} set={setShadow} label="Shadow" />
        <Toggle on={purified} set={setPurified} label="Purified" />
        <Toggle on={mega} set={setMega} label="Mega" />
        <Toggle on={dynamax} set={setDynamax} label="Dynamax" />
        <Toggle on={gigantamax} set={setGigantamax} label="Gigantamax" />
      </div>

      <div className="statgrid" style={{ marginTop: 16 }}>
        <div className="statcell"><span className="k">CP</span><span className="v big-cp">{cp}</span></div>
        <div className="statcell"><span className="k">IV</span><span className="v">{ivPercent(ivs).toFixed(1)}%</span></div>
        <div className="statcell"><span className="k">Level</span><span className="v">{effLevel}</span></div>
        <div className="statcell"><span className="k">Attack</span><span className="v">{cs.attack.toFixed(1)}</span></div>
        <div className="statcell"><span className="k">Defense</span><span className="v">{cs.defense.toFixed(1)}</span></div>
        <div className="statcell"><span className="k">Stamina / HP</span><span className="v">{Math.floor(cs.stamina)} / {cs.hp}</span></div>
        <div className="statcell"><span className="k">Fast DPS</span><span className="v">{fastDPS(fast, fastOpts).toFixed(2)}</span></div>
        <div className="statcell"><span className="k">EPS</span><span className="v">{energyPerSecond(fast).toFixed(2)}</span></div>
        <div className="statcell"><span className="k">Charged DPS</span><span className="v">{chargedDPS(charged, chargedOpts).toFixed(2)}</span></div>
        <div className="statcell"><span className="k">DPE</span><span className="v">{damagePerEnergy(charged, chargedOpts).toFixed(2)}</span></div>
        <div className="statcell"><span className="k">Cycle</span><span className="v">{fastCount}x{fast.name} + {charged.name}</span></div>
        <div className="statcell"><span className="k">Cycle DPS</span><span className="v big-cp">{rotationDPS.toFixed(2)}</span></div>
        <div className="statcell"><span className="k">Cycle damage</span><span className="v">{Math.round(cycleDamage)} / {cycleSeconds.toFixed(1)}s</span></div>
        <div className="statcell"><span className="k">TDO</span><span className="v">{Math.round(cs.tdo).toLocaleString()}</span></div>
      </div>

      {!stabFast && !stabCharged && (
        <p className="muted" style={{ marginBottom: 0 }}>
          Neither move matches the Pokémon’s type, so no same-type bonus is applied.
        </p>
      )}
    </div>
  );
}
