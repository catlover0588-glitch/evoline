import Link from "next/link";
import { eggPools, poolHatches } from "@/lib/eggs";
import Sprite from "./Sprite";

export default function EggPanel() {
  const pools = eggPools();
  return (
    <>
      {pools.map((pool) => (
        <div className="panel" key={pool.km}>
          <h2 style={{ marginTop: 0 }}>
            {pool.label}{" "}
            <span className="muted">hatch level {pool.hatchLevel}</span>
          </h2>
          <table>
            <thead>
              <tr>
                <th />
                <th>Pokémon</th>
                <th>Hatch CP range</th>
              </tr>
            </thead>
            <tbody>
              {poolHatches(pool).map((h) => (
                <tr key={h.dexId}>
                  <td style={{ width: 56 }}><Sprite dexId={h.dexId} size={40} /></td>
                  <td>
                    <Link href={`/pokemon/${h.dexId}`} style={{ color: "#dc2626", fontWeight: 700, textDecoration: "underline" }}>{h.name}</Link>
                  </td>
                  <td>{h.cpMin} – {h.cpMax}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ))}
    </>
  );
}
