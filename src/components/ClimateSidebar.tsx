import React, { useState } from "react";
import { CLIMATE_LAYERS, SCENARIOS, ClimateLayer, ScenarioDetails } from "../data/worldMap";
import { SimulationConfig, CustomUploadedLayer } from "../types";
import { Layers, Thermometer, ShieldAlert, FileJson, FileType, Upload, Compass, Info, Check, CloudRain, Trash2 } from "lucide-react";

const AGENCY_PRODUCT_CODES: Record<string, Record<string, string>> = {
  temperature: {
    NASA: "MODIS_Terra_LST_Day (MOD11A1)",
    ESA: "Sentinel-3_SLSTR_T2M (S3_LST)",
    JAXA: "GCOM-C_SGLI_LST (AMSR2_LST)",
    Copernicus: "ERA5_Reanalysis_2m_Temp (ERA5_T2M)"
  },
  co2: {
    NASA: "AIRS_CO2_Total_Column (AIRS3STD)",
    ESA: "Sentinel-5P_TROPOMI_Total_CO2 (S5P_CO2)",
    JAXA: "GOSAT_Ibuki_FTS_Carbon_Column (GOSAT_CO2)",
    Copernicus: "CAMS_Global_Carbon_Index (CAMS_CO2)"
  },
  "sea-level": {
    NASA: "Poseidon-4_Sea_Level_Anomaly (GDR_SLA)",
    ESA: "Sentinel-6_Radial_Altimeter (S6_SLA)",
    JAXA: "ALOS-2_Sea_Surface_Topography (ALOS_SLR)",
    Copernicus: "CMEMS_Ocean_Sea_Surface_Height (CMEMS_SSH)"
  },
  precipitation: {
    NASA: "GPM_IMERG_Precipitation_Rate (3IMERGHHR)",
    ESA: "SMOS_Soil_Moisture_Rain (SMOS_PRECIP)",
    JAXA: "GCOM-W_AMSR2_Precipitable_Water (AMSR2_PW)",
    Copernicus: "H-SAF_Precipitation_Grid (H-SAF_P)"
  },
  "ice-sheets": {
    NASA: "GRACE-FO_RL06_Ice_Anomaly (GRACE_FO_ICE)",
    ESA: "CryoSat-2_SIRAL_Ice_Change (CS2_SEC)",
    JAXA: "ALOS-2_PALSAR-2_Polar_Sea_Ice (PALSAR_ICE)",
    Copernicus: "C3S_Ice_Sheet_Thickness (C3S_ICE)"
  },
  fires: {
    NASA: "VIIRS_NPP_Thermal_Anomalies_Daily (VNP14)",
    ESA: "Sentinel-3_SLSTR_FRP (S3_FRP)",
    JAXA: "GCOM-C_SGLI_Wildfire_Index (SGLI_WF)",
    Copernicus: "CAMS_Fire_Assimilation_System (CAMS_GFAS)"
  }
};

interface SidebarProps {
  config: SimulationConfig;
  onChangeConfig: (config: SimulationConfig) => void;
  selectedScenario: ScenarioDetails;
  onChangeScenario: (scenario: "SSP1-2.6" | "SSP2-4.5" | "SSP5-8.5") => void;
  customLayers: CustomUploadedLayer[];
  onUploadCustomLayer: (layer: CustomUploadedLayer) => void;
  onClearCustomLayers: () => void;
}

export default function ClimateSidebar({
  config,
  onChangeConfig,
  selectedScenario,
  onChangeScenario,
  customLayers,
  onUploadCustomLayer,
  onClearCustomLayers,
}: SidebarProps) {
  const [dragActive, setDragActive] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  // File parsing logic
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const processUploadedFile = (file: File) => {
    setUploadError(null);
    const reader = new FileReader();

    if (file.name.endsWith(".json") || file.name.endsWith(".geojson")) {
      reader.onload = (e) => {
        try {
          const json = JSON.parse(e.target?.result as string);
          let points: CustomUploadedLayer["points"] = [];

          // Try and identify GeoJSON features
          if (json.type === "FeatureCollection" && Array.isArray(json.features)) {
            json.features.forEach((feat: any) => {
              if (feat.geometry && feat.geometry.type === "Point") {
                const [lng, lat] = feat.geometry.coordinates;
                const value = feat.properties?.value ?? feat.properties?.altitude ?? 50;
                points.push({ lat, lng, value, altitude: Math.min(150, Math.max(10, value)) });
              }
            });
          }

          if (points.length === 0) {
            throw new Error("No coordinate Point features found in GeoJSON. Ensure coordinates follow standard [lng, lat] structures.");
          }

          onUploadCustomLayer({
            name: file.name,
            type: "geojson",
            description: `Imported GeoJSON featuring ${points.length} coordinates mapping prediction boundaries.`,
            points,
          });
        } catch (err: any) {
          setUploadError(`Failed to parse GeoJSON: ${err.message}`);
        }
      };
      reader.readAsText(file);
    } else if (file.name.endsWith(".csv")) {
      reader.onload = (e) => {
        try {
          const txt = e.target?.result as string;
          const lines = txt.split(/\r?\n/);
          if (lines.length < 2) throw new Error("CSV file lacks sufficient rows.");

          const headers = lines[0].toLowerCase().split(",");
          const latIdx = headers.findIndex((h) => h.includes("lat"));
          const lngIdx = headers.findIndex((h) => h.includes("lng") || h.includes("lon"));
          const valIdx = headers.findIndex((h) => h.includes("val") || h.includes("temp") || h.includes("co2") || h.includes("elev"));

          if (latIdx === -1 || lngIdx === -1) {
            throw new Error("CSV columns must include identifiable 'lat' and 'lng' / 'lon' coordinates headers.");
          }

          let points: CustomUploadedLayer["points"] = [];
          for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;
            const cols = lines[i].split(",");
            const lat = parseFloat(cols[latIdx]);
            const lng = parseFloat(cols[lngIdx]);
            const value = valIdx !== -1 ? parseFloat(cols[valIdx]) : 50;

            if (!isNaN(lat) && !isNaN(lng)) {
              points.push({ lat, lng, value, altitude: Math.min(150, Math.max(10, Math.abs(value))) });
            }
          }

          if (points.length === 0) throw new Error("No parseable coordinate rows found.");

          onUploadCustomLayer({
            name: file.name,
            type: "csv",
            description: `Imported CSV containing ${points.length} climate indicator datasets.`,
            points,
          });
        } catch (err: any) {
          setUploadError(`Failed to parse CSV: ${err.message}`);
        }
      };
      reader.readAsText(file);
    } else {
      setUploadError("Format unsupported. Please provide a standard .csv or .geojson file.");
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processUploadedFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processUploadedFile(e.target.files[0]);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0b0f1a] border-r border-slate-800 p-3 overflow-y-auto space-y-4" id="climate-sidebar-panel">
      {/* App Header */}
      <div>
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center space-x-2">
            <div className="w-5 h-5 bg-blue-600 rounded flex items-center justify-center shadow-sm">
              <span className="text-[11px] font-bold text-white">T</span>
            </div>
            <span className="text-xs font-bold tracking-tight text-white uppercase font-sans">
              Active Layers
            </span>
          </div>
          <span className="text-[9px] font-mono text-blue-400 font-bold bg-blue-950/20 border border-blue-900/30 px-1.5 py-0.5 rounded uppercase">
            {config.source || "NASA"} SOURCE
          </span>
        </div>
      </div>

      <hr className="border-slate-800" />

      {/* Projection Toggles */}
      <div className="space-y-1.5">
        <label className="text-[9px] font-bold text-slate-500 font-mono uppercase tracking-wider block">
          Globe Projection Option
        </label>
        <div className="flex bg-black p-0.5 rounded border border-slate-850" id="projection-switch-group">
          <button
            onClick={() => onChangeConfig({ ...config, projection: "2d" })}
            className={`flex-1 text-[10px] py-1 font-bold rounded transition ${
              config.projection === "2d"
                ? "bg-slate-800 text-white"
                : "text-slate-500 hover:text-slate-350"
            }`}
            id="proj-btn-2d"
          >
            2D FLAT
          </button>
          <button
            onClick={() => onChangeConfig({ ...config, projection: "3d" })}
            className={`flex-1 text-[10px] py-1 font-bold rounded transition ${
              config.projection === "3d"
                ? "bg-slate-800 text-white"
                : "text-slate-500 hover:text-slate-350"
            }`}
            id="proj-btn-3d"
          >
            3D GLOBE
          </button>
        </div>
      </div>

      {/* Climate Layers */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-[9px] font-bold text-slate-500 font-mono uppercase tracking-wider block">
            Map Indicator Layers
          </label>
          <button className="text-[10px] text-blue-400 font-medium hover:underline flex items-center gap-1">
            <span>+ Add</span>
          </button>
        </div>

        {/* Dynamic Agency toggles under Map Indicator labels */}
        <div className="space-y-1 bg-black/40 p-2 rounded border border-slate-850/80 mb-2">
          <span className="text-[8.5px] font-mono text-slate-400 font-bold uppercase tracking-wider block mb-1">
            Sensor Network Source:
          </span>
          <div className="grid grid-cols-4 gap-1" id="source-toggle-tabs">
            {(["NASA", "ESA", "JAXA", "Copernicus"] as const).map((src) => {
              const matches = (config.source || "NASA") === src;
              return (
                <button
                  key={src}
                  onClick={() => onChangeConfig({ ...config, source: src })}
                  className={`py-1 text-[9px] font-bold font-sans rounded transition tracking-wide cursor-pointer text-center ${
                    matches
                      ? "bg-blue-600 text-white font-extrabold shadow-sm border border-blue-500/50"
                      : "text-slate-500 hover:text-slate-305 hover:text-slate-300 hover:bg-slate-900/30 bg-slate-950/40 border border-transparent"
                  }`}
                  title={`Toggle indicators data source to ${src}`}
                >
                  {src}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5" id="climate-layer-selector">
          {CLIMATE_LAYERS.map((layer) => {
            const isActive = config.layer === layer.id;
            return (
              <button
                key={layer.id}
                onClick={() => onChangeConfig({ ...config, layer: layer.id })}
                className={`w-full text-left p-2.5 rounded border transition flex flex-col ${
                  isActive
                    ? "bg-slate-900/80 border-slate-700 text-slate-100"
                    : "bg-slate-900/20 border-slate-850 hover:border-slate-800 text-slate-400 hover:text-slate-300"
                }`}
              >
                <div className="flex items-center justify-between w-full mb-1">
                  <span className="text-[11px] font-semibold font-sans tracking-wide text-slate-200">
                    {layer.name}
                  </span>
                  <input
                    type="checkbox"
                    checked={isActive}
                    readOnly
                    className="accent-blue-500 cursor-pointer h-3 w-3"
                  />
                </div>
                
                {/* Custom Color scale preview matching design specs */}
                {isActive ? (
                  <div className="w-full mt-1.5">
                    <div className="h-1 w-full bg-gradient-to-r from-blue-600 via-yellow-400 to-rose-600 rounded-full mb-1"></div>
                    <div className="flex justify-between text-[8px] text-slate-500 font-mono leading-none">
                      <span>{layer.minVal} {layer.unit}</span>
                      <span>{layer.maxVal} {layer.unit}</span>
                    </div>
                    {/* Active Source indicator */}
                    <div className="text-[8px] text-blue-400 border-t border-slate-850 pt-1 mt-1.5 flex justify-between items-center font-mono leading-none">
                      <span>Sensor: <b className="text-blue-300 font-bold">{config.source || "NASA"}</b></span>
                      <span className="truncate max-w-[150px] text-slate-400 text-[7.5px]" title={AGENCY_PRODUCT_CODES[layer.id]?.[config.source || "NASA"]}>
                        {AGENCY_PRODUCT_CODES[layer.id]?.[config.source || "NASA"]}
                      </span>
                    </div>
                  </div>
                ) : (
                  <span className="text-[9px] text-slate-400 font-mono truncate w-full block mt-0.5" title={AGENCY_PRODUCT_CODES[layer.id]?.[config.source || "NASA"]}>
                    {(config.source || "NASA")}: {AGENCY_PRODUCT_CODES[layer.id]?.[config.source || "NASA"] || layer.nasaProductCode}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* IPCC Model Pathways */}
      <div className="space-y-2">
        <label className="text-[9px] font-bold text-slate-500 font-mono uppercase tracking-wider block">
          IPCC Policy Scenario MODEL
        </label>
        <div className="space-y-1.5" id="scenario-selector-group">
          {(Object.keys(SCENARIOS) as Array<keyof typeof SCENARIOS>).map((key) => {
            const sc = SCENARIOS[key];
            const isSelected = selectedScenario.id === sc.id;
            return (
              <button
                key={sc.id}
                onClick={() => onChangeScenario(sc.id)}
                className={`w-full text-left p-2 rounded border transition flex flex-col ${
                  isSelected
                    ? "bg-[#0f172a] border-blue-800 text-slate-100"
                    : "bg-slate-900/20 border-slate-850 hover:border-slate-800 text-slate-400 hover:text-slate-300"
                }`}
              >
                <div className="flex items-center justify-between w-full mb-0.5">
                  <span className={`text-[10.5px] font-semibold font-sans ${isSelected ? "text-blue-400" : "text-slate-300"}`}>
                    {sc.id} Pathways
                  </span>
                  {isSelected && (
                    <span className="text-[8px] bg-blue-500/20 text-blue-400 px-1 py-0.2 rounded font-mono font-bold">
                      ACTIVE
                    </span>
                  )}
                </div>
                <span className="text-[9.5px] text-slate-500 font-sans leading-tight mb-1.5">
                  {sc.shortDescription}
                </span>
                <div className="grid grid-cols-3 gap-1 border-t border-slate-800/40 pt-1.5 text-[8.5px] font-mono text-slate-400">
                  <div>W: <span className="text-slate-200">{sc.warming2100}</span></div>
                  <div>CO2: <span className="text-slate-200">{sc.co22100}</span></div>
                  <div>Sea: <span className="text-slate-200">+{sc.seaLevel2100}m</span></div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Dataset Upload Area */}
      <div className="space-y-1.5 border-t border-slate-800/80 pt-3.5">
        <div className="flex items-center justify-between mb-1">
          <label className="text-[9px] font-bold text-slate-500 font-mono uppercase tracking-wider block">
            Upload Prediction GIS Data
          </label>
        </div>

        {customLayers.length === 0 ? (
          <div
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={`border-2 border-dashed rounded-lg p-3.5 flex flex-col items-center justify-center text-center transition cursor-pointer ${
              dragActive
                ? "border-blue-500 bg-blue-950/15 text-blue-400"
                : "border-slate-800 hover:border-slate-700 bg-slate-900/30"
            }`}
          >
            <div className="text-slate-500 mb-1.5">
              <svg width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" className="mx-auto text-slate-400">
                <path d="M12 4v12m0-12l-4 4m4-4l4 4m-8 8h8" />
              </svg>
            </div>
            <span className="text-[10px] text-slate-350 font-medium font-sans">
              Drop custom GeoJSON/NetCDF
            </span>
            <label className="text-[9px] text-blue-400 font-semibold cursor-pointer mt-1 hover:underline">
              browse files
              <input
                type="file"
                className="hidden"
                accept=".csv,.json,.geojson"
                onChange={handleFileInput}
              />
            </label>
          </div>
        ) : (
          <div className="bg-slate-900 border border-slate-800 p-2 rounded-md flex items-center justify-between">
            <div className="flex items-center gap-1.5 overflow-hidden">
              <FileJson className="h-3.5 w-3.5 text-blue-400 flex-shrink-0" />
              <div className="overflow-hidden">
                <span className="text-[10.5px] text-slate-250 block truncate font-mono">
                  {customLayers[0].name}
                </span>
                <span className="text-[8.5px] text-slate-555 text-slate-500 font-mono block">
                  {customLayers[0].points.length} nodes extruded
                </span>
              </div>
            </div>
            <button
              onClick={onClearCustomLayers}
              className="p-1 text-slate-500 hover:text-red-400 rounded transition"
              title="Delete custom layer"
              id="clear-custom-layers"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {uploadError && (
          <div className="text-[9.5px] text-red-400 font-mono bg-red-950/10 border border-red-950/30 p-1.5 rounded">
            {uploadError}
          </div>
        )}

        <div className="bg-[#05070a] p-2 rounded border border-slate-850">
          <span className="text-[8.5px] text-slate-500 leading-tight block">
            CSV column headers must contain <code>lat</code> and <code>lng</code> / <code>lon</code>. Standard features are extruded instantly in 2D or 3D.
          </span>
        </div>
      </div>
    </div>
  );
}
