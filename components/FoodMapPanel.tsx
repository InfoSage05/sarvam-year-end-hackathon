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
  dLat: number;
  dLon: number;
  distance: string;
}

const CAMPUS_PRESETS: Array<{ label: string; lat: number; lon: number }> = [
  { label: "Delhi / IITD", lat: 28.5459, lon: 77.1926 },
  { label: "Bengaluru / IISc", lat: 13.0219, lon: 77.5671 },
  { label: "Mumbai / IITB", lat: 19.1334, lon: 72.9133 },
  { label: "Chennai / IITM", lat: 12.9915, lon: 80.2337 },
  { label: "Kharagpur / IITKGP", lat: 22.3149, lon: 87.3105 },
  { label: "Hyderabad / IIITH", lat: 17.4455, lon: 78.3489 },
];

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
        dLat: 0.0014,
        dLon: -0.0018,
        distance: "~150m",
      },
      {
        id: "late_dhaba",
        name: "Late-Night Dhaba & Tiffin",
        need: "Hot Roti + Dal / Paneer",
        spotType: "Open Late Restaurant",
        searchTerm: "late night restaurant open now",
        estPrice: "₹70–₹140",
        dLat: 0.0028,
        dLon: 0.0031,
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
        dLat: -0.0016,
        dLon: 0.0021,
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
        dLat: -0.0022,
        dLon: -0.0015,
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
        dLat: 0.0021,
        dLon: 0.0029,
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
        dLat: -0.0011,
        dLon: -0.0024,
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
      dLat: 0.0019,
      dLon: 0.0008,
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
      dLat: -0.0024,
      dLon: 0.0016,
      distance: "~350m",
    });
  }
  return picks.slice(0, 4);
}

const ONLINE_APPS = [
  { id: "zepto", name: "Zepto", tag: "Quick Dairy & Fruit", href: "https://www.zepto.com/" },
  { id: "blinkit", name: "Blinkit", tag: "10-min Groceries", href: "https://blinkit.com/" },
  { id: "swiggy", name: "Swiggy", tag: "Food & Instamart", href: "https://www.swiggy.com/" },
  { id: "zomato", name: "Zomato", tag: "Hot Late Dinner", href: "https://www.zomato.com/" },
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
  const [area, setArea] = useState(college || "Delhi / IITD");
  const [coords, setCoords] = useState<{ lat: number; lon: number }>({ lat: 28.5459, lon: 77.1926 });
  const [zoomSpan, setZoomSpan] = useState(0.012);
  const [locStatus, setLocStatus] = useState("Allow location permission to auto-center on your exact area.");
  const [permState, setPermState] = useState<"prompt" | "granted" | "denied" | "dismissed">("prompt");
  const [selectedId, setSelectedId] = useState<string>("");
  const [copiedId, setCopiedId] = useState<string>("");

  function locateMe() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setLocStatus("GPS not available. Pick a campus preset below.");
      setPermState("denied");
      return;
    }
    setLocStatus("Requesting your live GPS location...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lon: pos.coords.longitude });
        setArea("My Live Location");
        setPermState("granted");
        setLocStatus(`Live GPS active (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`);
      },
      () => {
        setPermState("denied");
        setLocStatus("Location permission declined. Pick a campus preset or retry GPS.");
      },
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  useEffect(() => {
    const h = new Date().getHours();
    setHour(h);
    if (h >= 20 || h < 4) {
      setNightMode(true);
    }
    if (typeof navigator !== "undefined" && "permissions" in navigator && navigator.permissions?.query) {
      navigator.permissions
        .query({ name: "geolocation" as PermissionName })
        .then((res) => {
          if (res.state === "granted") {
            setPermState("granted");
            locateMe();
          } else if (res.state === "denied") {
            setPermState("denied");
          }
        })
        .catch(() => {});
    }
  }, []);

  const picks = buildEssentialPicks(proteinGap, diet, allergies, nightMode);
  const activePick = picks.find((p) => p.id === selectedId) ?? picks[0]!;

  const markerLat = coords.lat + activePick.dLat;
  const markerLon = coords.lon + activePick.dLon;
  const minLon = (markerLon - zoomSpan).toFixed(5);
  const minLat = (markerLat - zoomSpan * 0.72).toFixed(5);
  const maxLon = (markerLon + zoomSpan).toFixed(5);
  const maxLat = (markerLat + zoomSpan * 0.72).toFixed(5);

  const realMapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${minLon}%2C${minLat}%2C${maxLon}%2C${maxLat}&layer=mapnik&marker=${markerLat.toFixed(5)}%2C${markerLon.toFixed(5)}`;

  async function copySearch(id: string, query: string) {
    const full = `${query}${area.trim() ? ` near ${area.trim()}` : ""} (${markerLat.toFixed(4)}, ${markerLon.toFixed(4)})`;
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
            {nightMode ? "NIGHT RADAR ACTIVE (8 PM+ / SKIP MESS)" : "LIVE NUTRIENT SUPPLY MAP"}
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

      {/* Location Permission Prompt Banner */} 
      {permState === "prompt" && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#FF1E2D]/60 bg-[#FF1E2D]/12 px-3 py-2.5 text-xs">
          <p className="min-w-[180px] flex-1 text-[#F8F8FA]">
            <span className="font-bold text-[#FF1E2D]">Auto-Center Map:</span> Allow location access so the map automatically updates to your current hostel or area?
          </p>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={locateMe} className="btn-crimson min-h-8 px-3 py-1 text-[11px]">
              Allow Location
            </button>
            <button
              type="button"
              onClick={() => setPermState("dismissed")}
              className="btn-ghost min-h-8 px-2.5 py-1 text-[11px]"
            >
              Not Now
            </button>
          </div>
        </div>
      )}

      {/* GPS + Campus Area Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <input
          value={area}
          onChange={(e) => setArea(e.target.value)}
          placeholder="Enter campus, hostel, or area name..."
          className="hud-field min-w-[160px] flex-1 text-xs"
        />
        <button type="button" onClick={locateMe} className="btn-outline-crimson px-3 py-2 text-xs">
          {permState === "granted" ? "Refresh GPS" : "Use My Location"}
        </button>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CAMPUS_PRESETS.map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={() => {
              setCoords({ lat: c.lat, lon: c.lon });
              setArea(c.label);
              setLocStatus(`Map centered on ${c.label}`);
            }}
            className={`mm-tap rounded border px-2 py-1 font-mono text-[10px] transition ${
              area === c.label
                ? "border-[#FF1E2D] bg-[#FF1E2D]/15 text-[#F8F8FA]"
                : "border-[#24242F] bg-[#070709] text-[#A2A2B2] hover:border-[#FF1E2D]"
            }`}
          >
            {c.label}
          </button>
        ))}
      </div>

      {locStatus && <p className="font-mono text-[11px] text-[#A2A2B2]">{locStatus}</p>}

      {/* Real Interactive OpenStreetMap Styled in Red / Black / White Dark Ink Theme */}
      <div className="relative overflow-hidden rounded-lg border-2 border-[#FF1E2D]/65 bg-[#070709] shadow-[4px_4px_0_#000000]">
        <div className="relative h-60 w-full overflow-hidden bg-[#070709]">
          <iframe
            title="Real nearby essential food street map"
            src={realMapUrl}
            className="h-full w-full border-0"
            style={{
              filter: "invert(96%) hue-rotate(175deg) saturate(185%) contrast(114%) brightness(86%) sepia(24%)",
            }}
            loading="lazy"
          />
          {/* Subtle crimson vignette & HUD zoom controls */}
          <div className="pointer-events-none absolute inset-0 border border-[#FF1E2D]/25 shadow-[inset_0_0_28px_rgba(7,7,9,0.7)]" />
          <div className="absolute right-2.5 top-2.5 z-10 flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setZoomSpan((z) => Math.max(0.003, z * 0.65))}
              aria-label="Zoom in"
              className="flex h-8 w-8 items-center justify-center rounded border border-[#FF1E2D] bg-[#070709]/90 font-mono text-sm font-bold text-[#F8F8FA] hover:bg-[#FF1E2D] hover:text-[#070709]"
            >
              +
            </button>
            <button
              type="button"
              onClick={() => setZoomSpan((z) => Math.min(0.05, z * 1.45))}
              aria-label="Zoom out"
              className="flex h-8 w-8 items-center justify-center rounded border border-[#353545] bg-[#070709]/90 font-mono text-sm font-bold text-[#F8F8FA] hover:border-[#FF1E2D]"
            >
              −
            </button>
          </div>
          <div className="pointer-events-none absolute left-2.5 top-2.5 z-10 rounded border border-[#FF1E2D]/60 bg-[#070709]/85 px-2 py-0.5 font-mono text-[10px] font-bold uppercase text-[#FF1E2D] backdrop-blur-sm">
            SEARCH ZONE · {activePick.spotType}
          </div>
        </div>

        {/* Active Pin Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#24242F] bg-[#0B0B10] px-3 py-2 text-xs">
          <div className="min-w-0">
            <p className="truncate font-bold text-[#F8F8FA]">{activePick.name}</p>
            <p className="font-mono text-[10px] text-[#FF1E2D]">
              {activePick.need} · {activePick.estPrice} · est. {activePick.distance} zone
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
          <span className="font-mono font-bold">₹{Math.round(safeToday)}</span>. Tap any night canteen or restaurant below to focus the live map.
        </div>
      )}

      {/* Essential Items List (Tapping moves real map marker) */}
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

      {/* Direct Hyperlinks to Zepto, Blinkit, Swiggy & Zomato */}
      <div className="space-y-1.5">
        <p className="flex items-center gap-1.5 font-hud text-xs font-bold uppercase tracking-wider text-[#A2A2B2]">
          <IconBolt size={13} className="mm-icon-zap text-[#FF1E2D]" />
          Order Online Directly (Opens Official Site)
        </p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {ONLINE_APPS.map((o) => (
            <a
              key={o.id}
              href={o.href}
              target="_blank"
              rel="noopener noreferrer"
              className="mm-tap flex flex-col rounded-lg border border-[#353545] bg-[#070709] px-3 py-2 text-left transition hover:border-[#FF1E2D] hover:bg-[#FF1E2D]/10"
            >
              <span className="font-hud text-xs font-bold uppercase text-[#F8F8FA]">{o.name} ↗</span>
              <span className="font-mono text-[10px] text-[#A2A2B2]">{o.tag}</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
