import React, { useState } from "react";
import { Database, Download, Search, Table, SlidersHorizontal, Globe, Play, Import, Check, FileCode } from "lucide-react";
import { WORLD_MAP_DATA, MOCK_UPLOADED_DATASETS, UploadedDataset, Coordinate } from "../data/worldMap";
import { CustomUploadedLayer } from "../types";

interface ClimateDataRepositoryProps {
  customLayers: CustomUploadedLayer[];
  onUploadCustomLayer: (layer: CustomUploadedLayer) => void;
  onClearCustomLayers: () => void;
  onNavigateToExplorer: () => void;
}

export default function ClimateDataRepository({
  customLayers,
  onUploadCustomLayer,
  onClearCustomLayers,
  onNavigateToExplorer
}: ClimateDataRepositoryProps) {
  
  // Search state for coastal vulnerabilities table
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [minPopulation, setMinPopulation] = useState<number>(0);
  
  // Active repository dataset template selected for orbit mapping
  const [selectedDatasetIndex, setSelectedDatasetIndex] = useState<number>(0);
  const [successOverlayName, setSuccessOverlayName] = useState<string | null>(null);

  const activeDataset = MOCK_UPLOADED_DATASETS[selectedDatasetIndex] || MOCK_UPLOADED_DATASETS[0];

  // Overlay file data onto active Cesium globes
  const handleActivateDataset = (dataset: UploadedDataset) => {
    const formatted: CustomUploadedLayer = {
      name: dataset.name,
      type: dataset.type,
      description: dataset.description,
      points: dataset.points.map((pt) => ({
        lat: pt.lat,
        lng: pt.lng,
        value: pt.value,
        altitude: pt.altitude
      }))
    };

    onUploadCustomLayer(formatted);
    setSuccessOverlayName(dataset.name);
    setTimeout(() => {
      setSuccessOverlayName(null);
    }, 2500);
  };

  // Filter coastal city table data
  const filteredCities = WORLD_MAP_DATA.vulnerableCities.filter((city) => {
    const matchesSearch = city.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          city.riskFactor.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesPop = city.populationMillions >= minPopulation;
    return matchesSearch && matchesPop;
  });

  // Download raw JSON payload helper
  const handleDownloadDataset = (dataset: UploadedDataset) => {
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(dataset, null, 2)
    )}`;
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", jsonString);
    downloadAnchor.setAttribute("download", dataset.name);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleDownloadCities = () => {
    const jsonString = `data:text/json;charset=utf-8,${encodeURIComponent(
      JSON.stringify(WORLD_MAP_DATA.vulnerableCities, null, 2)
    )}`;
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", jsonString);
    downloadAnchor.setAttribute("download", "vulnerable_cities_elevations.json");
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const isCurrentActiveLayer = (datasetName: string) => {
    return customLayers.some(layer => layer.name === datasetName);
  };

  return (
    <div className="flex-1 w-full bg-[#04060a] text-slate-200 p-6 flex flex-col md:flex-row overflow-y-auto gap-6" id="climate-data-repository-view">
      
      {/* Preselected Satellite Sets Selector */}
      <div className="flex-1 min-w-0 flex flex-col bg-[#0b0f1a] border border-slate-800 rounded-xl p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
          <div>
            <span className="text-xs font-mono font-bold text-blue-400 uppercase tracking-wider block">REMOTE SENSING DATABANK</span>
            <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-1.5">
              <Database className="h-5 w-5 text-blue-500" /> Presets & Custom File Mapper
            </h2>
          </div>
          <span className="text-[10px] font-mono font-bold bg-slate-900 border border-slate-800 px-2 py-0.5 rounded text-slate-400">
            {MOCK_UPLOADED_DATASETS.length} COMPRESSED INDEXED FILES
          </span>
        </div>

        <p className="text-slate-400 text-xs mb-4 leading-relaxed">
          Simulate a physical GIS server connection. Select satellite files (formatted in Multi-point GeoJSON or coordinates CSV), and load them to project dynamic visual 3D cylinders directly over regional terrain coordinate spots.
        </p>

        {/* Dataset selector grids */}
        <div className="grid grid-cols-1 gap-3.5 mb-5 font-sans">
          {MOCK_UPLOADED_DATASETS.map((dataset, idx) => {
            const isActive = selectedDatasetIndex === idx;
            const mappedOnGlobe = isCurrentActiveLayer(dataset.name);
            return (
              <div
                key={idx}
                onClick={() => setSelectedDatasetIndex(idx)}
                className={`p-4 rounded-lg border transition cursor-pointer flex flex-col justify-between ${
                  isActive
                    ? "bg-[#0c162d]/50 border-blue-500"
                    : "bg-slate-900/45 border-slate-800 hover:border-slate-750"
                }`}
              >
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="font-bold text-white text-xs flex items-center gap-1.5 font-mono">
                      <FileCode className={`h-4 w-4 ${isActive ? "text-blue-400" : "text-slate-500"}`} />
                      {dataset.name}
                    </span>
                    <span className={`px-1.5 py-0.5 font-mono text-[8.5px] uppercase font-bold rounded-sm ${
                      dataset.type === "csv" ? "bg-amber-900/20 text-amber-400" : "bg-sky-900/20 text-sky-450 text-sky-400"
                    }`}>
                      {dataset.type.toUpperCase()}
                    </span>
                  </div>
                  <p className="text-slate-450 text-slate-400 text-[11px] leading-relaxed mb-3">
                    {dataset.description}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-850 text-[10px] font-mono">
                  <span className="text-slate-500">
                    POINTS BLOCK: <strong className="text-slate-350 text-slate-300">{dataset.points.length} nodes coordinates</strong>
                  </span>
                  
                  <div className="flex gap-2">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDownloadDataset(dataset);
                      }}
                      className="flex items-center gap-1 pl-1.5 pr-2 py-1 bg-slate-800/80 hover:bg-slate-700/90 text-slate-300 rounded font-bold hover:text-white transition"
                      title="Dump raw structured JSON mockup"
                    >
                      <Download className="h-3 w-3" /> EXPORT
                    </button>
                    
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleActivateDataset(dataset);
                      }}
                      className={`flex items-center gap-1.5 pl-2.5 pr-3 py-1 font-bold rounded transition ${
                        mappedOnGlobe
                          ? "bg-green-700 text-white"
                          : "bg-blue-600 text-white hover:bg-blue-500 shadow-md shadow-blue-900/20"
                      }`}
                    >
                      {mappedOnGlobe ? (
                        <>
                          <Check className="h-3 w-3" /> DYNAMIC ACTIVE
                        </>
                      ) : (
                        <>
                          <Globe className="h-3 w-3" /> OVERLAY ON MAP
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Dynamic points visual debugger */}
        <div className="flex-1 border border-slate-800 bg-[#060a12]/80 rounded-lg p-3.5 flex flex-col font-mono text-[10.5px]">
          <div className="flex justify-between items-center mb-2 font-sans">
            <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-widest block">
              Node Coordinates Matrix Preview
            </span>
            {successOverlayName && (
              <span className="text-[9px] text-green-400 font-mono animate-pulse block font-bold">
                ✓ Pushed vectors to Map Canvas!
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto max-h-[160px] border border-slate-850/60 rounded bg-slate-950/40 p-2.5 space-y-1 text-slate-400 scrollbar-thin">
            <div className="grid grid-cols-4 gap-1 font-bold border-b border-slate-850 pb-1 text-slate-500 select-none">
              <span>LATITUDE</span>
              <span>LONGITUDE</span>
              <span>VALUE METRIC</span>
              <span className="text-right">ALT CYLINDER</span>
            </div>
            {activeDataset.points.map((pt, i) => (
              <div key={i} className="grid grid-cols-4 gap-1 hover:bg-slate-900/30 py-0.5 rounded transition">
                <span className="text-slate-300">{pt.lat.toFixed(3)}°N</span>
                <span className="text-slate-300">{pt.lng.toFixed(3)}°E</span>
                <span className={pt.value < 0 ? "text-orange-400" : "text-emerald-400"}>
                  {pt.value > 0 ? "+" : ""}{pt.value.toFixed(1)}
                </span>
                <span className="text-right text-indigo-400">{(pt.altitude * 11).toFixed(0)} km</span>
              </div>
            ))}
          </div>

          <div className="flex justify-between items-center mt-3 pt-3 border-t border-slate-850 text-[9px] text-slate-500 font-mono">
            <span>Projection Model: Extruded Cylinder Pins</span>
            {customLayers.length > 0 ? (
              <button
                onClick={onClearCustomLayers}
                className="text-red-400 hover:text-red-300 transition font-bold uppercase"
              >
                Clear Map Custom Layer
              </button>
            ) : (
              <span>No custom layers currently loaded</span>
            )}
          </div>
        </div>
      </div>

      {/* Vulnerable Cities Dataset Subgrid table */}
      <div className="w-full xl:w-112 shrink-0 flex flex-col bg-[#0b0f1a] border border-slate-800 rounded-xl p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-2.5">
          <div>
            <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider block mb-0.5">VULNERABLE AREA SURVEY</span>
            <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-1.5">
              <Table className="h-4.5 w-4.5 text-emerald-500" /> Coastal Elevations Risk-Grid
            </h2>
          </div>
          <button
            onClick={handleDownloadCities}
            className="flex items-center gap-1 px-2 py-1 text-[9.5px] bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold font-mono uppercase rounded transition"
            title="Download full JSON registry of vulnerable coastal cities"
          >
            <Download className="h-2.5 w-2.5" /> EXPORT ALL
          </button>
        </div>

        {/* Table Search & parameter sliders */}
        <div className="space-y-3 mb-4 p-3 bg-slate-900/30 rounded border border-slate-800/40">
          <div className="relative">
            <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              placeholder="Search cities or hazard description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-[#05070a] border border-slate-800 rounded pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-slate-700"
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1 text-[10.5px]">
              <span className="text-slate-400">Min Population threshold:</span>
              <span className="font-mono font-semibold text-emerald-400">{minPopulation} Million</span>
            </div>
            <input
              type="range"
              min="0"
              max="25"
              step="1"
              value={minPopulation}
              onChange={(e) => setMinPopulation(parseInt(e.target.value))}
              className="w-full accent-emerald-500 cursor-ew-resize bg-slate-800 h-1 rounded appearance-none"
            />
          </div>
        </div>

        {/* Interactive Data List Grid */}
        <div className="flex-1 overflow-y-auto max-h-[290px] pr-1 space-y-2 scrollbar-thin">
          {filteredCities.length > 0 ? (
            filteredCities.map((city, idx) => (
              <div
                key={idx}
                className="p-3 bg-slate-900/50 hover:bg-slate-850/40 rounded border border-slate-850 transition flex flex-col gap-1.5"
              >
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="font-bold text-white text-xs">{city.name}</h4>
                    <span className="block text-[9.5px] font-mono text-slate-500">
                      Co-ords: {city.lng}°E, {city.lat}°N
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="block font-semibold text-emerald-400 text-xs font-mono">
                      {city.populationMillions}M People
                    </span>
                    <span className="block text-[9px] font-mono text-slate-500">
                      Mean Elevation: <b className="text-slate-400">{city.elevation}m</b>
                    </span>
                  </div>
                </div>

                <p className="text-slate-400 text-[10.5px] leading-relaxed italic border-t border-slate-850/40 pt-1.5 mt-0.5">
                  🛡️ {city.riskFactor}
                </p>

                <div className="flex justify-end pt-1 bg-slate-900/20">
                  <button
                    onClick={() => {
                      // Navigate user to the main map and zoom directly over this spot!
                      onNavigateToExplorer();
                    }}
                    className="flex items-center gap-1 text-[9px] text-blue-400 hover:text-blue-300 font-mono font-bold uppercase"
                  >
                    Locate on Globe <Play className="h-2 w-2" />
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="text-center py-10 border border-dashed border-slate-800 rounded text-slate-500 text-xs">
              No matching coastal points meet selected criteria.
            </div>
          )}
        </div>

        <div className="text-[10px] text-slate-500 font-mono mt-4 text-center">
          Survey values derived based on climate research profiles.
        </div>
      </div>

    </div>
  );
}
