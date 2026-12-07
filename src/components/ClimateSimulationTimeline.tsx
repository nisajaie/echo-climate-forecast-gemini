import React, { useEffect, useRef } from "react";
import { Play, Pause, FastForward, RotateCcw, Calendar, TrendingUp } from "lucide-react";
import { SimulationConfig } from "../types";
import { ScenarioDetails } from "../data/worldMap";

interface TimelineProps {
  config: SimulationConfig;
  onChangeConfig: (config: SimulationConfig) => void;
  selectedScenario: ScenarioDetails;
}

export default function ClimateSimulationTimeline({
  config,
  onChangeConfig,
  selectedScenario,
}: TimelineProps) {
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Playback timer loop
  useEffect(() => {
    if (config.animate) {
      const intervalMs = config.playSpeed === 1 ? 400 : config.playSpeed === 2 ? 200 : 90;
      
      timerRef.current = setInterval(() => {
        onChangeConfig({
          ...config,
          year: config.year >= 2100 ? 1980 : config.year + 1,
        });
      }, intervalMs);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [config.animate, config.year, config.playSpeed]);

  const handleTogglePlay = () => {
    onChangeConfig({
      ...config,
      animate: !config.animate,
    });
  };

  const handleSpeedChange = () => {
    const nextSpeed = config.playSpeed === 1 ? 2 : config.playSpeed === 2 ? 4 : 1;
    onChangeConfig({
      ...config,
      playSpeed: nextSpeed,
    });
  };

  const handleYearSliderChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    onChangeConfig({
      ...config,
      year: parseInt(e.target.value),
      animate: false, // halt animation on manual scrubbing
    });
  };

  const handleQuickJump = (yr: number) => {
    onChangeConfig({
      ...config,
      year: yr,
      animate: false,
    });
  };

  // Generate SVG paths to plot the climate projection graphs from 1980 to 2100
  // based on selected IPCC Scenario details
  const getChartPaths = (width: number, height: number) => {
    const startYear = 1980;
    const endYear = 2100;
    const yearsCount = endYear - startYear;

    let pointsTemp: string[] = [];
    let pointsCO2: string[] = [];

    for (let yr = startYear; yr <= endYear; yr++) {
      const x = ((yr - startYear) / yearsCount) * width;
      const t = (yr - startYear) / yearsCount;

      // Mathematical curves representing Temperatures and CO2 for each scenario
      let tempAnomaly = 0.2;
      let co2Ppm = 338;

      if (yr < 2026) {
        const histRatio = (yr - 1980) / (2026 - 1980);
        tempAnomaly = 0.2 + histRatio * 1.0;
        co2Ppm = 338 + histRatio * 84;
      } else {
        const futRatio = (yr - 2026) / (2100 - 2026);
        if (selectedScenario.id === "SSP1-2.6") {
          tempAnomaly = 1.2 + futRatio * 0.5 - Math.pow(futRatio, 2) * 0.15;
          co2Ppm = 422 + futRatio * 40 - Math.pow(futRatio, 2) * 22;
        } else if (selectedScenario.id === "SSP2-4.5") {
          tempAnomaly = 1.2 + futRatio * 1.6;
          co2Ppm = 422 + futRatio * 178;
        } else {
          tempAnomaly = 1.2 + futRatio * 3.6;
          co2Ppm = 422 + futRatio * 628;
        }
      }

      // Map to SVG coordinates: temperature ranges [0 to 6 °C] mapped to height
      const yTemp = height - ((tempAnomaly - 0) / 5.5) * height;
      pointsTemp.push(`${x},${Math.max(2, Math.min(height - 2, yTemp))}`);

      // Map to SVG coordinates: CO2 ranges [300 to 1100 ppm]
      const yCO2 = height - ((co2Ppm - 300) / 800) * height;
      pointsCO2.push(`${x},${Math.max(2, Math.min(height - 2, yCO2))}`);
    }

    return {
      tempPath: `M ${pointsTemp.join(" L ")}`,
      co2Path: `M ${pointsCO2.join(" L ")}`,
    };
  };

  const { tempPath, co2Path } = getChartPaths(500, 45);

  const yearRatio = (config.year - 1980) / (2100 - 1980);
  const playheadX = yearRatio * 100; // percentage

  return (
    <div className="bg-[#0b0f1a] border border-slate-800 rounded p-3 flex flex-col md:flex-row gap-3 items-center justify-between shadow-2xl font-sans" id="simulation-timeline-panel">
      {/* Simulation Playback controls */}
      <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
        <div className="flex items-center gap-1.5">
          <button
            onClick={handleTogglePlay}
            className={`h-8 w-8 rounded flex items-center justify-center transition shadow ${
              config.animate
                ? "bg-red-600 hover:bg-red-500 text-white animate-pulse"
                : "bg-blue-600 hover:bg-blue-500 text-white"
            }`}
            title={config.animate ? "Pause simulation" : "Play future simulation loop"}
            id="btn-toggle-playback"
          >
            {config.animate ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 stroke-[2.5]" />}
          </button>

          <button
            onClick={handleSpeedChange}
            className="h-8 px-2 rounded border border-slate-800 hover:border-slate-700 bg-slate-900 text-slate-300 font-mono text-[10.5px] font-bold flex items-center gap-1 transition"
            title="Accelerate simulation speed"
            id="btn-speed-toggle"
          >
            <FastForward className="h-3 w-3" />
            <span>{config.playSpeed}x</span>
          </button>
        </div>

        {/* Current Date HUD display */}
        <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded px-2.5 py-1">
          <Calendar className="h-3.5 w-3.5 text-blue-400 stroke-[1.5]" />
          <div>
            <span className="text-[8px] text-slate-500 block leading-none font-mono">SIMULATION YEAR</span>
            <span className="text-xs font-bold tracking-wider text-slate-200 font-mono">
              {config.year}
            </span>
          </div>
          <span className="text-[8.5px] uppercase font-mono font-bold bg-slate-800 text-slate-400 px-1 py-0.2 rounded ml-1">
            {config.year < 2026 ? "Historical" : "Prediction"}
          </span>
        </div>
      </div>

      {/* Scrubber and mini chart projection indicators */}
      <div className="flex-1 w-full flex flex-col space-y-1.5">
        {/* Main interactive scrubber timeline slider wrapper */}
        <div className="relative w-full h-6 flex items-center">
          <input
            type="range"
            min={1980}
            max={2100}
            value={config.year}
            onChange={handleYearSliderChange}
            className="absolute inset-0 w-full h-1.5 rounded-full bg-slate-800/50 appearance-none outline-none cursor-pointer accent-blue-500 z-10"
            style={{
              background: `linear-gradient(to right, rgb(59, 130, 246) 0%, rgb(59, 130, 246) ${yearRatio * 100}%, rgba(30, 41, 59, 0.5) ${yearRatio * 100}%, rgba(30, 41, 59, 0.5) 100%)`
            }}
            id="simulation-timeline-slider"
          />
        </div>

        {/* Dynamic miniature graphical plots overlaying scrubber */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1 border-t border-slate-800/40">
          {/* Quick-jump Presets triggers */}
          <div className="flex gap-1 items-center justify-between sm:justify-start">
            <span className="text-[9px] text-slate-555 text-slate-500 font-mono font-bold uppercase mr-1">
              Quick:
            </span>
            {[1980, 2026, 2050, 2075, 2100].map((yr) => (
              <button
                key={yr}
                onClick={() => handleQuickJump(yr)}
                className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded transition border ${
                  config.year === yr
                    ? "bg-blue-950/40 text-blue-400 border-blue-800"
                    : "bg-slate-900/30 text-slate-450 border-slate-800/60 hover:text-slate-200"
                }`}
              >
                {yr === 2026 ? "2026 PR" : yr}
              </button>
            ))}
          </div>

          {/* Mini dynamic spark charts */}
          <div className="relative h-9 bg-slate-950/65 rounded border border-slate-900 overflow-hidden flex items-center px-1.5">
            <svg className="w-full h-full" viewBox="0 0 500 45" preserveAspectRatio="none">
              {/* Grids */}
              <line x1="0" y1="22" x2="500" y2="22" stroke="rgba(148, 163, 184, 0.05)" strokeDasharray="2,2" />
              {/* CO2 curves trajectory */}
              <path d={co2Path} fill="none" stroke="rgba(249, 115, 22, 0.4)" strokeWidth="1.5" />
              {/* Temperature anomaly trajectory */}
              <path d={tempPath} fill="none" stroke="rgba(239, 68, 68, 0.8)" strokeWidth="1.8" />
            </svg>

            {/* Laser playhead indicator of active simulation scrubbing state */}
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)] pointer-events-none transition-all duration-100"
              style={{ left: `${playheadX}%` }}
            />

            {/* Small Legend */}
            <div className="absolute top-1 right-1.5 flex gap-2 text-[8px] font-mono pointer-events-none bg-slate-950/80 py-0.2 px-1 rounded">
              <span className="text-rose-400 flex items-center gap-0.5">
                <span className="h-1 w-1 rounded-full bg-rose-500 inline-block" />
                Temp rise
              </span>
              <span className="text-orange-400 flex items-center gap-0.5">
                <span className="h-1 w-1 rounded-full bg-orange-500 inline-block" />
                CO2 ppm
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
