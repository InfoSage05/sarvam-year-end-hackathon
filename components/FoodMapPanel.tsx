"use client";
import { useEffect, useState } from "react";
import type { Diet } from "@/lib/types";
import { IconBolt, IconCheck, IconCompass } from "./Icons";

interface EssentialPick {
  id: string;
  name: string;
  need: string;
  spotType: string;
  searchTerm: string;
  estPrice: string;
  x: number;
  y: number;
  distance: string;
}

function buildEssentialPicks(proteinGap: number, diet: Diet, allergies: string[], nightMode: boolean): EssentialPick[] {
  const noDairy = diet === "vegan" || allergies.includes("milk");
  const noEgg = diet === "veg" || diet === "vegan" || diet === "jain" || allergies.includes("egg");
  const noPeanut = allergies.includes("peanut");
  const noSoy = allergies.includes("soy");

  const picks: EssentialPick[] = [];
  if (nightMode) {
    picks.push(
      {
        id: "night_canteen",
        name: "Hostel Night Canteen",
        need: noEgg ? "Paneer Roll / Dal Khichdi" : "Egg Bhurji / Omelette / Roll",
        spotType: "Night Canteen",
        searchTerm: "night canteen near me",
        estPrice: "₹40–₹90",
        x: 28,
        y: 34,
        distance: "~150m",
      },
      {
        id: "late_dhaba",
        name: "Late-Night Dhaba & Tiffin",
        need: "Hot Roti + Dal / Paneer",
        spotType: "Open Late Restaurant",
        searchTerm: "late night restaurant open now",
        estPrice: "₹70–₹140",
        x: 72,
        y: 30,
        distance: "~450m",
      },
    );
  }

  if (proteinGap >= 10) {
    if (!noEgg) {
      picks.push({
        id: "eggs",
        name: "Boiled Eggs / Egg Stall",
        need: `Protein (${proteinGap}g gap)`,
        spotType: "Egg & Tea Stall",
        searchTerm: "boiled eggs stall near me",
        estPrice: "₹25–₹60",
        x: 64,
        y: 66,
        distance: "~250m",
      });
    }
    if (!noDairy) {
      picks.push({
        id: "paneer_curd",
        name: "Dairy Booth (Paneer / Curd / Milk)",
        need: "Protein + Calcium",
        spotType: "Local Dairy",
        searchTerm: "dairy shop paneer curd milk",
        estPrice: "₹35–₹90",
        x: 34,
        y: 68,
        distance: "~300m",
      });
    }
    if (!noSoy && picks.length < 4) {
      picks.push({
        id: "soya",
        name: "Kirana Store (Soya Chunks)",
        need: "High Protein (Budget)",
        spotType: "Kirana / Grocery",
        searchTerm: "grocery store soya chunks",
        estPrice: "₹20–₹55",
        x: 80,
        y: 58,
        distance: "~400m",
      });
    }
    if (!noPeanut && picks.length < 4) {
      picks.push({
        id: "chana_peanuts",
        name: "Roasted Chana & Peanuts",
        need: "Protein + Fibre",
        spotType: "General Store",
        searchTerm: "roasted chana peanuts shop",
        estPrice: "₹20–₹45",
        x: 20,
        y: 56,
        distance: "~200m",
      });
    }
  }

  if (picks.length < 4) {
    picks.push({
      id: "fruit_vit",
      name: "Fruit Stall (Banana / Guava / Orange)",
      need: "Vitamins C, B6 + Potassium",
      spotType: "Fruit Vendor",
      searchTerm: "fruit shop near me",
      estPrice: "₹25–₹50",
      x: 52,
      y: 26,
      distance: "~220m",
    });
  }
  if (picks.length < 4) {
    picks.push({
      id: "sprouts_salad",
      name: "Sprouts & Fresh Veg Corner",
      need: "Iron + Fibre + Folate",
      spotType: "Fresh Produce",
      searchTerm: "sprouts vegetable stall near me",
      estPrice: "₹20–₹40",
      x: 78,
      y: 72,
      distance: "~350m",
    });
  }
  return picks.slice(0, 4);
}

const ONLINE_APPS = [
  { id: "blinkit", name: "Blinkit", tag: "10-min Groceries" },
  { id: "zepto", name: "Zepto", tag: "Quick Dairy & Fruit" },
  { id: "instamart", name: "Swiggy Instamart", tag: "Late Essentials" },
  { id: "zomato", name: "Zomato / Swiggy", tag: "Hot Late Dinner" },
];

export function FoodMapPanel({
  proteinGap,
  safeToday,
  diet = "veg",
  allergies = [],
  college,
}: {
  proteinGap: number;
  safeToday: number;
  diet?: Diet;
  allergies?: string[];
  college?: string;
}) {
  const [hour, setHour] = useState(14);
  const [nightMode, setNightMode] = useState(false);
  const [area, setArea] = useState(college || "");
  const [coords, setCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [locStatus, setLocStatus] = useState("");
  const [selectedId, setSelectedId] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string>("");

  useEffect(() => {
    const h = new Date().getHours();
    setHour(h);
    if (h >= 20 || h < 4) {
      setNightMode(true);
    }
  }, []);

  const picks = buildEssentialPicks(proteinGap, diet, allergies, nightMode);
  const activePick = picks.find((p) => p.id === selectedId) ?? picks[0]!;

  function locateMe() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocStatus("GPS not available. Type your campus or hostel area.");
      return;
    }
    setLocStatus("Locking GPS coordinates...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setLocStatus(`GPS locked (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`);
      },
      () => setLocStatus("Location permission blocked. Enter your campus or area below."),
      { timeout: 8000 },
    );
  }

  async function copySearch(id: string, query: string) {
    const full = `${query}${area.trim() ? ` near ${area.trim()}` : ""}${
      coords ? ` (${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)})` : ""
    }`;
    try {
      await navigator.clipboard.writeText(full);
      setCopiedId(id);
      setTimeout(() => setCopiedId(""), 2200);
    } catch {
      setLocStatus(`Search term: ${full}`);
    }
  }

  return (
    <section className="ink-panel space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-[10px] uppercase tracking-widest text-[#FF1E2D]">
            {nightMode ? "NIGHT RADAR ACTIVE (8 PM+ / SKIP MESS)" : "NUTRIENT SUPPLY RADAR MAP"}
          </p>
          <h3 className="cyber-title flex items-center gap-2 text-lg text-[#F8F8FA]">
            <IconCompass size={18} className="mm-icon-bob text-[#FF1E2D]" />
            Nearby Food &amp; Canteen Map
          </h3>
        </div>
        <button
          type="button"
          onClick={() => setNightMode((v) => !v)}
          className={`mm-tap rounded border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
            nightMode
              ? "border-[#FF1E2D] bg-[#FF1E2D] text-[#070709]"
              : "border-[#353545] bg-[#070709] text-[#A2A2B2] hover:border-[#FF1E2D] hover:text-[#F8F8FA]"
          }`}
        >
          {nightMode ? "Night / Skip Mess: ON" : `Skip Mess / Night (${hour >= 20 ? "8PM+" : "Preview"})`}
        </button>
      </div>

      {/* GPS + Campus / Area Controls */}
      <div className="flex flex-wrap gap-2">
        <input
          value={area}
          onChange={(e) => setArea(e.target.value)}
          placeholder="Enter campus, hostel, or area name..."
          className="hud-field min-w-[180px] flex-1 text-xs"
        />
        <button type="button" onClick={locateMe} className="btn-outline-crimson px-3 py-2 text-xs">
          Lock GPS
        </button>
      </div>
      {locStatus && <p className="font-mono text-[11px] text-[#A2A2B2]">{locStatus}</p>}

      {/* Interactive Cyberpunk Tactical Radar Map */}
      <div className="relative overflow-hidden rounded-lg border border-[#353545] bg-[#070709]">
        <svg viewBox="0 0 400 185" className="h-48 w-full" role="img" aria-label="Nearby nutrient and canteen radar map">
          {/* Street grid */}
          <g stroke="#1C1C26" strokeWidth="1">
            {[40, 80, 120, 160, 200, 240, 280, 320, 360].map((x) => (
              <line key={`vx_${x}`} x1={x} y1="0" x2={x} y2="185" />
            ))}
            {[35, 70, 105, 140].map((y) => (
              <line key={`hy_${y}`} x1="0" y1={y} x2="400" y2={y} />
            ))}
          </g>
          {/* Main campus roads */}
          <path d="M0 95 L400 95 M200 0 L200 185 M45 185 L290 0" stroke="#2D151B" strokeWidth="4" />
          {/* Radar rings */}
          <circle cx="200" cy="95" r="35" fill="none" stroke="#FF1E2D" strokeOpacity="0.25" strokeDasharray="4 4" />
          <circle cx="200" cy="95" r="70" fill="none" stroke="#FF1E2D" strokeOpacity="0.2" strokeDasharray="4 4" />
          <circle cx="200" cy="95" r="115" fill="none" stroke="#FF1E2D" strokeOpacity="0.14" />

          {/* User center marker */}
          <circle cx="200" cy="95" r="11" fill="#FF1E2D" fillOpacity="0.22" className="mm-pulse-dot" />
          <circle cx="200" cy="95" r="5" fill="#F8F8FA" stroke="#FF1E2D" strokeWidth="2.5" />
          <text x="200" y="114" textAnchor="middle" fill="#F8F8FA" fontSize="8" fontFamily="monospace" fontWeight="bold">
            {area.trim() ? area.trim().slice(0, 16).toUpperCase() : "YOU"}
          </text>

          {/* Clickable Nearby Food Pins */}
          {picks.map((p) => {
            const cx = Math.round((p.x / 100) * 400);
            const cy = Math.round((p.y / 100) * 185);
            const isSel = activePick.id === p.id;
            return (
              <g
                key={p.id}
                onClick={() => setSelectedId(p.id)}
                style={{ cursor: "pointer" }}
              >
                <line x1="200" y1="95" x2={cx} y2={cy} stroke="#FF1E2D" strokeOpacity={isSel ? "0.65" : "0.18"} strokeWidth={isSel ? "1.6" : "1"} strokeDasharray="3 3" />
                <circle cx={cx} cy={cy} r={isSel ? 10 : 7} fill="#FF1E2D" fillOpacity={isSel ? "0.35" : "0.2"} />
                <circle cx={cx} cy={cy} r={isSel ? 5.5 : 4} fill={isSel ? "#FF1E2D" : "#F8F8FA"} stroke="#070709" strokeWidth="1.5" />
                <text x={cx} y={cy - 9} textAnchor="middle" fill={isSel ? "#FF1E2D" : "#D4D4DF"} fontSize="8.5" fontFamily="monospace" fontWeight="bold">
                  {p.spotType.toUpperCase()} ({p.distance})
                </text>
              </g>
            );
          })}
        </svg>

        {/* Active Pin Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs">
          <div className="min-w-0">
            <p className="truncate font-bold text-[#F8F8FA]">{activePick.name}</p>
            <p className="font-mono text-[10px] text-[#FF1E2D]">
              {activePick.need} · {activePick.estPrice} · {activePick.distance}
            </p>
          </div>
          <button
            type="button"
            onClick={() => copySearch(activePick.id, activePick.searchTerm)}
            className="mm-tap shrink-0 rounded border border-[#FF1E2D] bg-[#FF1E2D]/15 px-2.5 py-1 font-mono text-[10px] font-bold uppercase text-[#F8F8FA]"
          >
            {copiedId === activePick.id ? (
              <span className="inline-flex items-center gap-1"><IconCheck size={12} /> Copied Query</span>
            ) : (
              "Copy Maps Query"
            )}
          </button>
        </div>
      </div>

      {/* Night Mode Alert Banner */}
      {nightMode && (
        <div className="rounded-lg border border-[#FF1E2D]/50 bg-[#FF1E2D]/10 px-3 py-2 text-xs text-[#F8F8FA]">
          <span className="font-bold text-[#FF1E2D]">8 PM+ Night Mode:</span> Not feeling mess tonight? Safe spend left today is{" "}
          <span className="font-mono font-bold">₹{Math.round(safeToday)}</span>. Tap a night canteen pin or copy an instant-delivery query below.
        </div>
      )}

      {/* Essential Items List */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {picks.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setSelectedId(p.id)}
            className={`mm-tap flex items-center justify-between gap-2 rounded-lg border px-3 py-2.5 text-left transition ${
              activePick.id === p.id
                ? "border-[#FF1E2D] bg-[#FF1E2D]/12"
                : "border-[#24242F] bg-[#070709]/90 hover:border-[#353545]"
            }`}
          >
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-[#F8F8FA]">{p.name}</p>
              <p className="font-mono text-[10px] text-[#A2A2B2]">
                {p.need} · {p.estPrice}
              </p>
            </div>
            <span className="shrink-0 font-mono text-[10px] font-bold text-[#FF1E2D]">{p.distance}</span>
          </button>
        ))}
      </div>

      {/* Online Quick-Commerce & Late Delivery Chips */}
      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 font-hud text-xs font-bold uppercase tracking-wider text-[#A2A2B2]">
          <IconBolt size={13} className="mm-icon-zap text-[#FF1E2D]" />
          Online Order Suggestions (Tap to Copy Search)
        </p>
        <div className="flex flex-wrap gap-2">
          {ONLINE_APPS.map((o) => (
            <button
              key={o.id}
              type="button"
              onClick={() => copySearch(o.id, `${activePick.name} ${o.name}`)}
              className="mm-tap rounded-full border border-[#353545] bg-[#070709] px-3 py-1.5 font-mono text-[11px] text-[#F8F8FA] hover:border-[#FF1E2D] hover:text-[#FF1E2D]"
            >
              {copiedId === o.id ? `Copied for ${o.name} ✓` : `${o.name} · ${o.tag}`}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
