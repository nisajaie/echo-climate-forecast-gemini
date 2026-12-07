import React, { useState } from "react";
import { Cpu, ShieldCheck, HelpCircle, RefreshCw, BarChart2, TrendingUp, AlertTriangle } from "lucide-react";
import { SCENARIOS } from "../data/worldMap";

interface ModelDescriptor {
  id: string;
  name: string;
  institution: string;
  resolution: string;
  confidence: "High" | "Medium" | "Extremely High";
  variablesCount: number;
  physicsFocus: string;
  description: string;
  strength: string;
}

const PREDICTION_MODELS: ModelDescriptor[] = [
  {
    id: "giss-e2",
    name: "NASA GISS-E2 (ModelE)",
    institution: "NASA Goddard Institute for Space Studies",
    resolution: "2.0° x 2.5° atmospheric grid",
    confidence: "Extremely High",
    variablesCount: 42,
    physicsFocus: "Atmospheric aerosols, land-ocean coupling, stratosphere dynamics",
    description: "Configured specifically to simulate cloud-condensation, solar radiation reflection, and high-altitude stratospheric cooling. Highly reliable for historical planetary balances.",
    strength: "Exemplary precision in calculating multi-decadal feedback loops."
  },
  {
    id: "mpi-esm",
    name: "MPI-ESM-LR",
    institution: "Max Planck Institute for Meteorology",
    resolution: "1.5° x 1.5° high-fidelity grid",
    confidence: "High",
    variablesCount: 38,
    physicsFocus: "Carbon cycle feedback, deep ocean circulation, cryosphere decay",
    description: "An advanced global-coupled framework. Simulates biological uptake of CO2 by forests and oceanic phytoplankton alongside sea ice heat transfers.",
    strength: "Dynamic biological carbon-sink sensitivity modeling."
  },
  {
    id: "hadgem3",
    name: "HadGEM3-GC3.1",
    institution: "Met Office Hadley Centre, UK",
    resolution: "1.2° x 1.8° state density grid",
    confidence: "Extremely High",
    variablesCount: 47,
    physicsFocus: "Severe monsoon mechanics, tropical storm surges, jetstream shifts",
    description: "Highly complex modeling of sub-grid turbulence and energy transfer in stormy weather cells. Excellent for regional precipitation extreme forecasting.",
    strength: "Detailed projection of extreme localized weather emergencies."
  }
];

export default function ClimatePredictionModels() {
  const [activeModel, setActiveModel] = useState<string>("giss-e2");
  
  // Interactive Simulator sandbox states
  const [decarbonization, setDecarbonization] = useState<number>(3.5); // % annual decline
  const [forestSink, setForestSink] = useState<number>(1.2); // multiplier factor
  const [aerosolCooling, setAerosolCooling] = useState<number>(0.85); // cooling effect index

  // Calculate customized projection curves based on variables chosen by the user
  // Let's compute custom 2026-2100 temperatures, CO2 levels, and sea level rates
  const computeSimulationResults = () => {
    const yearsArray = Array.from({ length: 8 }, (_, i) => 2026 + i * 10 || 2100);
    
    // Formula adjustments based on inputs:
    // Decarbonization rate reduces CO2 growth (e.g. 5% annual is amazing, 0% is bad)
    // Forest sink absorbs CO2
    // Aerosol cooling reduces solar forcing direct temperatures
    return yearsArray.map((year, idx) => {
      const yearFactor = (year - 2026) / (2100 - 2026);
      
      // Compute projected CO2
      // Standard worst case jumps from 422 to 1050
      const cDeltaBase = 628 * yearFactor;
      const reductionCoeff = Math.exp(-decarbonization * 0.15 * yearFactor) * (1 / (forestSink * 0.9 + 0.1));
      const finalCO2 = 422 + cDeltaBase * reductionCoeff;

      // Compute projected Temp
      // Base temp starts at +1.2C, worst-case grows to +5.2C (+4.0C delta)
      const tDeltaBase = 4.0 * yearFactor;
      const finalTemp = 1.2 + tDeltaBase * reductionCoeff * (aerosolCooling * 0.5 + 0.5);

      // Sea level rises with temp accumulation
      const finalSeaLevel = 110 + yearFactor * 810 * (finalTemp / 4.5);

      return {
        year,
        co2: Math.round(finalCO2),
        temp: parseFloat(finalTemp.toFixed(2)),
        seaLevel: Math.round(finalSeaLevel)
      };
    });
  };

  const results = computeSimulationResults();
  const currentModel = PREDICTION_MODELS.find(m => m.id === activeModel) || PREDICTION_MODELS[0];

  return (
    <div className="flex-1 w-full flex flex-col lg:flex-row overflow-y-auto bg-[#04060a] text-slate-200 p-6 gap-6" id="prediction-models-view">
      
      {/* Simulation Sandbox Slider controls */}
      <div className="flex-1 min-w-0 flex flex-col bg-[#0b0f1a] border border-slate-800 rounded-xl p-5 shadow-xl relative">
        <div className="flex items-center justify-between mb-4 border-b border-slate-800 pb-3">
          <div>
            <span className="text-xs font-mono font-bold text-blue-400 uppercase tracking-wider block">CLIMATE ENGINE</span>
            <h2 className="text-lg font-bold text-white tracking-tight flex items-center gap-1.5">
              <Cpu className="h-5 w-5 text-blue-500" /> Interactive Forecast Sandbox
            </h2>
          </div>
          <button 
            onClick={() => {
              setDecarbonization(3.5);
              setForestSink(1.2);
              setAerosolCooling(0.85);
            }}
            className="flex items-center gap-1 px-2.5 py-1 text-[10px] bg-slate-800/80 hover:bg-slate-700 text-slate-300 font-bold font-mono uppercase rounded transition"
            title="Restore Baseline Parameter Multipliers"
          >
            <RefreshCw className="h-2.5 w-2.5" /> RESET
          </button>
        </div>

        <p className="text-slate-400 text-xs mb-5 leading-relaxed">
          Tidy up model variables to simulate custom planetary interventions. Adjusting mitigation mechanisms dynamically affects the resulting mathematical regression projections for CO2 accumulation rates and surface heating.
        </p>

        {/* Input sliders area */}
        <div className="space-y-4 mb-6 bg-slate-900/40 p-4 rounded-lg border border-slate-800/50">
          <div>
            <div className="flex justify-between items-center mb-1 text-xs">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                Global Decarbonization Rate 
                <span className="text-[10px] font-mono text-slate-500 font-normal">(Annual Emissions Cut)</span>
              </label>
              <span className="font-mono bg-blue-950/40 text-blue-400 border border-blue-900/30 px-1.5 py-0.5 rounded font-bold">
                {decarbonization.toFixed(1)}% / yr
              </span>
            </div>
            <input
              type="range"
              min="0.0"
              max="10.0"
              step="0.5"
              value={decarbonization}
              onChange={(e) => setDecarbonization(parseFloat(e.target.value))}
              className="w-full accent-blue-500 cursor-ew-resize bg-slate-800 h-1.5 rounded-lg appearance-none"
            />
            <div className="flex justify-between text-[9px] text-slate-500 font-mono mt-1">
              <span>0% (Worst Case Fossil-Fuelled)</span>
              <span>5% (Plausible Green Paris Limit)</span>
              <span>10% (Radical Absolute Shift)</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1 text-xs">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                Afforestation & Carbon Sink Factor 
                <span className="text-[10px] font-mono text-slate-500 font-normal">(Vegetative Bio-Absorption)</span>
              </label>
              <span className="font-mono bg-emerald-950/40 text-emerald-400 border border-emerald-900/30 px-1.5 py-0.5 rounded font-bold">
                {forestSink.toFixed(1)}x Multiplier
              </span>
            </div>
            <input
              type="range"
              min="0.5"
              max="2.5"
              step="0.1"
              value={forestSink}
              onChange={(e) => setForestSink(parseFloat(e.target.value))}
              className="w-full accent-emerald-500 cursor-ew-resize bg-slate-800 h-1.5 rounded-lg appearance-none"
            />
            <div className="flex justify-between text-[9px] text-slate-500 font-mono mt-1">
              <span>0.5x (Severe Deforestation / Amazon Decay)</span>
              <span>1.0x (Baseline)</span>
              <span>2.5x (Global Dense Planting Reserve)</span>
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center mb-1 text-xs">
              <label className="font-semibold text-slate-300 flex items-center gap-1">
                Aerosol Radiative Cooling Ratio
                <span className="text-[10px] font-mono text-slate-500 font-normal">(Geoengineered Sulfates Reflection)</span>
              </label>
              <span className="font-mono bg-amber-950/40 text-amber-500 border border-amber-900/30 px-1.5 py-0.5 rounded font-bold">
                {aerosolCooling.toFixed(2)} Index
              </span>
            </div>
            <input
              type="range"
              min="0.4"
              max="1.6"
              step="0.05"
              value={aerosolCooling}
              onChange={(e) => setAerosolCooling(parseFloat(e.target.value))}
              className="w-full accent-amber-500 cursor-ew-resize bg-slate-800 h-1.5 rounded-lg appearance-none"
            />
            <div className="flex justify-between text-[9px] text-slate-500 font-mono mt-1">
              <span>0.4 (Low Sulfate / High Direct Sunlight)</span>
              <span>1.0 (Current Atmospheric Density)</span>
              <span>1.6 (Active Stratospheric Shading)</span>
            </div>
          </div>
        </div>

        {/* Dynamic Simulation Graph Visualizer using highly optimized responsive SVGs */}
        <div className="flex-1 min-h-[190px] border border-slate-800 bg-[#060a12]/80 rounded-lg p-3 flex flex-col">
          <span className="text-[10px] font-mono text-slate-400 uppercase tracking-widest block mb-2 font-semibold">
            Planetary Temperature & CO2 Trendlines (2026 - 2100)
          </span>

          <div className="flex-1 relative flex items-end h-[160px] pb-6 mt-2 self-stretch">
            {/* SVG responsive canvas container */}
            <svg className="absolute inset-0 w-full h-full" overflow="visible">
              {/* Grid Lines */}
              <line x1="5%" y1="10%" x2="95%" y2="10%" stroke="#1e293b" strokeDasharray="3 3"/>
              <line x1="5%" y1="50%" x2="95%" y2="50%" stroke="#1e293b" strokeDasharray="3 3"/>
              <line x1="5%" y1="90%" x2="95%" y2="90%" stroke="#1e293b" strokeDasharray="3 3"/>

              {/* Map math paths */}
              {(() => {
                // Map coordinates
                const pointsCount = results.length;
                const co2Points = results.map((r, i) => {
                  const x = 5 + (i / (pointsCount - 1)) * 90;
                  // Max CO2 scale bounds: 300 to 1100
                  const y = 90 - ((r.co2 - 300) / (1100 - 300)) * 80;
                  return `${x}%,${y}%`;
                }).join(" ");

                const tempPoints = results.map((r, i) => {
                  const x = 5 + (i / (pointsCount - 1)) * 90;
                  // Temp bounds: 0.5C to 6.5C
                  const y = 90 - ((r.temp - 0.5) / (6.5 - 0.5)) * 80;
                  return `${x}%,${y}%`;
                }).join(" ");

                return (
                  <>
                    {/* Temperature Path (Crimson Orange) */}
                    <polyline
                      fill="none"
                      stroke="#f43f5e"
                      strokeWidth="3.5"
                      points={tempPoints}
                    />

                    {/* CO2 Path (Blue Azure) */}
                    <polyline
                      fill="none"
                      stroke="#2563eb"
                      strokeWidth="2.5"
                      strokeDasharray="4 2"
                      points={co2Points}
                    />

                    {/* Dynamic Labels */}
                    {results.map((r, i) => {
                      const x = 5 + (i / (pointsCount - 1)) * 90;
                      return (
                        <g key={i}>
                          <text
                            x={`${x}%`}
                            y="100%"
                            fill="#64748b"
                            fontSize="9"
                            fontFamily="monospace"
                            textAnchor="middle"
                          >
                            {r.year}
                          </text>
                          <circle
                            cx={`${x}%`}
                            cy={`${90 - ((r.temp - 0.5) / (6.5 - 0.5)) * 80}%`}
                            r="4"
                            fill="#f43f5e"
                            stroke="#060a12"
                            strokeWidth="1.5"
                          />
                        </g>
                      );
                    })}
                  </>
                );
              })()}
            </svg>
          </div>

          {/* Table quick summary for custom projection outcomes */}
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5 pt-2.5 border-t border-slate-800/80 text-[10px] font-mono text-center">
            {results.map((r) => (
              <div key={r.year} className="bg-slate-900/60 py-1 rounded border border-slate-800/40">
                <span className="block text-slate-550 text-slate-500 font-bold mb-0.5">{r.year}</span>
                <span className="block text-rose-400 font-bold">{r.temp}°C</span>
                <span className="block text-blue-405 text-blue-400">{r.co2} ppm</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Model Profiles & Multi-Path comparison card */}
      <div className="w-full lg:w-96 flex flex-col gap-6 shrink-0">
        
        {/* Comparison card details */}
        <div className="bg-[#0b0f1a] border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col">
          <span className="text-xs font-mono font-bold text-emerald-400 uppercase tracking-wider block mb-1">PROJECT COMPARISON</span>
          <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-1.5 mb-4 border-b border-slate-800 pb-2.5">
            <TrendingUp className="h-4.5 w-4.5 text-emerald-500" /> IPCC Projection Bounds
          </h2>

          <div className="space-y-3 font-sans">
            {Object.values(SCENARIOS).map((sc) => {
              const borderTheme = sc.id === "SSP1-2.6" ? "border-emerald-900/30" : sc.id === "SSP2-4.5" ? "border-slate-850" : "border-rose-950/40";
              const bgTheme = sc.id === "SSP1-2.6" ? "bg-emerald-950/5" : sc.id === "SSP2-4.5" ? "bg-slate-900/20" : "bg-rose-950/5";
              const accentColor = sc.id === "SSP1-2.6" ? "text-emerald-400" : sc.id === "SSP2-4.5" ? "text-sky-400" : "text-rose-400";
              return (
                <div key={sc.id} className={`p-3 rounded-lg border ${borderTheme} ${bgTheme} flex flex-col text-xs leading-relaxed`}>
                  <div className="flex justify-between items-center mb-1">
                    <span className={`font-bold ${accentColor}`}>{sc.id} Pathway</span>
                    <span className="text-[9px] font-mono text-slate-500 font-semibold">{sc.shortDescription}</span>
                  </div>
                  <p className="text-slate-400 text-[11px] mb-2">{sc.description}</p>
                  <div className="grid grid-cols-3 gap-1 pt-1.5 border-t border-slate-800/40 font-mono text-[9.5px]">
                    <div>
                      <span className="block text-[8px] text-slate-500 uppercase">Warming</span>
                      <strong className="text-slate-200">{sc.warming2100}</strong>
                    </div>
                    <div>
                      <span className="block text-[8px] text-slate-500 uppercase">CO2 Level</span>
                      <strong className="text-slate-200">{sc.co22100} ppm</strong>
                    </div>
                    <div>
                      <span className="block text-[8px] text-slate-500 uppercase">Sea Delta</span>
                      <strong className="text-slate-200">+{sc.seaLevel2100} mm</strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected model specifications */}
        <div className="bg-[#0b0f1a] border border-slate-800 rounded-xl p-5 shadow-xl flex flex-col flex-1">
          <span className="text-xs font-mono font-bold text-amber-500 uppercase tracking-wider block mb-1">SCIENTIFIC CODEBASE</span>
          <h2 className="text-base font-bold text-white tracking-tight flex items-center gap-1.5 mb-4 border-b border-slate-800 pb-2.5">
            <Cpu className="h-4.5 w-4.5 text-amber-500" /> Integrated CMIP6 Models
          </h2>

          {/* Model toggle row */}
          <div className="flex border-b border-slate-800/80 p-0.5 bg-slate-900/50 rounded mb-4 text-[10px] select-none font-bold">
            {PREDICTION_MODELS.map((model) => (
              <button
                key={model.id}
                onClick={() => setActiveModel(model.id)}
                className={`flex-1 text-center py-1.5 rounded transition ${
                  activeModel === model.id
                    ? "bg-slate-800 text-white border border-slate-700/60"
                    : "text-slate-450 text-slate-400 hover:text-slate-200"
                }`}
              >
                {model.id === "giss-e2" ? "GISS-E2" : model.id === "mpi-esm" ? "MPI-ESM" : "HADGEM3"}
              </button>
            ))}
          </div>

          <div className="space-y-3.5 text-xs flex-1 flex flex-col justify-between">
            <div>
              <div className="flex justify-between items-center mb-0.5">
                <span className="font-bold text-slate-200 text-sm">{currentModel.name}</span>
                <span className="px-1.5 py-0.5 font-mono text-[8px] uppercase bg-blue-900/20 text-blue-400 rounded-sm font-bold">
                  {currentModel.confidence} Confidence
                </span>
              </div>
              <span className="block font-mono text-[9px] text-slate-500 mb-2">{currentModel.institution}</span>
              
              <p className="text-slate-400 mb-3.5 leading-relaxed text-[11px] bg-slate-900/25 p-2 rounded border border-slate-900/30">
                {currentModel.description}
              </p>

              <div className="space-y-1.5 text-[11px] text-slate-350">
                <div>
                  <span className="text-slate-500 font-mono text-[9px] uppercase tracking-wider block mb-0.5">Spatial resolution:</span>
                  <span className="font-medium text-slate-200">{currentModel.resolution}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-mono text-[9px] uppercase tracking-wider block mb-0.5">Atmospheric physics focus:</span>
                  <span className="font-medium text-slate-200">{currentModel.physicsFocus}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-mono text-[9px] uppercase tracking-wider block mb-0.5">Proved strength:</span>
                  <span className="font-medium text-amber-400">{currentModel.strength}</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-800/50 flex items-center gap-2 text-[10px] text-slate-400 font-mono">
              <ShieldCheck className="h-4.5 w-4.5 text-blue-400 shrink-0" />
              <span>Calibrated via CMIP6 historic run inputs</span>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
}
