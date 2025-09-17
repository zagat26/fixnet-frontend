п»ї// src/App.tsx
import React, { useEffect, useMemo, useRef, useState } from "react";
import { API_BASE, CURRENCY, DGIS_KEY, MAP_PROVIDER } from "./config";
import { getCenters, createRequest, fetchRequestById, createSupportMessage } from "./api";

/* ================= ErrorBoundary ================= */
class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { error: any }> {
  constructor(props: any) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error: any) { return { error }; }
  componentDidCatch(error: any, info: any) { console.error("App crash:", error, info); }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 24, color: "#fff", background: "#0b0e14" }}>
          <h2 style={{ color: "#FFCC00", marginBottom: 8 }}>Р В§РЎвЂљР С•-РЎвЂљР С• Р С—Р С•РЎв‚¬Р В»Р С• Р Р…Р Вµ РЎвЂљР В°Р С”</h2>
          <pre style={{ whiteSpace: "pre-wrap" }}>{String(this.state.error?.message || this.state.error)}</pre>
          <p style={{ opacity: 0.7, marginTop: 8 }}>Р СџР С•Р Т‘РЎР‚Р С•Р В±Р Р…Р С•РЎРѓРЎвЂљР С‘ РЎРѓР СР С•РЎвЂљРЎР‚Р С‘ Р Р† Console (F12).</p>
        </div>
      );
    }
    return this.props.children;
  }
}

/* ================= Р РЋР С—РЎР‚Р В°Р Р†Р С•РЎвЂЎР Р…Р С‘Р С”Р С‘/РЎС“РЎвЂљР С‘Р В»Р С‘РЎвЂљРЎвЂ№ ================= */
const DEVICE_CATALOG = {
  iPhone: ["13 Pro Max", "13 Pro", "13", "12 Pro", "11", "XR"],
  Samsung: ["S23 Ultra", "S22", "S21", "A54", "A52"],
  Xiaomi: ["13T Pro", "12", "Redmi Note 12", "Poco F5"],
} as const;
type Brand = keyof typeof DEVICE_CATALOG;

const REPAIR_PRICES: Record<string, { min: number; max: number; hours: number }> = {
  screen: { min: 90, max: 350, hours: 2 },
  battery: { min: 60, max: 150, hours: 1 },
  back: { min: 70, max: 200, hours: 2 },
  camera: { min: 80, max: 220, hours: 1.5 },
  charging: { min: 50, max: 140, hours: 1 },
  water: { min: 100, max: 250, hours: 3 },
  speaker: { min: 40, max: 120, hours: 1 },
};
const ISSUE_LABEL: Record<keyof typeof REPAIR_PRICES, string> = {
  screen: "Р В­Р С”РЎР‚Р В°Р Р…/Р Т‘Р С‘РЎРѓР С—Р В»Р ВµР в„–",
  battery: "Р вЂР В°РЎвЂљР В°РЎР‚Р ВµРЎРЏ",
  back: "Р С™Р С•РЎР‚Р С—РЎС“РЎРѓ/Р В·Р В°Р Т‘Р Р…РЎРЏРЎРЏ Р С”РЎР‚РЎвЂ№РЎв‚¬Р С”Р В°",
  camera: "Р С™Р В°Р СР ВµРЎР‚Р В°",
  charging: "Р В Р В°Р В·РЎР‰РЎвЂР С Р В·Р В°РЎР‚РЎРЏР Т‘Р С”Р С‘",
  water: "Р СџР С•РЎРѓР В»Р Вµ Р Р†Р С•Р Т‘РЎвЂ№",
  speaker: "Р СљР С‘Р С”РЎР‚Р С•РЎвЂћР С•Р Р…/Р Т‘Р С‘Р Р…Р В°Р СР С‘Р С”",
};
const classNames = (...a: Array<string | false | undefined>) => a.filter(Boolean).join(" ");
const currency = (n: number) =>
  new Intl.NumberFormat("ru-RU", { style: "currency", currency: CURRENCY, maximumFractionDigits: 0 }).format(n * 98);
const haversine = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371, dLat = ((lat2 - lat1) * Math.PI) / 180, dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/* ================= Р вЂР В°Р В·Р С•Р Р†РЎвЂ№Р Вµ UI-Р С”Р С•Р СР С—Р С•Р Р…Р ВµР Р…РЎвЂљРЎвЂ№ ================= */
const Chip: React.FC<{ active?: boolean; onClick?: () => void; children: React.ReactNode }> = ({ active, onClick, children }) => (
  <button onClick={onClick}
    className={classNames("px-3 py-1 rounded-full text-sm border transition",
      active ? "bg-yellow-400 text-black border-yellow-400" : "border-zinc-700 hover:border-zinc-500 text-zinc-200")}>
    {children}
  </button>
);
const SectionCard: React.FC<{ title: string; actions?: React.ReactNode; children: React.ReactNode }> = ({ title, actions, children }) => (
  <div className="bg-zinc-900/60 backdrop-blur border border-zinc-800 rounded-2xl p-5 w-full">
    <div className="flex items-center justify-between mb-3"><h3 className="text-lg font-semibold text-zinc-100">{title}</h3><div className="flex gap-2">{actions}</div></div>
    {children}
  </div>
);
const Field: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => (<label className="block"><div className="text-sm text-zinc-400 mb-1">{label}</div>{children}</label>);
const Input: React.FC<React.InputHTMLAttributes<HTMLInputElement>> = (props) => (
  <input {...props}
    className={classNames("w-full bg-zinc-950 text-zinc-100 border border-zinc-800 rounded-xl px-3 py-2",
      "outline-none focus:ring-2 focus:ring-yellow-400/60", props.className)} />
);
const Slider: React.FC<{ value: number; min: number; max: number; step?: number; onChange: (n: number) => void }> =
  ({ value, min, max, step, onChange }) => (
    <input type="range" min={min} max={max} step={step ?? 1} value={value}
      onChange={(e) => onChange(Number(e.target.value))} className="w-full accent-yellow-400" />
  );
const Toast: React.FC<{ text: string; onClose: () => void }> = ({ text, onClose }) => {
  useEffect(() => { const t = setTimeout(onClose, 2800); return () => clearTimeout(t); }, [onClose]);
  return <div className="fixed bottom-6 right-6 bg-zinc-900/90 text-zinc-50 border border-zinc-700 rounded-xl px-4 py-3 shadow-xl">{text}</div>;
};

/* ================= Yandex v3 (Р С•РЎРѓРЎвЂљР В°Р Р†Р В»РЎРЏР ВµР С Р С”Р В°Р С” Р Р†Р В°РЎР‚Р С‘Р В°Р Р…РЎвЂљ) ================= */
async function loadYMapsV3(): Promise<any> {
  if (typeof window === "undefined") return null as any;
  if ((window as any).ymaps3) return (window as any).ymaps3;
  await new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `https://api-maps.yandex.ru/v3/?apikey=${encodeURIComponent(YMAPS_KEY)}&lang=ru_RU`;
    s.async = true; s.onload = () => resolve(); s.onerror = () => reject(new Error("Yandex Maps failed"));
    document.head.appendChild(s);
  });
  return (window as any).ymaps3;
}
function calcBounds(points: Array<{ lat: number; lng: number }>) {
  if (!points.length) return null;
  let minLat = +Infinity, maxLat = -Infinity, minLng = +Infinity, maxLng = -Infinity;
  for (const p of points) { if (p.lat < minLat) minLat = p.lat; if (p.lat > maxLat) maxLat = p.lat; if (p.lng < minLng) minLng = p.lng; if (p.lng > maxLng) maxLng = p.lng; }
  return [[minLng, minLat],[maxLng, maxLat]] as [number, number][];
}
const YandexMapView: React.FC<{
  points: Array<{ id: number | string; lat: number; lng: number; name?: string; address?: string }>;
  selectedId: string | null; onSelect: (id: string) => void; userPos?: { lat: number; lng: number } | null;
}> = ({ points, selectedId, onSelect, userPos }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<Map<string, { marker: any; coords: [number, number] }>>(new Map());
  const userMarkerRef = useRef<any>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const ymaps3 = await loadYMapsV3().catch((e) => { console.error("YMaps load failed", e); return null; });
      if (!alive || !ref.current || !ymaps3) return;
      const { YMap, YMapDefaultSchemeLayer, YMapDefaultFeaturesLayer, YMapControls, YMapZoomControl } = ymaps3;
      const map = new YMap(ref.current, { location: { center: [41.97, 45.043], zoom: 12 }, theme: "dark" });
      map.addChild(new YMapDefaultSchemeLayer());
      map.addChild(new YMapDefaultFeaturesLayer());
      map.addChild(new YMapControls({ position: "right" }).addChild(new YMapZoomControl({})));
      mapRef.current = map;
    })();
    return () => { alive = false; try { mapRef.current?.destroy(); } catch {} mapRef.current = null; markersRef.current.clear(); userMarkerRef.current = null; };
  }, []);

  useEffect(() => {
    const ymaps3 = (window as any).ymaps3, map = mapRef.current; if (!ymaps3 || !map) return;
    const { YMapMarker } = ymaps3; const existing = markersRef.current; const incoming = new Set(points.map((p) => String(p.id)));
    for (const [id, m] of existing) { if (!incoming.has(id)) { try { map.removeChild(m.marker); } catch {} existing.delete(id); } }
    points.forEach((p) => {
      const id = String(p.id);
      if (!existing.has(id)) {
        const el = document.createElement("div");
        el.style.cssText = "width:14px;height:14px;border-radius:50%;background:#FFCC00;border:2px solid #111;box-shadow:0 0 0 2px rgba(255,204,0,.35);cursor:pointer";
        el.title = (p.name || "") + (p.address ? `\n${p.address}` : ""); el.onclick = () => onSelect(id);
        const coords: [number, number] = [p.lng, p.lat]; const marker = new YMapMarker({ coordinates: coords }, el);
        map.addChild(marker); existing.set(id, { marker, coords });
      }
    });
    const b = calcBounds(points); if (b) map.setLocation({ bounds: b, duration: 300 });
  }, [JSON.stringify(points)]);
  useEffect(() => { const map = mapRef.current; if (!map || !selectedId) return; const entry = markersRef.current.get(selectedId); if (entry) try { map.setLocation({ center: entry.coords, duration: 200 }); } catch {} }, [selectedId]);
  useEffect(() => {
    const { ymaps3 } = window as any, { YMapMarker } = ymaps3 || {}; const map = mapRef.current;
    if (!ymaps3 || !map || !userPos) return; const coords: [number, number] = [userPos.lng, userPos.lat];
    if (!userMarkerRef.current) {
      const el = document.createElement("div"); el.style.cssText = "width:12px;height:12px;border-radius:50%;background:#fff;border:3px solid #FFCC00;box-shadow:0 0 0 4px rgba(255,204,0,.25)";
      userMarkerRef.current = new YMapMarker({ coordinates: coords }, el); map.addChild(userMarkerRef.current);
    } else { userMarkerRef.current.setProps({ coordinates: coords }); }
  }, [userPos?.lat, userPos?.lng]);
  return <div ref={ref} style={{ height: 360 }} className="w-full rounded-2xl overflow-hidden border border-zinc-800" />;
};

/* ================= 2Р вЂњР ВР РЋ (DG) ================= */
async function loadDGis(): Promise<any> {
  if (typeof window === "undefined") return null as any;
  const w = window as any;
  if (w.DG && typeof w.DG.then !== "function") return w.DG;
  if (w.__dgLoading) return w.__dgLoading;
  w.__dgLoading = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    // Р Т‘Р В»РЎРЏ 2Р вЂњР ВР РЋ Р С”Р В»РЎР‹РЎвЂЎ Р Т‘Р В»РЎРЏ Р С”Р В°РЎР‚РЎвЂљРЎвЂ№ Р Р…Р Вµ Р С•Р В±РЎРЏР В·Р В°РЎвЂљР ВµР В»Р ВµР Р…, Р Р…Р С• Р СР С•Р В¶Р Р…Р С• Р Т‘Р С•Р В±Р В°Р Р†Р С‘РЎвЂљРЎРЉ Р Р† data-key
    s.src = "https://maps.api.2gis.ru/2.0/loader.js?pkg=full";
    if (DGIS_KEY) s.setAttribute("data-key", DGIS_KEY);
    s.async = true;
    s.onload = () => {
      try {
        (w.DG as any).then((DG: any) => resolve(DG));
      } catch {
        resolve(w.DG);
      }
    };
    s.onerror = () => reject(new Error("2GIS Maps failed"));
    document.head.appendChild(s);
  });
  return w.__dgLoading;
}

const DGisMapView: React.FC<{
  points: Array<{ id: number | string; lat: number; lng: number; name?: string; address?: string }>;
  selectedId: string | null; onSelect: (id: string) => void; userPos?: { lat: number; lng: number } | null;
}> = ({ points, selectedId, onSelect, userPos }) => {
  const ref = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markersRef = useRef<Map<string, any>>(new Map());
  const userMarkerRef = useRef<any>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const DG = await loadDGis().catch((e) => { console.error(e); return null; });
      if (!alive || !ref.current || !DG) return;
      const map = DG.map(ref.current, { center: [45.043, 41.97], zoom: 12 }); // Р РЋРЎвЂљР В°Р Р†РЎР‚Р С•Р С—Р С•Р В»РЎРЉ
      mapRef.current = map;
    })();
    return () => { alive = false; try { mapRef.current?.remove(); } catch {} mapRef.current = null; markersRef.current.clear(); userMarkerRef.current = null; };
  }, []);

  useEffect(() => {
    const DG = (window as any).DG; const map = mapRef.current; if (!DG || !map) return;
    const existing = markersRef.current; const incoming = new Set(points.map((p) => String(p.id)));

    for (const [id, m] of existing) { if (!incoming.has(id)) { try { map.removeLayer(m); } catch {} existing.delete(id); } }

    const newLatLngs: any[] = [];
    points.forEach((p) => {
      const id = String(p.id); const ll = DG.latLng(p.lat, p.lng); newLatLngs.push(ll);
      if (!existing.has(id)) {
        const icon = DG.divIcon({
          className: "",
          html: `<div style="width:14px;height:14px;border-radius:50%;background:#FFCC00;border:2px solid #111;box-shadow:0 0 0 2px rgba(255,204,0,.35);cursor:pointer"></div>`,
          iconSize: [18, 18],
        });
        const mrk = DG.marker(ll, { icon }).addTo(map).on("click", () => onSelect(id));
        mrk.bindPopup(`<b>${p.name || ""}</b><br/>${p.address || ""}`, { closeButton: false });
        existing.set(id, mrk);
      }
    });
    if (newLatLngs.length) {
      const bounds = DG.latLngBounds(newLatLngs);
      try { map.fitBounds(bounds, { padding: [20, 20] }); } catch {}
    }
  }, [JSON.stringify(points)]);

  useEffect(() => {
    const DG = (window as any).DG; const map = mapRef.current; if (!DG || !map || !selectedId) return;
    const m = markersRef.current.get(selectedId); if (m) try { map.panTo(m.getLatLng()); m.openPopup(); } catch {}
  }, [selectedId]);

  useEffect(() => {
    const DG = (window as any).DG; const map = mapRef.current; if (!DG || !map || !userPos) return;
    const ll = DG.latLng(userPos.lat, userPos.lng);
    if (!userMarkerRef.current) {
      const icon = DG.divIcon({
        className: "",
        html: `<div style="width:12px;height:12px;border-radius:50%;background:#fff;border:3px solid #FFCC00;box-shadow:0 0 0 4px rgba(255,204,0,.25)"></div>`,
        iconSize: [18, 18],
      });
      userMarkerRef.current = DG.marker(ll, { icon }).addTo(map);
    } else {
      try { userMarkerRef.current.setLatLng(ll); } catch {}
    }
  }, [userPos?.lat, userPos?.lng]);

  return <div ref={ref} style={{ height: 360 }} className="w-full rounded-2xl overflow-hidden border border-zinc-800" />;
};

/* ================= Р Р†РЎвЂ№Р В±Р С•РЎР‚ Р С”Р В°РЎР‚РЎвЂљРЎвЂ№ Р С—Р С• MAP_PROVIDER ================= */
const MapView = MAP_PROVIDER === "2GIS" ? DGisMapView : YandexMapView;

/* ================= Р СџРЎР‚Р С•РЎвЂЎР С‘Р Вµ РЎР‚Р В°Р В·Р Т‘Р ВµР В»РЎвЂ№ (РЎР‚Р ВµР СР С•Р Р…РЎвЂљ/РЎвЂљРЎР‚Р ВµР С”Р ВµРЎР‚/РЎРѓР В°Р С—Р С—Р С•РЎР‚РЎвЂљ) ================= */
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767px)");
    const on = () => setIsMobile(mq.matches);
    on();
    (mq as any).addEventListener ? mq.addEventListener("change", on) : (mq as any).addListener(on);
    return () => {(mq as any).removeEventListener ? mq.removeEventListener("change", on) : (mq as any).removeListener(on);};
  }, []);
  return isMobile;
}

const BottomSheet: React.FC<{ open: boolean; onClose: () => void; title?: string; children: React.ReactNode }> =
  ({ open, onClose, title, children }) => !open ? null : (
    <div className="fixed inset-0 z-50">
      <div className="absolute inset-0 bg-black/60" onClick={onClose} />
      <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-zinc-950 border-t border-zinc-800 p-4 max-h-[70vh] overflow-auto">
        <div className="mx-auto h-1.5 w-12 rounded-full bg-zinc-700 mb-3" />
        {title && <div className="text-sm font-medium mb-2">{title}</div>}
        {children}
        <div className="mt-3"><button onClick={onClose} className="w-full px-3 py-2 rounded-xl border border-zinc-700 hover:border-zinc-500">Р вЂ”Р В°Р С”РЎР‚РЎвЂ№РЎвЂљРЎРЉ</button></div>
      </div>
    </div>
  );

/* ----- Р С™Р В°РЎР‚РЎвЂљР В° + РЎРѓР С—Р С‘РЎРѓР С•Р С” ----- */
function MapPicker({
  centers, selectedId, onSelect, userPos,
}: { centers: Array<{ id: number; name: string; address: string; lat: number; lng: number }>; selectedId: string | null;
     onSelect: (id: string) => void; userPos?: { lat: number; lng: number } | null; }) {
  const isMobile = useIsMobile();
  const [sheetOpen, setSheetOpen] = useState(false);

  const centersSorted = useMemo(() => {
    if (!userPos) return centers;
    return [...centers].sort((a, b) => haversine(userPos.lat, userPos.lng, a.lat, a.lng) - haversine(userPos.lat, userPos.lng, b.lat, b.lng));
  }, [userPos, centers]);

  const renderList = () => (
    <div className="space-y-2">
      {centersSorted.map((s) => {
        const dist = userPos ? haversine(userPos.lat, userPos.lng, s.lat, s.lng) : null;
        return (
          <button key={s.id} onClick={() => { onSelect(String(s.id)); setSheetOpen(false); }}
            className={classNames("w-full text-left p-3 rounded-xl border transition",
              selectedId === String(s.id) ? "bg-yellow-400 text-black border-yellow-400" : "border-zinc-800 hover:border-zinc-600")}>
            <div className="flex items-center justify-between">
              <div><div className="text-sm font-semibold">{s.name}</div><div className="text-xs opacity-80">{s.address}</div></div>
              {dist !== null && <div className="text-xs opacity-80 ml-2">{dist.toFixed(1)} Р С”Р С</div>}
            </div>
          </button>
        );
      })}
    </div>
  );

  return (
    <div className="grid md:grid-cols-3 gap-4">
      <div className="md:col-span-2">
        <MapView points={centers} selectedId={selectedId} onSelect={(id) => onSelect(String(id))} userPos={userPos ?? undefined} />
      </div>
      {!isMobile ? (
        <div className="bg-zinc-950 border border-zinc-800 rounded-2xl p-3">
          <div className="text-sm font-medium mb-2">Р РЋР ВµРЎР‚Р Р†Р С‘РЎРѓРЎвЂ№ Р С—Р С•Р В±Р В»Р С‘Р В·Р С•РЎРѓРЎвЂљР С‘</div>
          {renderList()}
        </div>
      ) : (
        <div className="md:hidden">
          <button onClick={() => setSheetOpen(true)} className="w-full px-4 py-3 rounded-xl border border-zinc-700 hover:border-zinc-500">Р РЋР ВµРЎР‚Р Р†Р С‘РЎРѓРЎвЂ№ Р С—Р С•Р В±Р В»Р С‘Р В·Р С•РЎРѓРЎвЂљР С‘</button>
          <BottomSheet open={sheetOpen} onClose={() => setSheetOpen(false)} title="Р РЋР ВµРЎР‚Р Р†Р С‘РЎРѓРЎвЂ№ Р С—Р С•Р В±Р В»Р С‘Р В·Р С•РЎРѓРЎвЂљР С‘">{renderList()}</BottomSheet>
        </div>
      )}
    </div>
  );
}

/* ================= Р В Р В°Р В·Р Т‘Р ВµР В» Р’В«Р В Р ВµР СР С•Р Р…РЎвЂљР’В» ================= */
function Repair({ onOrder }: { onOrder: (id: string) => void }) {
  const [brand, setBrand] = useState<Brand>("iPhone");
  const [model, setModel] = useState<string>(DEVICE_CATALOG["iPhone"][0]);
  const [issue, setIssue] = useState<keyof typeof REPAIR_PRICES>("screen");
  const [urgency, setUrgency] = useState(2);
  const [desc, setDesc] = useState("");
  const [selectedCenterId, setSelectedCenterId] = useState<string | null>(null);
  const [userPos, setUserPos] = useState<{ lat: number; lng: number } | null>(null);
  const [centers, setCenters] = useState<Array<{ id: number; name: string; address: string; lat: number; lng: number }>>([]);

  useEffect(() => { getCenters().then((data: any) => { const arr = Array.isArray(data) ? data : (data && (data.results || data.data)) || []; setCenters(arr); })
    .catch(() => setCenters([])); }, []);
  useEffect(() => { if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserPos({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => setUserPos(null),
      { enableHighAccuracy: true, timeout: 5000 },
    ); }, []);
  useEffect(() => setModel(DEVICE_CATALOG[brand][0]), [brand]);

  const estimate = useMemo(() => {
    const base = REPAIR_PRICES[issue]; const coefBrand = brand === "iPhone" ? 1.2 : brand === "Samsung" ? 1.1 : 1.0;
    const coefUrgency = urgency === 3 ? 1.25 : urgency === 2 ? 1.1 : 1;
    const priceMid = ((base.min + base.max) / 2) * coefBrand * coefUrgency;
    const time = Math.round(base.hours * (urgency === 3 ? 0.8 : urgency === 2 ? 1.0 : 1.2));
    return { priceMid, time };
  }, [brand, issue, urgency]);

  const submit = async () => {
    if (!selectedCenterId) return;
    try {
      const created = await createRequest({ brand, model, issue, urgency, description: desc, center: Number(selectedCenterId) });
      onOrder(String(created.id));
    } catch (e: any) { alert("Р СњР Вµ РЎС“Р Т‘Р В°Р В»Р С•РЎРѓРЎРЉ РЎРѓР С•Р В·Р Т‘Р В°РЎвЂљРЎРЉ Р В·Р В°РЎРЏР Р†Р С”РЎС“: " + (e?.message || e)); }
  };
  const selectedCenterName = useMemo(() => centers.find((c) => String(c.id) === String(selectedCenterId))?.name || "", [selectedCenterId, centers]);

  return (
    <div className="md:col-span-3 grid gap-4">
      <SectionCard title="Р РЋР С•Р В·Р Т‘Р В°РЎвЂљРЎРЉ Р В·Р В°РЎРЏР Р†Р С”РЎС“ Р Р…Р В° РЎР‚Р ВµР СР С•Р Р…РЎвЂљ">
        <div className="grid md:grid-cols-2 gap-4">
          <Field label="Р вЂРЎР‚Р ВµР Р…Р Т‘"><div className="flex gap-2 flex-wrap">
            {(Object.keys(DEVICE_CATALOG) as Brand[]).map((b) => <Chip key={b} active={brand === b} onClick={() => setBrand(b)}>{b}</Chip>)}
          </div></Field>

          <Field label="Р СљР С•Р Т‘Р ВµР В»РЎРЉ">
            <select value={model} onChange={(e) => setModel(e.target.value)}
              className="w-full bg-zinc-950 text-zinc-100 border border-zinc-800 rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-yellow-400/60">
              {DEVICE_CATALOG[brand].map((m) => <option key={m} value={m} className="bg-zinc-900">{m}</option>)}
            </select>
          </Field>

          <Field label="Р СњР ВµР С‘РЎРѓР С—РЎР‚Р В°Р Р†Р Р…Р С•РЎРѓРЎвЂљРЎРЉ">
            <div className="flex gap-2 flex-wrap">
              {(Object.keys(REPAIR_PRICES) as Array<keyof typeof REPAIR_PRICES>).map((k) =>
                <Chip key={k} active={issue === k} onClick={() => setIssue(k)}>{ISSUE_LABEL[k]}</Chip>)}
            </div>
          </Field>

          <Field label={`Р РЋРЎР‚Р С•РЎвЂЎР Р…Р С•РЎРѓРЎвЂљРЎРЉ: ${urgency === 1 ? "Р Р…Р Вµ РЎРѓРЎР‚Р С•РЎвЂЎР Р…Р С•" : urgency === 2 ? "РЎРѓРЎвЂљР В°Р Р…Р Т‘Р В°РЎР‚РЎвЂљ" : "РЎРѓРЎР‚Р С•РЎвЂЎР Р…Р С•"}`}>
            <Slider value={urgency} min={1} max={3} step={1} onChange={(v) => setUrgency(v)} />
          </Field>

          <Field label="Р С›Р С—Р С‘РЎв‚¬Р С‘РЎвЂљР Вµ Р С—РЎР‚Р С•Р В±Р В»Р ВµР СРЎС“ (Р С—Р В°РЎР‚Р В° РЎРѓР В»Р С•Р Р†)">
            <Input placeholder="Р СњР В°Р С—РЎР‚.: Р Р…Р Вµ Р В·Р В°РЎР‚РЎРЏР В¶Р В°Р ВµРЎвЂљРЎРѓРЎРЏ, Р В±РЎвЂ№РЎРѓРЎвЂљРЎР‚Р С• РЎРѓР В°Р Т‘Р С‘РЎвЂљРЎРѓРЎРЏ, РЎвЂљРЎР‚Р ВµРЎРѓР Р…РЎС“Р В» РЎРЊР С”РЎР‚Р В°Р Р…РІР‚В¦" value={desc} onChange={(e) => setDesc(e.target.value)} />
          </Field>

          <div className="grid content-end">
            <div className="text-2xl font-semibold">{currency(estimate.priceMid)}</div>
            <div className="text-sm text-zinc-400">Р РЋРЎР‚Р С•Р С” ~ {estimate.time} РЎвЂЎ Р’В· {ISSUE_LABEL[issue]}</div>
          </div>
        </div>
      </SectionCard>

      <SectionCard title="Р вЂ™РЎвЂ№Р В±Р С•РЎР‚ РЎРѓР ВµРЎР‚Р Р†Р С‘РЎРѓР Р…Р С•Р С–Р С• РЎвЂ Р ВµР Р…РЎвЂљРЎР‚Р В°">
        <MapPicker centers={centers} selectedId={selectedCenterId} onSelect={(id) => setSelectedCenterId(id)} userPos={userPos} />
        <div className="mt-3 text-sm text-zinc-400">
          {selectedCenterId ? <span>Р вЂ™РЎвЂ№ Р Р†РЎвЂ№Р В±РЎР‚Р В°Р В»Р С‘: <span className="text-zР С‘Р Р…c-100 font-medium">{selectedCenterName}</span></span>
            : <span>Р вЂ™РЎвЂ№Р В±Р ВµРЎР‚Р С‘РЎвЂљР Вµ РЎРѓР ВµРЎР‚Р Р†Р С‘РЎРѓ Р Р…Р В° Р С”Р В°РЎР‚РЎвЂљР Вµ Р С‘Р В»Р С‘ Р С‘Р В· РЎРѓР С—Р С‘РЎРѓР С”Р В°</span>}
        </div>
        <div className="mt-4">
          <button disabled={!selectedCenterId} onClick={submit}
            className={classNames("w-full md:w-auto px-4 py-3 rounded-xl font-medium",
              !selectedCenterId ? "bg-zinc-800 text-zinc-500 cursor-not-allowed" : "bg-yellow-400 text-black hover:brightness-95")}>
            Р С›РЎвЂћР С•РЎР‚Р СР С‘РЎвЂљРЎРЉ Р В·Р В°РЎРЏР Р†Р С”РЎС“
          </button>
        </div>
      </SectionCard>
    </div>
  );
}

/* ================= Р В Р В°Р В·Р Т‘Р ВµР В» Р’В«Р С›РЎвЂљРЎРѓР В»Р ВµР В¶Р С‘Р Р†Р В°Р Р…Р С‘Р ВµР’В» ================= */
function Tracking() {
  const [id, setId] = useState(""), [loading, setLoading] = useState(false), [error, setError] = useState<string | null>(null), [claim, setClaim] = useState<any | null>(null);
  const lookup = async () => { if (!id.trim()) return; setLoading(true); setError(null); setClaim(null);
    try { const data = await fetchRequestById(id.trim()); setClaim(data); } catch (e: any) { setError(e?.message || "Р СњР Вµ РЎС“Р Т‘Р В°Р В»Р С•РЎРѓРЎРЉ Р С—Р С•Р В»РЎС“РЎвЂЎР С‘РЎвЂљРЎРЉ РЎРѓРЎвЂљР В°РЎвЂљРЎС“РЎРѓ Р В·Р В°РЎРЏР Р†Р С”Р С‘"); }
    finally { setLoading(false); } };
  return (
    <SectionCard title="Р С›РЎвЂљРЎРѓР В»Р ВµР В¶Р С‘Р Р†Р В°Р Р…Р С‘Р Вµ">
      <div className="grid md:grid-cols-2 gap-3">
        <Field label="ID Р В·Р В°РЎРЏР Р†Р С”Р С‘ (РЎвЂЎР С‘РЎРѓР В»Р С• Р С‘Р В· Р В°Р Т‘Р СР С‘Р Р…Р С”Р С‘)"><Input value={id} onChange={(e) => setId(e.target.value)} onKeyDown={(e) => e.key === "Enter" && lookup()} placeholder="Р СњР В°Р С—РЎР‚.: 42" /></Field>
        <div className="grid content-end"><button onClick={lookup} disabled={!id.trim() || loading} className="px-4 py-2 rounded-xl bg-yellow-400 text-black font-medium disabled:opacity-50">{loading ? "Р ВРЎвЂ°Р ВµР СРІР‚В¦" : "Р СџРЎР‚Р С•Р Р†Р ВµРЎР‚Р С‘РЎвЂљРЎРЉ РЎРѓРЎвЂљР В°РЎвЂљРЎС“РЎРѓ"}</button></div>
      </div>
      {error && <div className="mt-3 text-red-400 text-sm">{error}</div>}
      {claim && <div className="mt-4 p-3 border border-zinc-800 rounded-xl bg-zinc-900/50">
        <div className="text-sm text-zinc-400">Р вЂ”Р В°РЎРЏР Р†Р С”Р В° #{claim.id}</div>
        <div className="text-lg font-semibold mt-1">{claim.brand} {claim.model}</div>
        <div className="text-sm mt-1">Р СњР ВµР С‘РЎРѓР С—РЎР‚Р В°Р Р†Р Р…Р С•РЎРѓРЎвЂљРЎРЉ: <span className="text-zinc-200">{claim.issue}</span></div>
        <div className="text-sm mt-1">Р РЋРЎвЂљР В°РЎвЂљРЎС“РЎРѓ: <span className="text-yellow-300 font-medium">{claim.status}</span></div>
        <div className="text-xs text-zinc-500 mt-1">Р РЋР С•Р В·Р Т‘Р В°Р Р…Р В°: {new Date(claim.created_at).toLocaleString()}</div>
      </div>}
    </SectionCard>
  );
}

/* ================= Р В Р В°Р В·Р Т‘Р ВµР В» Р’В«Р СџР С•Р Т‘Р Т‘Р ВµРЎР‚Р В¶Р С”Р В°Р’В» ================= */
function Support() {
  const [id, setId] = useState(""), [msg, setMsg] = useState(""), [sending, setSending] = useState(false), [ok, setOk] = useState<string | null>(null), [err, setErr] = useState<string | null>(null);
  const send = async () => {
    if (!id.trim() || !msg.trim()) return; setSending(true); setOk(null); setErr(null);
    try { await createSupportMessage({ repair_request: id.trim(), text: msg.trim() }); setOk("Р РЋР С•Р С•Р В±РЎвЂ°Р ВµР Р…Р С‘Р Вµ Р С•РЎвЂљР С—РЎР‚Р В°Р Р†Р В»Р ВµР Р…Р С•. Р СљРЎвЂ№ РЎРѓР Р†РЎРЏР В¶Р ВµР СРЎРѓРЎРЏ РЎРѓ Р Р†Р В°Р СР С‘."); setMsg(""); }
    catch (e: any) { setErr(e?.message || "Р СњР Вµ Р С—Р С•Р В»РЎС“РЎвЂЎР С‘Р В»Р С•РЎРѓРЎРЉ Р С•РЎвЂљР С—РЎР‚Р В°Р Р†Р С‘РЎвЂљРЎРЉ РЎРѓР С•Р С•Р В±РЎвЂ°Р ВµР Р…Р С‘Р Вµ"); }
    finally { setSending(false); }
  };
  return (
    <SectionCard title="Р СџР С•Р Т‘Р Т‘Р ВµРЎР‚Р В¶Р С”Р В°">
      <div className="grid md:grid-cols-2 gap-3">
        <Field label="ID Р В·Р В°РЎРЏР Р†Р С”Р С‘"><Input value={id} onChange={(e) => setId(e.target.value)} placeholder="Р СњР В°Р С—РЎР‚.: 42" /></Field>
        <Field label="Р РЋР С•Р С•Р В±РЎвЂ°Р ВµР Р…Р С‘Р Вµ"><Input value={msg} onChange={(e) => setMsg(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Р С™Р С•РЎР‚Р С•РЎвЂљР С”Р С• Р С•Р С—Р С‘РЎв‚¬Р С‘РЎвЂљР Вµ Р Р†Р С•Р С—РЎР‚Р С•РЎРѓРІР‚В¦" /></Field>
      </div>
      <div className="mt-3"><button onClick={send} disabled={!id.trim() || !msg.trim() || sending} className="px-4 py-2 rounded-xl bg-yellow-400 text-black font-medium disabled:opacity-50">{sending ? "Р С›РЎвЂљР С—РЎР‚Р В°Р Р†Р В»РЎРЏР ВµР СРІР‚В¦" : "Р С›РЎвЂљР С—РЎР‚Р В°Р Р†Р С‘РЎвЂљРЎРЉ"}</button></div>
      {ok && <div className="mt-3 text-green-400 text-sm">{ok}</div>}
      {err && <div className="mt-3 text-red-400 text-sm">{err}</div>}
    </SectionCard>
  );
}

/* ================= Р С™Р С•РЎР‚Р ВµР Р…РЎРЉ ================= */
export default function App() {
  const [tab, setTab] = useState<"Р В Р ВµР СР С•Р Р…РЎвЂљ" | "Р С›РЎвЂљРЎРѓР В»Р ВµР В¶Р С‘Р Р†Р В°Р Р…Р С‘Р Вµ" | "Р СџР С•Р Т‘Р Т‘Р ВµРЎР‚Р В¶Р С”Р В°">("Р В Р ВµР СР С•Р Р…РЎвЂљ");
  const [toast, setToast] = useState<string | null>(null);
  return (
    <ErrorBoundary>
      <div className="min-h-screen w-full text-zinc-100" style={{ background: `radial-gradient(600px circle at 50% 50%, rgba(250, 204, 21, 0.08), transparent 35%), #0b0e14` }}>
        <header className="sticky top-0 z-40 backdrop-blur bg-black/30 border-b border-zinc-800">
          <div className="max-w-6xl mx-auto px-4 py-3 flex items-center gap-4">
            <div className="flex items-center gap-2 select-none">
              <div className="w-8 h-8 rounded-xl bg-yellow-400 grid place-items-center text-black font-black">F</div>
              <div><div className="text-lg font-semibold">FixNet</div><div className="text-sm text-zinc-400">Р С™Р С•Р С–Р Т‘Р В° Р Р†Р В°Р В¶Р Р…Р С•, РЎвЂЎРЎвЂљР С•Р В±РЎвЂ№ РЎР‚Р В°Р В±Р С•РЎвЂљР В°Р В»Р С•</div></div>
            </div>
            <nav className="ml-6 flex gap-2 overflow-x-auto">
              {["Р В Р ВµР СР С•Р Р…РЎвЂљ", "Р С›РЎвЂљРЎРѓР В»Р ВµР В¶Р С‘Р Р†Р В°Р Р…Р С‘Р Вµ", "Р СџР С•Р Т‘Р Т‘Р ВµРЎР‚Р В¶Р С”Р В°"].map((t) => (
                <button key={t} onClick={() => setTab(t as any)}
                  className={classNames("px-3 py-2 rounded-xl text-sm border transition whitespace-nowrap",
                    tab === t ? "bg-yellow-400 text-black border-yellow-400" : "border-zinc-800 hover:border-zinc-600")}>{t}</button>
              ))}
            </nav>
            <div className="ml-auto flex items-center gap-2"><div className="px-3 py-2 rounded-xl border border-zinc-700 text-sm">РІвЂљР… RUB</div></div>
          </div>
        </header>

        <main className="max-w-6xl mx-auto p-4 grid md:grid-cols-3 gap-4">
          {tab === "Р В Р ВµР СР С•Р Р…РЎвЂљ" && <Repair onOrder={(id) => setToast(`Р вЂ”Р В°РЎРЏР Р†Р С”Р В° #${id} РЎРѓР С•Р В·Р Т‘Р В°Р Р…Р В°`)} />}
          {tab === "Р С›РЎвЂљРЎРѓР В»Р ВµР В¶Р С‘Р Р†Р В°Р Р…Р С‘Р Вµ" && <Tracking />}
          {tab === "Р СџР С•Р Т‘Р Т‘Р ВµРЎР‚Р В¶Р С”Р В°" && <Support />}
        </main>

        <footer className="max-w-6xl mx-auto px-4 py-6 text-zinc-400"><div className="text-sm">Р’В© 2025 FixNet</div></footer>
        {toast && <Toast text={toast} onClose={() => setToast(null)} />}
      </div>
    </ErrorBoundary>
  );
}

