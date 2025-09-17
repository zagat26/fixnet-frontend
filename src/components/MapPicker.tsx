// src/components/MapPicker.tsx
import React, { useEffect, useMemo, useRef } from "react";
import { DGIS_KEY, MAP_DEFAULT_CENTER, MAP_DEFAULT_ZOOM } from "../config";

declare global {
  interface Window {
    DG: any;
  }
}

type Center = {
  id: number;
  name: string;
  address: string;
  lat: number;
  lng: number;
  phone?: string;
  hours?: string;
};

type Props = {
  centers: Center[];
  selectedId?: number | null;
  onSelect?: (id: number) => void;
  userPos?: { lat: number; lng: number } | null;
};

function load2Gis(): Promise<any> {
  return new Promise((resolve, reject) => {
    // РЈР¶Рµ Р·Р°РіСЂСѓР¶РµРЅРѕ
    if (window.DG && typeof window.DG.then === "function") {
      window.DG.then(() => resolve(window.DG));
      return;
    }
    if (window.DG && window.DG.map) {
      return resolve(window.DG);
    }

    const s = document.createElement("script");
    const keyParam = DGIS_KEY ? `&key=${encodeURIComponent(DGIS_KEY)}` : "";
    s.src = `https://maps.api.2gis.ru/2.0/loader.js?pkg=full&skin=dark${keyParam}`;
    s.async = true;
    s.onload = () => {
      try {
        window.DG.then(() => resolve(window.DG));
      } catch (e) {
        // РЎС‚Р°СЂС‹Рµ СЃР±РѕСЂРєРё РјРѕРіСѓС‚ РЅРµ РёРјРµС‚СЊ DG.then вЂ” РїРѕРїСЂРѕР±СѓРµРј СЃСЂР°Р·Сѓ
        if (window.DG) resolve(window.DG);
        else reject(new Error("2GIS loader loaded, but DG is not available"));
      }
    };
    s.onerror = () => reject(new Error("Failed to load 2GIS loader"));
    document.head.appendChild(s);
  });
}

const MapPicker: React.FC<Props> = ({ centers, selectedId, onSelect, userPos }) => {
  const mapDivRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef<{ map?: any; markers?: any[]; selected?: any; userMarker?: any }>(
    {}
  );

  const initialCenter = useMemo<[number, number]>(() => {
    if (userPos) return [userPos.lat, userPos.lng];
    return MAP_DEFAULT_CENTER;
  }, [userPos]);

  useEffect(() => {
    let disposed = false;

    (async () => {
      try {
        const DG = await load2Gis();
        if (disposed || !mapDivRef.current) return;

        // РЎРѕР·РґР°С‘Рј РєР°СЂС‚Сѓ
        const map = DG.map(mapDivRef.current, {
          center: initialCenter,
          zoom: MAP_DEFAULT_ZOOM,
          // СѓР±РµСЂРё/РґРѕР±Р°РІСЊ РєРѕРЅС‚СЂРѕР»С‹ РїРѕ РІРєСѓСЃСѓ:
          zoomControl: true,
        });
        stateRef.current.map = map;

        // РњР°СЂРєРµСЂ РїРѕР»СЊР·РѕРІР°С‚РµР»СЏ (РµСЃР»Рё РµСЃС‚СЊ)
        if (userPos) {
          const um = DG.marker([userPos.lat, userPos.lng], {
            icon: DG.icon({
              iconUrl:
                "data:image/svg+xml;utf8," +
                encodeURIComponent(
                  '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 24 24" fill="#4ade80"><circle cx="12" cy="12" r="8"/></svg>'
                ),
              iconSize: [28, 28],
              iconAnchor: [14, 14],
            }),
          }).addTo(map);
          stateRef.current.userMarker = um;
        }

        // РњР°СЂРєРµСЂС‹ СЃРµСЂРІРёСЃРѕРІ
        const markers: any[] = [];
        centers.forEach((c) => {
          const m = DG.marker([c.lat, c.lng]).addTo(map);
          m.bindPopup(
            `<b>${c.name}</b><br/>${c.address}${
              c.phone ? `<br/>${c.phone}` : ""
            }${c.hours ? `<br/>${c.hours}` : ""}`
          );
          m.on("click", () => onSelect?.(c.id));
          markers.push({ id: c.id, m });
        });
        stateRef.current.markers = markers;

        // Р’С‹РґРµР»РµРЅРёРµ РІС‹Р±СЂР°РЅРЅРѕРіРѕ
        if (selectedId != null) {
          const found = markers.find((x) => x.id === selectedId);
          if (found) {
            found.m.openPopup();
            map.setView(found.m.getLatLng(), Math.max(map.getZoom(), 13));
            stateRef.current.selected = found.m;
          }
        }
      } catch (err) {
        console.error("2GIS init error:", err);
      }
    })();

    return () => {
      disposed = true;
      // Р°РєРєСѓСЂР°С‚РЅРѕ СѓР±СЂР°С‚СЊ РєР°СЂС‚Сѓ
      try {
        if (stateRef.current.selected) stateRef.current.selected = undefined;
        if (stateRef.current.userMarker) {
          stateRef.current.userMarker.remove?.();
          stateRef.current.userMarker = undefined;
        }
        if (stateRef.current.markers) {
          stateRef.current.markers.forEach((x) => x.m.remove?.());
          stateRef.current.markers = [];
        }
        if (stateRef.current.map) {
          stateRef.current.map.remove?.();
          stateRef.current.map = undefined;
        }
      } catch {}
    };
    // initialCenter Рё centers РјРµРЅСЏСЋС‚СЃСЏ С‡Р°СЃС‚Рѕ вЂ” РёРЅРёС†РёР°Р»РёР·Р°С†РёСЋ РґРµР»Р°РµРј РѕРґРёРЅ СЂР°Р·,
    // Р° РЅРёР¶Рµ РµСЃС‚СЊ РѕС‚РґРµР»СЊРЅС‹Рµ СЌС„С„РµРєС‚С‹ РґР»СЏ СЂРµР°РєС†РёР№ РЅР° РёР·РјРµРЅРµРЅРёСЏ.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // РћР±РЅРѕРІР»РµРЅРёРµ РјР°СЂРєРµСЂРѕРІ РїСЂРё СЃРјРµРЅРµ СЃРїРёСЃРєР° С†РµРЅС‚СЂРѕРІ
  useEffect(() => {
    const DG = window.DG;
    const map = stateRef.current.map;
    if (!DG || !map) return;

    // РѕС‡РёСЃС‚РёРј СЃС‚Р°СЂС‹Рµ
    stateRef.current.markers?.forEach((x) => x.m.remove?.());
    stateRef.current.markers = [];

    centers.forEach((c) => {
      const m = DG.marker([c.lat, c.lng]).addTo(map);
      m.bindPopup(
        `<b>${c.name}</b><br/>${c.address}${
          c.phone ? `<br/>${c.phone}` : ""
        }${c.hours ? `<br/>${c.hours}` : ""}`
      );
      m.on("click", () => onSelect?.(c.id));
      stateRef.current.markers!.push({ id: c.id, m });
    });
  }, [centers, onSelect]);

  // Р РµР°РєС†РёСЏ РЅР° РІС‹Р±РѕСЂ С†РµРЅС‚СЂР°
  useEffect(() => {
    const map = stateRef.current.map;
    if (!map || selectedId == null || !stateRef.current.markers) return;
    const found = stateRef.current.markers.find((x) => x.id === selectedId);
    if (found) {
      found.m.openPopup();
      map.setView(found.m.getLatLng(), Math.max(map.getZoom(), 13));
      stateRef.current.selected = found.m;
    }
  }, [selectedId]);

  return (
    <div
      ref={mapDivRef}
      className="w-full h-[420px] rounded-2xl overflow-hidden bg-zinc-900"
      // Р’РђР–РќРћ: РІС‹СЃРѕС‚Р°, РёРЅР°С‡Рµ 2Р“РРЎ РЅРµ РЅР°СЂРёСЃСѓРµС‚СЃСЏ
    />
  );
};

export default MapPicker;
