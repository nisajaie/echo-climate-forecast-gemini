import React, { useRef, useEffect, useState, useCallback } from "react";
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  useMap,
  useMapsLibrary,
} from "@vis.gl/react-google-maps";
import {
  WORLD_MAP_DATA,
  CLIMATE_LAYERS,
  evaluateClimateGrid,
  ScenarioDetails,
  ClimateLayer,
} from "../data/worldMap";
import { SimulationConfig, CustomUploadedLayer } from "../types";
import {
  RotateCcw,
  Globe2,
  Map as MapIcon,
  Layers,
  Orbit,
  Compass,
  Pause,
} from "lucide-react";

const ATTRIBUTION_IDS = ["gmp_mcp_codeassist_v1_aistudio"];

const API_KEY =
  (import.meta as any).env?.VITE_GOOGLE_MAPS_API_KEY ||
  process.env.GOOGLE_MAPS_PLATFORM_KEY ||
  (import.meta as any).env?.VITE_GOOGLE_MAPS_PLATFORM_KEY ||
  (globalThis as any).GOOGLE_MAPS_PLATFORM_KEY ||
  "";

const hasValidKey = Boolean(API_KEY) && API_KEY !== "YOUR_API_KEY";

interface SharedViewport {
  lat: number;
  lng: number;
  zoom: number;
  range: number;
  tilt: number;
  heading: number;
}

const DEFAULT_VIEWPORT: SharedViewport = {
  lat: 20,
  lng: 0,
  zoom: 2.3,
  range: 18500000,
  tilt: 0,
  heading: 0,
};

function zoomToRange(zoom: number): number {
  const clamped = Math.max(1.5, Math.min(18, zoom));
  return Math.round(Math.min(24000000, Math.max(1200, 48000000 / Math.pow(2, clamped - 1))));
}

function rangeToZoom(range: number): number {
  const clamped = Math.max(1000, Math.min(25000000, range));
  return Number(Math.max(2, Math.min(18, 1 + Math.log2(48000000 / clamped))).toFixed(2));
}

function parseHexColor(c: string): { r: number; g: number; b: number } {
  const s = c.startsWith("#") ? c.slice(1) : c;
  if (s.length === 3) {
    return {
      r: parseInt(s[0] + s[0], 16),
      g: parseInt(s[1] + s[1], 16),
      b: parseInt(s[2] + s[2], 16),
    };
  }
  return {
    r: parseInt(s.slice(0, 2), 16),
    g: parseInt(s.slice(2, 4), 16),
    b: parseInt(s.slice(4, 6), 16),
  };
}

function toHexByte(val: number): string {
  const clamped = Math.max(0, Math.min(255, Math.round(val)));
  return clamped.toString(16).padStart(2, "0");
}

function interpolateColors(color1: string, color2: string, factor: number): string {
  const c1 = parseHexColor(color1);
  const c2 = parseHexColor(color2);
  const r = c1.r + (c2.r - c1.r) * factor;
  const g = c1.g + (c2.g - c1.g) * factor;
  const b = c1.b + (c2.b - c1.b) * factor;
  return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
}

function getLayerColor(val: number, scale: { val: number; color: string }[]): string {
  if (!scale || scale.length === 0) return "#94a3b8";
  if (val <= scale[0].val) return scale[0].color;
  if (val >= scale[scale.length - 1].val) return scale[scale.length - 1].color;

  for (let i = 0; i < scale.length - 1; i++) {
    const c1 = scale[i];
    const c2 = scale[i + 1];
    if (val >= c1.val && val <= c2.val) {
      const span = c2.val - c1.val;
      const ratio = span === 0 ? 0 : (val - c1.val) / span;
      return interpolateColors(c1.color, c2.color, ratio);
    }
  }
  return "#94a3b8";
}

function hexWithAlpha(hex: string, opacity: number): string {
  const clean = hex.startsWith("#") ? hex.slice(1) : hex;
  const rgb =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean.slice(0, 6);
  return `#${rgb}${toHexByte(opacity * 255)}`;
}

function checkWebGL2Support(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2"));
  } catch {
    return false;
  }
}

export interface ClimateMapProps {
  config: SimulationConfig;
  selectedScenario: ScenarioDetails;
  customLayers: CustomUploadedLayer[];
  onInspectNode: (
    data: { lat: number; lng: number; values: { [key: string]: string | number } } | null
  ) => void;
  onChangeProjection?: (projection: "2d" | "3d") => void;
}

// ============================================================================
// 2D MAP OVERLAYS
// ============================================================================

interface GridOverlay2DProps {
  config: SimulationConfig;
  activeLayer: ClimateLayer | undefined;
  visible: boolean;
}

function GridOverlay2D({ config, activeLayer, visible }: GridOverlay2DProps) {
  const map = useMap();

  useEffect(() => {
    if (!map || !activeLayer || !visible || config.layer === "custom") return;

    const rectangles: google.maps.Rectangle[] = [];
    const gridStep = 8.0;
    const halfStep = gridStep / 2.0;

    for (let lat = -72; lat <= 72; lat += gridStep) {
      for (let lng = -180; lng <= 180; lng += gridStep) {
        const val = evaluateClimateGrid(lng, lat, config.year, config.scenario, config.layer);
        if (config.layer === "fires" && val === 0) continue;

        const colorStr = getLayerColor(val, activeLayer.colorScale);
        const opacity =
          config.layer === "fires" ? 0.68 : config.layer === "ice-sheets" ? 0.72 : 0.42;

        const west = Math.max(-180, lng - halfStep);
        const east = Math.min(180, lng + halfStep);
        const south = Math.max(-85, lat - halfStep);
        const north = Math.min(85, lat + halfStep);

        const rect = new google.maps.Rectangle({
          map,
          bounds: { west, east, south, north },
          strokeWeight: 0,
          fillColor: colorStr,
          fillOpacity: opacity,
          clickable: false,
        });
        rectangles.push(rect);
      }
    }

    return () => {
      rectangles.forEach((r) => r.setMap(null));
    };
  }, [map, config.year, config.scenario, config.layer, activeLayer, visible]);

  return null;
}

interface CustomLayersOverlay2DProps {
  customLayers: CustomUploadedLayer[];
  layer: string;
  visible: boolean;
}

function CustomLayersOverlay2D({ customLayers, layer, visible }: CustomLayersOverlay2DProps) {
  const map = useMap();

  useEffect(() => {
    if (!map || !visible || layer !== "custom") return;

    const circles: google.maps.Circle[] = [];

    customLayers.forEach((lay) => {
      lay.points.forEach((pt) => {
        const hue = Math.max(0, Math.min(120, 120 + pt.value * 2.5));
        const color = `hsl(${hue}, 90%, 55%)`;
        const radius = (pt.altitude || 1) * 150000;

        const circle = new google.maps.Circle({
          map,
          center: { lat: pt.lat, lng: pt.lng },
          radius,
          fillColor: color,
          fillOpacity: 0.65,
          strokeColor: "#ffffff",
          strokeOpacity: 0.8,
          strokeWeight: 1,
          clickable: false,
        });
        circles.push(circle);
      });
    });

    return () => {
      circles.forEach((c) => c.setMap(null));
    };
  }, [map, customLayers, layer, visible]);

  return null;
}

interface Map2DActionsRef {
  zoomIn: () => void;
  zoomOut: () => void;
  reset: () => void;
}

interface FlatMap2DViewProps {
  config: SimulationConfig;
  activeLayer: ClimateLayer | undefined;
  customLayers: CustomUploadedLayer[];
  basemap2D: "dark" | "satellite";
  showOverlay: boolean;
  inspectionPoint: { lat: number; lng: number } | null;
  sharedViewRef: React.MutableRefObject<SharedViewport>;
  actionsRef: React.MutableRefObject<Map2DActionsRef | null>;
  onTriggerInspection: (lat: number, lng: number) => void;
  onCameraTelemetry: (lat: number, lng: number, altKm: number) => void;
}

function Map2DController({
  actionsRef,
  sharedViewRef,
  onResetInspection,
}: {
  actionsRef: React.MutableRefObject<Map2DActionsRef | null>;
  sharedViewRef: React.MutableRefObject<SharedViewport>;
  onResetInspection: () => void;
}) {
  const map = useMap();

  useEffect(() => {
    if (!map) return;

    actionsRef.current = {
      zoomIn: () => {
        const current = map.getZoom() ?? 2;
        map.setZoom(Math.min(18, current + 1));
      },
      zoomOut: () => {
        const current = map.getZoom() ?? 2;
        map.setZoom(Math.max(2, current - 1));
      },
      reset: () => {
        map.setCenter({ lat: DEFAULT_VIEWPORT.lat, lng: DEFAULT_VIEWPORT.lng });
        map.setZoom(DEFAULT_VIEWPORT.zoom);
        sharedViewRef.current = { ...DEFAULT_VIEWPORT };
        onResetInspection();
      },
    };

    return () => {
      actionsRef.current = null;
    };
  }, [map, actionsRef, sharedViewRef, onResetInspection]);

  return null;
}

function FlatMap2DView({
  config,
  activeLayer,
  customLayers,
  basemap2D,
  showOverlay,
  inspectionPoint,
  sharedViewRef,
  actionsRef,
  onTriggerInspection,
  onCameraTelemetry,
  onResetInspection,
}: FlatMap2DViewProps & { onResetInspection: () => void }) {
  const [hoveredCity, setHoveredCity] = useState<string | null>(null);
  const initialCenter = {
    lat: sharedViewRef.current.lat,
    lng: sharedViewRef.current.lng,
  };
  const initialZoom = sharedViewRef.current.zoom;

  return (
    <div className="w-full h-full relative" style={{ minHeight: "280px" }}>
      <GoogleMap
        defaultCenter={initialCenter}
        defaultZoom={initialZoom}
        mapId="DEMO_MAP_ID"
        colorScheme={basemap2D === "dark" ? "DARK" : "LIGHT"}
        mapTypeId={basemap2D === "satellite" ? "hybrid" : "roadmap"}
        disableDefaultUI={true}
        gestureHandling="greedy"
        minZoom={2}
        maxZoom={16}
        onCameraChanged={(ev) => {
          const { center, zoom } = ev.detail;
          if (!center) return;
          const range = zoomToRange(zoom);
          sharedViewRef.current = {
            ...sharedViewRef.current,
            lat: center.lat,
            lng: center.lng,
            zoom,
            range,
          };
          onCameraTelemetry(center.lat, center.lng, Math.round(range / 1000));
        }}
        onClick={(e) => {
          const latLng = e.detail?.latLng;
          if (latLng) {
            onTriggerInspection(latLng.lat, latLng.lng);
          }
        }}
        internalUsageAttributionIds={ATTRIBUTION_IDS}
        style={{ width: "100%", height: "100%" }}
      >
        <Map2DController
          actionsRef={actionsRef}
          sharedViewRef={sharedViewRef}
          onResetInspection={onResetInspection}
        />

        <GridOverlay2D config={config} activeLayer={activeLayer} visible={showOverlay} />

        <CustomLayersOverlay2D
          customLayers={customLayers}
          layer={config.layer}
          visible={showOverlay}
        />

        {WORLD_MAP_DATA.vulnerableCities.map((city) => {
          const isHovered = hoveredCity === city.name;
          const isInspected =
            inspectionPoint !== null &&
            Math.abs(inspectionPoint.lat - city.lat) < 0.15 &&
            Math.abs(inspectionPoint.lng - city.lng) < 0.15;
          const isActive = isHovered || isInspected;

          return (
            <AdvancedMarker
              key={city.name}
              position={{ lat: city.lat, lng: city.lng }}
              onClick={() => onTriggerInspection(city.lat, city.lng)}
            >
              <div
                className="relative flex flex-col items-center justify-center cursor-pointer select-none"
                onMouseEnter={() => setHoveredCity(city.name)}
                onMouseLeave={() => setHoveredCity(null)}
              >
                <div
                  className={`rounded-full transition-all duration-150 ${
                    isActive
                      ? "w-3.5 h-3.5 bg-rose-500 border-2 border-white shadow-md shadow-rose-900/60"
                      : "w-2.5 h-2.5 bg-amber-400 border border-slate-950 shadow"
                  }`}
                />
                <div
                  className={`mt-1 px-1.5 py-0.5 rounded border text-[9px] font-mono whitespace-nowrap transition-colors backdrop-blur-sm ${
                    isActive
                      ? "bg-slate-900/95 border-rose-500 text-rose-200 font-bold"
                      : "bg-slate-950/85 border-slate-800 text-slate-300 font-medium"
                  }`}
                >
                  {city.name}
                </div>
              </div>
            </AdvancedMarker>
          );
        })}

        {inspectionPoint && (
          <AdvancedMarker position={inspectionPoint}>
            <div className="w-7 h-7 flex items-center justify-center">
              <div className="w-6 h-6 rounded-full border-2 border-cyan-400 flex items-center justify-center bg-cyan-950/30 shadow-lg shadow-cyan-500/20">
                <div className="w-2 h-2 rounded-full bg-cyan-400" />
              </div>
            </div>
          </AdvancedMarker>
        )}
      </GoogleMap>
    </div>
  );
}

// ============================================================================
// 3D PHOTOREALISTIC INTERACTIVE GLOBE (maps3d Map3DElement)
// ============================================================================

interface Globe3DActionsRef {
  zoomIn: () => void;
  zoomOut: () => void;
  cycleTilt: () => void;
  toggleOrbit: () => void;
  reset: () => void;
}

interface Globe3DViewProps {
  config: SimulationConfig;
  activeLayer: ClimateLayer | undefined;
  customLayers: CustomUploadedLayer[];
  basemap3D: "HYBRID" | "SATELLITE";
  showOverlay: boolean;
  inspectionPoint: { lat: number; lng: number } | null;
  sharedViewRef: React.MutableRefObject<SharedViewport>;
  actionsRef: React.MutableRefObject<Globe3DActionsRef | null>;
  isOrbiting: boolean;
  onOrbitStateChange: (orbiting: boolean) => void;
  onTiltLabelChange: (tiltDeg: number) => void;
  onTriggerInspection: (lat: number, lng: number) => void;
  onCameraTelemetry: (lat: number, lng: number, altKm: number) => void;
  onResetInspection: () => void;
}

function Globe3DView({
  config,
  activeLayer,
  customLayers,
  basemap3D,
  showOverlay,
  inspectionPoint,
  sharedViewRef,
  actionsRef,
  isOrbiting,
  onOrbitStateChange,
  onTiltLabelChange,
  onTriggerInspection,
  onCameraTelemetry,
  onResetInspection,
}: Globe3DViewProps) {
  const maps3dLib = useMapsLibrary("maps3d") as any;
  const markerLib = useMapsLibrary("marker") as any;

  const containerRef = useRef<HTMLDivElement | null>(null);
  const map3DRef = useRef<any>(null);
  const gridPolygonsRef = useRef<any[]>([]);
  const cityMarkersRef = useRef<any[]>([]);
  const customMarkersRef = useRef<any[]>([]);
  const inspectMarkerRef = useRef<any>(null);

  const onTriggerInspectionRef = useRef(onTriggerInspection);
  onTriggerInspectionRef.current = onTriggerInspection;

  const onCameraTelemetryRef = useRef(onCameraTelemetry);
  onCameraTelemetryRef.current = onCameraTelemetry;

  const onOrbitStateChangeRef = useRef(onOrbitStateChange);
  onOrbitStateChangeRef.current = onOrbitStateChange;

  const onTiltLabelChangeRef = useRef(onTiltLabelChange);
  onTiltLabelChangeRef.current = onTiltLabelChange;

  const onResetInspectionRef = useRef(onResetInspection);
  onResetInspectionRef.current = onResetInspection;

  const [webglSupported] = useState<boolean>(() => checkWebGL2Support());
  const [globeReady, setGlobeReady] = useState(false);

  // 1. Imperatively mount Map3DElement (CF8: never pass complex objects as JSX attributes)
  useEffect(() => {
    if (!webglSupported || !maps3dLib || !containerRef.current) return;

    const { Map3DElement } = maps3dLib;
    if (!Map3DElement) return;

    const start = sharedViewRef.current;
    const map3d = new Map3DElement({
      center: { lat: start.lat, lng: start.lng, altitude: 0 },
      range: start.range,
      tilt: start.tilt,
      heading: start.heading,
      mode: basemap3D,
      defaultUIHidden: true,
      internalUsageAttributionIds: ATTRIBUTION_IDS,
    });

    map3d.style.width = "100%";
    map3d.style.height = "100%";
    map3d.style.display = "block";

    const container = containerRef.current;
    container.innerHTML = "";
    container.appendChild(map3d);
    map3DRef.current = map3d;
    setGlobeReady(true);

    const syncSharedCamera = () => {
      const c = map3d.center;
      const r = typeof map3d.range === "number" ? map3d.range : sharedViewRef.current.range;
      const t = typeof map3d.tilt === "number" ? map3d.tilt : 0;
      const h = typeof map3d.heading === "number" ? map3d.heading : 0;
      if (c && typeof c.lat === "number" && typeof c.lng === "number") {
        sharedViewRef.current = {
          lat: c.lat,
          lng: c.lng,
          zoom: rangeToZoom(r),
          range: r,
          tilt: t,
          heading: h,
        };
        onCameraTelemetryRef.current(c.lat, c.lng, Math.round(r / 1000));
        onTiltLabelChangeRef.current(Math.round(t));
      }
    };

    const handleGlobeClick = (event: any) => {
      const pos = event?.position;
      if (pos && typeof pos.lat === "number" && typeof pos.lng === "number") {
        onTriggerInspectionRef.current(pos.lat, pos.lng);
      }
    };

    const handleAnimationEnd = () => {
      onOrbitStateChangeRef.current(false);
    };

    map3d.addEventListener("gmp-click", handleGlobeClick);
    map3d.addEventListener("gmp-centerchange", syncSharedCamera);
    map3d.addEventListener("gmp-rangechange", syncSharedCamera);
    map3d.addEventListener("gmp-tiltchange", syncSharedCamera);
    map3d.addEventListener("gmp-headingchange", syncSharedCamera);
    map3d.addEventListener("gmp-animationend", handleAnimationEnd);

    onCameraTelemetryRef.current(start.lat, start.lng, Math.round(start.range / 1000));
    onTiltLabelChangeRef.current(Math.round(start.tilt));

    actionsRef.current = {
      zoomIn: () => {
        if (!map3DRef.current) return;
        const m = map3DRef.current;
        const currentRange = typeof m.range === "number" ? m.range : 18500000;
        const nextRange = Math.max(1500, Math.round(currentRange * 0.55));
        const c = m.center || { lat: 20, lng: 0, altitude: 0 };
        m.flyCameraTo({
          endCamera: {
            center: { lat: c.lat, lng: c.lng, altitude: 0 },
            range: nextRange,
            tilt: m.tilt ?? 0,
            heading: m.heading ?? 0,
          },
          durationMillis: 650,
        });
      },
      zoomOut: () => {
        if (!map3DRef.current) return;
        const m = map3DRef.current;
        const currentRange = typeof m.range === "number" ? m.range : 18500000;
        const nextRange = Math.min(24000000, Math.round(currentRange * 1.8));
        const c = m.center || { lat: 20, lng: 0, altitude: 0 };
        m.flyCameraTo({
          endCamera: {
            center: { lat: c.lat, lng: c.lng, altitude: 0 },
            range: nextRange,
            tilt: nextRange > 14000000 ? 0 : m.tilt ?? 0,
            heading: m.heading ?? 0,
          },
          durationMillis: 650,
        });
      },
      cycleTilt: () => {
        if (!map3DRef.current) return;
        const m = map3DRef.current;
        const currentTilt = typeof m.tilt === "number" ? m.tilt : 0;
        const nextTilt = currentTilt < 20 ? 45 : currentTilt < 55 ? 67 : 0;
        const currentRange = typeof m.range === "number" ? m.range : 18500000;
        const adjustedRange =
          nextTilt > 0 && currentRange > 12000000 ? 7500000 : currentRange;
        const c = m.center || { lat: 20, lng: 0, altitude: 0 };
        m.flyCameraTo({
          endCamera: {
            center: { lat: c.lat, lng: c.lng, altitude: 0 },
            range: adjustedRange,
            tilt: nextTilt,
            heading: m.heading ?? 0,
          },
          durationMillis: 850,
        });
        onTiltLabelChangeRef.current(nextTilt);
      },
      toggleOrbit: () => {
        if (!map3DRef.current) return;
        const m = map3DRef.current;
        if (m.__isOrbiting) {
          if (typeof m.stopCameraAnimation === "function") {
            m.stopCameraAnimation();
          }
          m.__isOrbiting = false;
          onOrbitStateChangeRef.current(false);
        } else {
          const c = m.center || { lat: 20, lng: 0, altitude: 0 };
          const currentRange = typeof m.range === "number" ? m.range : 18500000;
          const targetRange = Math.min(currentRange, 14000000);
          const targetTilt = Math.max(m.tilt ?? 0, 25);
          m.__isOrbiting = true;
          onOrbitStateChangeRef.current(true);
          if (typeof m.flyCameraAround === "function") {
            m.flyCameraAround({
              camera: {
                center: { lat: c.lat, lng: c.lng, altitude: 0 },
                range: targetRange,
                tilt: targetTilt,
                heading: m.heading ?? 0,
              },
              durationMillis: 28000,
              rounds: 1,
            });
          }
        }
      },
      reset: () => {
        if (!map3DRef.current) return;
        const m = map3DRef.current;
        if (typeof m.stopCameraAnimation === "function") {
          m.stopCameraAnimation();
        }
        m.__isOrbiting = false;
        onOrbitStateChangeRef.current(false);
        sharedViewRef.current = { ...DEFAULT_VIEWPORT };
        m.flyCameraTo({
          endCamera: {
            center: { lat: DEFAULT_VIEWPORT.lat, lng: DEFAULT_VIEWPORT.lng, altitude: 0 },
            range: DEFAULT_VIEWPORT.range,
            tilt: DEFAULT_VIEWPORT.tilt,
            heading: DEFAULT_VIEWPORT.heading,
          },
          durationMillis: 1100,
        });
        onTiltLabelChangeRef.current(0);
        onResetInspectionRef.current();
      },
    };

    return () => {
      map3d.removeEventListener("gmp-click", handleGlobeClick);
      map3d.removeEventListener("gmp-centerchange", syncSharedCamera);
      map3d.removeEventListener("gmp-rangechange", syncSharedCamera);
      map3d.removeEventListener("gmp-tiltchange", syncSharedCamera);
      map3d.removeEventListener("gmp-headingchange", syncSharedCamera);
      map3d.removeEventListener("gmp-animationend", handleAnimationEnd);
      actionsRef.current = null;
      map3DRef.current = null;
      setGlobeReady(false);
      if (container.contains(map3d)) {
        container.removeChild(map3d);
      }
    };
  }, [webglSupported, maps3dLib, sharedViewRef, actionsRef]);

  // Keep orbit flag synchronized when animation finishes
  useEffect(() => {
    if (map3DRef.current) {
      map3DRef.current.__isOrbiting = isOrbiting;
    }
  }, [isOrbiting]);

  // 2. Sync 3D basemap mode without remounting globe
  useEffect(() => {
    if (map3DRef.current) {
      map3DRef.current.mode = basemap3D;
    }
  }, [basemap3D]);

  // 3. Render 3D Climate Grid Polygons via Polygon3DElement
  useEffect(() => {
    const map3d = map3DRef.current;
    if (!globeReady || !map3d || !maps3dLib?.Polygon3DElement) return;

    // Clean up previous polygons
    gridPolygonsRef.current.forEach((poly) => poly.remove());
    gridPolygonsRef.current = [];

    if (!showOverlay || !activeLayer || config.layer === "custom") return;

    const { Polygon3DElement } = maps3dLib;
    const gridStep = 15;
    const halfStep = gridStep / 2;
    const opacity =
      config.layer === "fires" ? 0.62 : config.layer === "ice-sheets" ? 0.65 : 0.38;

    const created: any[] = [];
    for (let lat = -75; lat <= 75; lat += gridStep) {
      for (let lng = -180; lng < 180; lng += gridStep) {
        const val = evaluateClimateGrid(lng, lat, config.year, config.scenario, config.layer);
        if (config.layer === "fires" && val === 0) continue;

        const baseHex = getLayerColor(val, activeLayer.colorScale);
        const fillColor = hexWithAlpha(baseHex, opacity);

        const west = Math.max(-180, lng - halfStep);
        const east = Math.min(180, lng + halfStep);
        const south = Math.max(-84, lat - halfStep);
        const north = Math.min(84, lat + halfStep);

        const polygon = new Polygon3DElement({
          altitudeMode: "CLAMP_TO_GROUND",
          fillColor,
          strokeColor: "#00000000",
          strokeWidth: 0,
          drawsOccludedSegments: false,
        });

        polygon.path = [
          { lat: north, lng: west },
          { lat: north, lng: east },
          { lat: south, lng: east },
          { lat: south, lng: west },
          { lat: north, lng: west },
        ];

        map3d.append(polygon);
        created.push(polygon);
      }
    }

    gridPolygonsRef.current = created;

    return () => {
      created.forEach((poly) => poly.remove());
      gridPolygonsRef.current = [];
    };
  }, [globeReady, maps3dLib, config.year, config.scenario, config.layer, activeLayer, showOverlay]);

  // 4. Render Vulnerable Coastal Cities as Marker3DInteractiveElement + PinElement
  useEffect(() => {
    const map3d = map3DRef.current;
    if (!globeReady || !map3d || !maps3dLib?.Marker3DInteractiveElement || !markerLib?.PinElement) {
      return;
    }

    cityMarkersRef.current.forEach(({ marker, handler }) => {
      marker.removeEventListener("gmp-click", handler);
      marker.remove();
    });
    cityMarkersRef.current = [];

    const { Marker3DInteractiveElement } = maps3dLib;
    const { PinElement } = markerLib;

    const created: Array<{ marker: any; handler: () => void }> = [];

    WORLD_MAP_DATA.vulnerableCities.forEach((city) => {
      const marker = new Marker3DInteractiveElement({
        position: { lat: city.lat, lng: city.lng, altitude: 0 },
        altitudeMode: "CLAMP_TO_GROUND",
        label: city.name,
        title: `${city.name} (${city.riskFactor})`,
      });

      const pin = new PinElement({
        background: "#f59e0b",
        borderColor: "#0f172a",
        glyphColor: "#0f172a",
        scale: 0.75,
      });
      marker.append(pin);

      const handler = () => {
        onTriggerInspectionRef.current(city.lat, city.lng);
        if (map3DRef.current && typeof map3DRef.current.flyCameraTo === "function") {
          map3DRef.current.flyCameraTo({
            endCamera: {
              center: { lat: city.lat, lng: city.lng, altitude: 0 },
              range: 2600000,
              tilt: 45,
              heading: 0,
            },
            durationMillis: 1200,
          });
        }
      };

      marker.addEventListener("gmp-click", handler);
      map3d.append(marker);
      created.push({ marker, handler });
    });

    cityMarkersRef.current = created;

    return () => {
      created.forEach(({ marker, handler }) => {
        marker.removeEventListener("gmp-click", handler);
        marker.remove();
      });
      cityMarkersRef.current = [];
    };
  }, [globeReady, maps3dLib, markerLib]);

  // 5. Render Custom Uploaded GIS Points in 3D with extrusion
  useEffect(() => {
    const map3d = map3DRef.current;
    if (!globeReady || !map3d || !maps3dLib?.Marker3DInteractiveElement || !markerLib?.PinElement) {
      return;
    }

    customMarkersRef.current.forEach((m) => m.remove());
    customMarkersRef.current = [];

    if (!showOverlay || config.layer !== "custom") return;

    const { Marker3DInteractiveElement } = maps3dLib;
    const { PinElement } = markerLib;
    const created: any[] = [];

    customLayers.forEach((lay) => {
      lay.points.forEach((pt, idx) => {
        const marker = new Marker3DInteractiveElement({
          position: {
            lat: pt.lat,
            lng: pt.lng,
            altitude: Math.max(20000, (pt.altitude || 20) * 5000),
          },
          altitudeMode: "RELATIVE_TO_GROUND",
          extruded: true,
          label: `${pt.value.toFixed(1)}`,
          title: `${lay.name} #${idx + 1}`,
        });

        const pin = new PinElement({
          background: "#38bdf8",
          borderColor: "#ffffff",
          glyphColor: "#0f172a",
          scale: 0.7,
        });
        marker.append(pin);

        marker.addEventListener("gmp-click", () => {
          onTriggerInspectionRef.current(pt.lat, pt.lng);
        });

        map3d.append(marker);
        created.push(marker);
      });
    });

    customMarkersRef.current = created;

    return () => {
      created.forEach((m) => m.remove());
      customMarkersRef.current = [];
    };
  }, [globeReady, maps3dLib, markerLib, customLayers, config.layer, showOverlay]);

  // 6. Active Inspection Node Pin in 3D
  useEffect(() => {
    const map3d = map3DRef.current;
    if (!globeReady || !map3d || !maps3dLib?.Marker3DInteractiveElement || !markerLib?.PinElement) {
      return;
    }

    if (inspectMarkerRef.current) {
      inspectMarkerRef.current.remove();
      inspectMarkerRef.current = null;
    }

    if (!inspectionPoint) return;

    const { Marker3DInteractiveElement } = maps3dLib;
    const { PinElement } = markerLib;

    const marker = new Marker3DInteractiveElement({
      position: { lat: inspectionPoint.lat, lng: inspectionPoint.lng, altitude: 60000 },
      altitudeMode: "RELATIVE_TO_GROUND",
      extruded: true,
      label: `${inspectionPoint.lat.toFixed(1)}°, ${inspectionPoint.lng.toFixed(1)}°`,
    });

    const pin = new PinElement({
      background: "#22d3ee",
      borderColor: "#ffffff",
      glyphColor: "#083344",
      scale: 0.9,
    });
    marker.append(pin);

    map3d.append(marker);
    inspectMarkerRef.current = marker;

    return () => {
      if (inspectMarkerRef.current) {
        inspectMarkerRef.current.remove();
        inspectMarkerRef.current = null;
      }
    };
  }, [globeReady, maps3dLib, markerLib, inspectionPoint]);

  if (!webglSupported) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-[#030712] text-slate-300 p-6 text-center">
        <div className="max-w-sm bg-[#0b0f1a] border border-slate-800 rounded-lg p-5 space-y-2">
          <Globe2 className="h-8 w-8 text-blue-400 mx-auto" />
          <h3 className="text-sm font-bold text-white">WebGL2 Required for 3D Globe</h3>
          <p className="text-xs text-slate-400 leading-relaxed">
            Your browser graphics context does not support WebGL2. Switch to the{" "}
            <strong className="text-slate-200">2D Map</strong> tab to continue exploring climate
            projections.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full relative bg-[#02040a]" style={{ minHeight: "280px" }}>
      <div ref={containerRef} className="w-full h-full" />
      {!globeReady && (
        <div className="absolute inset-0 flex items-center justify-center bg-[#02040a]/90 pointer-events-none">
          <div className="flex items-center gap-2.5 px-3.5 py-2 rounded-md bg-[#0b0f1a] border border-slate-800 text-xs font-mono text-slate-300">
            <Globe2 className="h-4 w-4 text-blue-400 animate-spin" />
            <span>Initializing Photorealistic 3D Globe…</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// MAIN INNER VIEWPORT WITH 2D / 3D TAB SWITCHER
// ============================================================================

function ClimateMapInner({
  config,
  selectedScenario,
  customLayers,
  onInspectNode,
  onChangeProjection,
}: ClimateMapProps) {
  const [localProjection, setLocalProjection] = useState<"2d" | "3d">(config.projection);
  const [basemap2D, setBasemap2D] = useState<"dark" | "satellite">("dark");
  const [basemap3D, setBasemap3D] = useState<"HYBRID" | "SATELLITE">("HYBRID");
  const [showOverlay, setShowOverlay] = useState<boolean>(true);
  const [isOrbiting, setIsOrbiting] = useState<boolean>(false);
  const [tiltDeg, setTiltDeg] = useState<number>(0);
  const [cameraTelemetry, setCameraTelemetry] = useState<{
    lat: number;
    lng: number;
    altKm: number;
  }>({
    lat: DEFAULT_VIEWPORT.lat,
    lng: DEFAULT_VIEWPORT.lng,
    altKm: Math.round(DEFAULT_VIEWPORT.range / 1000),
  });
  const [inspectionPoint, setInspectionPoint] = useState<{ lat: number; lng: number } | null>(null);

  const sharedViewRef = useRef<SharedViewport>({ ...DEFAULT_VIEWPORT });
  const map2DActionsRef = useRef<Map2DActionsRef | null>(null);
  const globe3DActionsRef = useRef<Globe3DActionsRef | null>(null);

  // Sync if sidebar or AI assistant changes config.projection
  useEffect(() => {
    setLocalProjection(config.projection);
    if (config.projection === "2d") {
      setIsOrbiting(false);
    }
  }, [config.projection]);

  const activeProjection = config.projection ?? localProjection;
  const activeLayer = CLIMATE_LAYERS.find((l) => l.id === config.layer);

  const handleSwitchProjection = (next: "2d" | "3d") => {
    if (next === activeProjection) return;
    setLocalProjection(next);
    if (next === "2d") {
      setIsOrbiting(false);
    }
    onChangeProjection?.(next);
  };

  const triggerPointInspection = useCallback(
    (lat: number, lng: number) => {
      setInspectionPoint({ lat, lng });

      const reports: { [key: string]: string | number } = {};
      for (const layer of CLIMATE_LAYERS) {
        const val = evaluateClimateGrid(lng, lat, config.year, config.scenario, layer.id);
        reports[layer.id] = val.toFixed(1);
      }
      onInspectNode({ lat, lng, values: reports });
    },
    [config.year, config.scenario, onInspectNode]
  );

  const handleResetInspection = useCallback(() => {
    setInspectionPoint(null);
    onInspectNode(null);
  }, [onInspectNode]);

  const handleCameraTelemetry = useCallback((lat: number, lng: number, altKm: number) => {
    setCameraTelemetry({ lat, lng, altKm });
  }, []);

  const handleZoomIn = () => {
    if (activeProjection === "3d") {
      globe3DActionsRef.current?.zoomIn();
    } else {
      map2DActionsRef.current?.zoomIn();
    }
  };

  const handleZoomOut = () => {
    if (activeProjection === "3d") {
      globe3DActionsRef.current?.zoomOut();
    } else {
      map2DActionsRef.current?.zoomOut();
    }
  };

  const handleReset = () => {
    if (activeProjection === "3d") {
      globe3DActionsRef.current?.reset();
    } else {
      map2DActionsRef.current?.reset();
    }
  };

  return (
    <div
      className="relative w-full h-full bg-[#02040a] rounded-xl overflow-hidden border border-slate-800 flex flex-col shadow-2xl"
      id="climate-map-viewer"
    >
      {/* Top-left Interactive 2D / 3D Tab Switcher & Basemap Controls */}
      <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-2 max-w-[calc(100%-56px)]">
        {/* Primary 2D / 3D Tabs */}
        <div
          role="tablist"
          aria-label="Globe projection mode"
          className="inline-flex items-center bg-[#090d17]/95 border border-slate-700/80 rounded-lg p-0.5 backdrop-blur-md shadow-xl"
          id="globe-mode-tabs"
        >
          <button
            type="button"
            role="tab"
            id="tab-view-2d"
            aria-selected={activeProjection === "2d"}
            onClick={() => handleSwitchProjection("2d")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              activeProjection === "2d"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white hover:bg-slate-800/70"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>2D Map</span>
          </button>
          <button
            type="button"
            role="tab"
            id="tab-view-3d"
            aria-selected={activeProjection === "3d"}
            onClick={() => handleSwitchProjection("3d")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 transition cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
              activeProjection === "3d"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-400 hover:text-white hover:bg-slate-800/70"
            }`}
          >
            <Globe2 className="h-3.5 w-3.5" />
            <span>3D Globe</span>
          </button>
        </div>

        {/* Basemap & Climate Layer Toggle Strip */}
        <div className="inline-flex items-center gap-1.5 bg-[#090d17]/90 border border-slate-800 rounded-lg px-2 py-1 backdrop-blur-md shadow-lg font-mono text-[10px]">
          {activeProjection === "2d" ? (
            <>
              <button
                type="button"
                onClick={() => setBasemap2D("dark")}
                className={`px-2 py-0.5 rounded whitespace-nowrap shrink-0 transition font-semibold cursor-pointer ${
                  basemap2D === "dark"
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                DARK
              </button>
              <button
                type="button"
                onClick={() => setBasemap2D("satellite")}
                className={`px-2 py-0.5 rounded whitespace-nowrap shrink-0 transition font-semibold cursor-pointer ${
                  basemap2D === "satellite"
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                HYBRID
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => setBasemap3D("HYBRID")}
                className={`px-2 py-0.5 rounded whitespace-nowrap shrink-0 transition font-semibold cursor-pointer ${
                  basemap3D === "HYBRID"
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                HYBRID
              </button>
              <button
                type="button"
                onClick={() => setBasemap3D("SATELLITE")}
                className={`px-2 py-0.5 rounded whitespace-nowrap shrink-0 transition font-semibold cursor-pointer ${
                  basemap3D === "SATELLITE"
                    ? "bg-slate-700 text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                SATELLITE
              </button>
            </>
          )}

          <div className="w-px h-3.5 bg-slate-800 mx-0.5" />

          <button
            type="button"
            onClick={() => setShowOverlay((prev) => !prev)}
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded whitespace-nowrap shrink-0 transition font-semibold cursor-pointer ${
              showOverlay
                ? "bg-cyan-950/80 text-cyan-300 border border-cyan-700/60"
                : "text-slate-400 hover:text-slate-200 border border-transparent"
            }`}
            title="Toggle climate data overlay on map"
          >
            <Layers className="h-3 w-3" />
            <span>GRID {showOverlay ? "ON" : "OFF"}</span>
          </button>
        </div>
      </div>

      {/* Right Floating Camera Controls Stack */}
      <div className="absolute top-3 right-3 z-20 flex flex-col gap-1 bg-[#090d17]/95 border border-slate-700/70 rounded-lg p-1 backdrop-blur-md shadow-2xl">
        <button
          type="button"
          onClick={handleZoomIn}
          className="w-7 h-7 flex items-center justify-center bg-slate-800/90 hover:bg-slate-700 rounded text-slate-200 hover:text-white transition cursor-pointer font-bold text-sm"
          title="Zoom In"
          id="btn-scale-plus"
        >
          +
        </button>
        <button
          type="button"
          onClick={handleZoomOut}
          className="w-7 h-7 flex items-center justify-center bg-slate-800/90 hover:bg-slate-700 rounded text-slate-200 hover:text-white transition cursor-pointer font-bold text-sm"
          title="Zoom Out"
          id="btn-scale-minus"
        >
          -
        </button>

        {activeProjection === "3d" && (
          <>
            <div className="h-px bg-slate-800 my-0.5" />
            <button
              type="button"
              onClick={() => globe3DActionsRef.current?.cycleTilt()}
              className="w-7 h-7 flex flex-col items-center justify-center bg-slate-800/90 hover:bg-slate-700 rounded text-slate-300 hover:text-white transition cursor-pointer font-mono text-[8.5px] tabular-nums"
              title="Cycle 3D camera tilt (0° / 45° / 67°)"
              id="btn-globe-tilt"
            >
              <Compass className="h-3 w-3 mb-0.5 text-cyan-400" />
              <span className="leading-none">{tiltDeg}°</span>
            </button>
            <button
              type="button"
              onClick={() => globe3DActionsRef.current?.toggleOrbit()}
              className={`w-7 h-7 flex items-center justify-center rounded transition cursor-pointer ${
                isOrbiting
                  ? "bg-blue-600 text-white hover:bg-blue-500"
                  : "bg-slate-800/90 hover:bg-slate-700 text-slate-300 hover:text-white"
              }`}
              title={isOrbiting ? "Pause 3D orbit" : "Orbit 3D globe"}
              id="btn-globe-orbit"
            >
              {isOrbiting ? <Pause className="h-3.5 w-3.5" /> : <Orbit className="h-3.5 w-3.5" />}
            </button>
          </>
        )}

        <div className="h-px bg-slate-800 my-0.5" />
        <button
          type="button"
          onClick={handleReset}
          className="w-7 h-7 flex items-center justify-center bg-slate-800/90 hover:bg-slate-700 rounded text-slate-400 hover:text-white transition cursor-pointer"
          title="Reset Camera View"
          id="btn-map-reset"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Active Tab Panel: 2D Map or 3D Photorealistic Globe */}
      <div
        role="tabpanel"
        aria-labelledby={activeProjection === "2d" ? "tab-view-2d" : "tab-view-3d"}
        className="flex-1 w-full h-full relative"
        style={{ minHeight: "280px" }}
      >
        {activeProjection === "2d" ? (
          <FlatMap2DView
            config={config}
            activeLayer={activeLayer}
            customLayers={customLayers}
            basemap2D={basemap2D}
            showOverlay={showOverlay}
            inspectionPoint={inspectionPoint}
            sharedViewRef={sharedViewRef}
            actionsRef={map2DActionsRef}
            onTriggerInspection={triggerPointInspection}
            onCameraTelemetry={handleCameraTelemetry}
            onResetInspection={handleResetInspection}
          />
        ) : (
          <Globe3DView
            config={config}
            activeLayer={activeLayer}
            customLayers={customLayers}
            basemap3D={basemap3D}
            showOverlay={showOverlay}
            inspectionPoint={inspectionPoint}
            sharedViewRef={sharedViewRef}
            actionsRef={globe3DActionsRef}
            isOrbiting={isOrbiting}
            onOrbitStateChange={setIsOrbiting}
            onTiltLabelChange={setTiltDeg}
            onTriggerInspection={triggerPointInspection}
            onCameraTelemetry={handleCameraTelemetry}
            onResetInspection={handleResetInspection}
          />
        )}
      </div>

      {/* Bottom-left Climate Scale Legend */}
      <div className="absolute bottom-3 left-3 z-10 bg-[#090d17]/95 border border-slate-800 p-2.5 rounded-lg max-w-xs backdrop-blur-md shadow-lg font-sans pointer-events-none">
        <span className="block text-[10px] font-bold text-slate-200 font-mono uppercase tracking-wide">
          {activeLayer?.name || "Custom Dataset"}
        </span>
        <span className="block text-[9px] text-slate-400 mb-1.5 font-mono">
          {activeLayer ? `${activeLayer.unit} • IPCC ${selectedScenario.id}` : "User GIS Layer"}
        </span>
        {activeLayer && (
          <div className="flex items-center gap-1.5">
            <span className="text-[8.5px] text-slate-400 font-mono font-semibold tabular-nums">
              {activeLayer.minVal}
            </span>
            <div className="flex-1 flex h-1.5 rounded-full overflow-hidden bg-slate-800 min-w-[110px]">
              {activeLayer.colorScale.map((scalePoint, idx) => (
                <div
                  key={idx}
                  className="flex-1 h-full"
                  style={{ backgroundColor: scalePoint.color }}
                />
              ))}
            </div>
            <span className="text-[8.5px] text-slate-400 font-mono font-semibold tabular-nums">
              {activeLayer.maxVal}
            </span>
          </div>
        )}
      </div>

      {/* Bottom-right Live Coordinate & Mode Telemetry */}
      <div className="absolute bottom-3 right-3 z-10 hidden md:flex items-center gap-2 text-[9.5px] text-slate-300 font-mono tabular-nums pointer-events-none backdrop-blur-md bg-[#090d17]/90 px-2.5 py-1 rounded-md border border-slate-800/90 shadow-lg">
        <span className="text-blue-400 font-semibold uppercase">
          {activeProjection === "3d" ? "3D GLOBE" : "2D MAP"}
        </span>
        <span className="text-slate-700">|</span>
        <span>
          {cameraTelemetry.lat.toFixed(1)}°, {cameraTelemetry.lng.toFixed(1)}°
        </span>
        <span className="text-slate-700">|</span>
        <span className="text-slate-400">
          {cameraTelemetry.altKm.toLocaleString()} km
        </span>
        <span className="text-slate-700">|</span>
        <span className="text-slate-500">
          {activeProjection === "3d" ? "Drag to rotate • Shift+Drag to tilt" : "Click to inspect"}
        </span>
      </div>
    </div>
  );
}

// ============================================================================
// MAIN EXPORT WRAPPER WITH API PROVIDER
// ============================================================================

export default function ClimateMap(props: ClimateMapProps) {
  if (!hasValidKey) {
    return (
      <div className="relative w-full h-full bg-[#030712] rounded-xl border border-slate-800 flex items-center justify-center p-6 text-center overflow-auto shadow-2xl min-h-[400px]">
        <div className="max-w-md w-full bg-[#0b0f19]/95 border border-slate-800 rounded-lg p-6 font-sans shadow-xl text-slate-300 backdrop-blur">
          <Globe2 className="h-10 w-10 text-blue-500 mx-auto mb-4" />
          <h2 className="text-lg font-bold text-white tracking-tight mb-2">
            Google Maps API Key Required
          </h2>
          <p className="text-xs text-slate-400 mb-4 leading-relaxed">
            Configure your <code className="text-cyan-300 font-mono">VITE_GOOGLE_MAPS_API_KEY</code>{" "}
            secret in AI Studio Settings to load the interactive 2D Map and Photorealistic 3D Globe.
          </p>
          <a
            href="https://developers.google.com/maps/documentation/javascript/get-api-key?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition"
          >
            Get Google Maps API Key
          </a>
        </div>
      </div>
    );
  }

  return (
    <APIProvider apiKey={API_KEY} version="beta" language="en" region="US">
      <ClimateMapInner {...props} />
    </APIProvider>
  );
}
