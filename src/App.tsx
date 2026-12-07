import React, { useState, useEffect } from "react";
import { SimulationConfig, ChatMessage, CustomUploadedLayer } from "./types";
import { SCENARIOS, CLIMATE_LAYERS, evaluateClimateGrid } from "./data/worldMap";
import ClimateMap from "./components/ClimateMap";
import ClimateSidebar from "./components/ClimateSidebar";
import ClimateSimulationTimeline from "./components/ClimateSimulationTimeline";
import ClimateChatAssistant from "./components/ClimateChatAssistant";
import ClimatePredictionModels from "./components/ClimatePredictionModels";
import ClimateDataRepository from "./components/ClimateDataRepository";
import { Sparkles, Activity, AlertTriangle, CloudRain, ShieldCheck, Thermometer, Database, Cpu, Plus, Download } from "lucide-react";

export default function App() {
  // Navigation states
  const [activeTab, setActiveTab] = useState<"explorer" | "models" | "repository">("explorer");

  // Global simulation states
  const [config, setConfig] = useState<SimulationConfig>({
    layer: "temperature",
    year: 2026,
    scenario: "SSP5-8.5",
    projection: "3d",
    animate: false,
    playSpeed: 1,
  });

  // Google Maps Platform demo key quota safeguard state
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", handleQuotaExceeded);
    return () => window.removeEventListener("gmp-quota-exceeded", handleQuotaExceeded);
  }, []);

  // UI state
  const [isGenerating, setIsGenerating] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [customLayers, setCustomLayers] = useState<CustomUploadedLayer[]>([]);
  const [inspectedNode, setInspectedNode] = useState<{
    lat: number;
    lng: number;
    values: { [key: string]: string | number };
  } | null>(null);

  // Quick statistics calculated on simulation change
  const [warmingMetric, setWarmingMetric] = useState("+1.2");
  const [co2Metric, setCO2Metric] = useState("422");

  useEffect(() => {
    // Dynamically calculate average diagnostic metrics for HUD based on current Year & Scenario
    // Average represented globally at coordinate [0, 0]
    const currentWarming = evaluateClimateGrid(0, 0, config.year, config.scenario, "temperature");
    const currentCO2 = evaluateClimateGrid(0, 0, config.year, config.scenario, "co2");
    
    setWarmingMetric(currentWarming > 0 ? `+${currentWarming.toFixed(1)}` : currentWarming.toFixed(1));
    setCO2Metric(Math.round(currentCO2).toString());
  }, [config.year, config.scenario]);

  const activeScenarioDetails = SCENARIOS[config.scenario];

  // Callback to communicate with Gemini science server API
  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isGenerating) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: "user",
      text,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setChatMessages((prev) => [...prev, userMsg]);
    setIsGenerating(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: chatMessages.map((m) => ({ role: m.role, text: m.text })),
          currentConfig: {
            layer: config.layer,
            year: config.year,
            scenario: config.scenario,
            projection: config.projection,
            animate: config.animate,
          },
        }),
      });

      if (!response.ok) {
        throw new Error("Local Express mock failed or returned server error");
      }

      const data = await response.json();

      // If data suggests map adjustments, execute them securely on the client!
      if (data.configUpdate) {
        setConfig((prev) => ({
          ...prev,
          layer: data.configUpdate.layer || prev.layer,
          year: typeof data.configUpdate.year === "number" ? data.configUpdate.year : prev.year,
          scenario: data.configUpdate.scenario || prev.scenario,
          projection: data.configUpdate.projection || prev.projection,
          animate: data.configUpdate.animate !== undefined ? data.configUpdate.animate : prev.animate,
        }));
      }

      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "model",
        text: data.explanation,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        configUpdate: data.configUpdate || undefined,
      };

      setChatMessages((prev) => [...prev, aiMsg]);

    } catch (err: any) {
      console.error(err);
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: "model",
        text: `### ⚠️ Connection Interrupted\n\nUnable to send request to the local Express backend: \`${err.message}\`. Make sure the development server is active.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUploadCustomLayer = (layer: CustomUploadedLayer) => {
    // Overlay layer on the map
    setCustomLayers([layer]);
    setConfig((prev) => ({ ...prev, layer: "custom" }));
  };

  const handleClearCustomLayers = () => {
    setCustomLayers([]);
    setConfig((prev) => ({ ...prev, layer: "temperature" }));
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#05070a] text-slate-200 overflow-hidden font-sans" id="worldview-app-root">
      {quotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 w-full bg-amber-950/95 border-b border-amber-600/70 px-4 py-2 text-xs text-amber-100 flex items-center justify-between gap-3 shrink-0"
        >
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0" />
            <span className="truncate sm:whitespace-normal">
              Google Maps usage limit reached. This app uses a temporary demo key with limited usage — switch to your own API key in AI Studio Secrets to continue.{" "}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="underline font-semibold text-amber-300 hover:text-white whitespace-nowrap"
              >
                Learn how to switch keys
              </a>
            </span>
          </div>
          <button
            type="button"
            onClick={() => setQuotaExceeded(false)}
            className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded border border-amber-700 hover:bg-amber-900 text-amber-200 shrink-0 cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}
      
      {/* Top operational science ribbon bar HUD */}
      <header className="h-12 border-b border-slate-800 bg-[#0b0f1a] flex items-center justify-between px-4 shrink-0 z-20" id="header-hud-ribbon">
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <div className="w-5.5 h-5.5 bg-blue-600 rounded-full flex items-center justify-center shadow-md shadow-blue-900/30">
              <div className="w-2.5 h-2.5 bg-white rounded-sm rotate-45"></div>
            </div>
            <span className="font-bold tracking-tight text-white text-sm">
              ECHO<span className="text-blue-400">Climate Forecast</span>
            </span>
          </div>
          <nav className="flex items-center space-x-1 ml-4 md:ml-6 text-xs font-medium">
            <button
              onClick={() => setActiveTab("explorer")}
              className={`px-2.5 py-1 rounded text-[10px] sm:text-[10.5px] transition cursor-pointer ${
                activeTab === "explorer"
                  ? "bg-blue-600 text-white font-bold"
                  : "text-slate-400 hover:text-white hover:bg-slate-850"
              }`}
            >
              EXPLORER
            </button>
            <button
              onClick={() => setActiveTab("models")}
              className={`px-2.5 py-1 rounded text-[10px] sm:text-[10.5px] transition cursor-pointer ${
                activeTab === "models"
                  ? "bg-blue-600 text-white font-bold"
                  : "text-slate-400 hover:text-white hover:bg-slate-850"
              }`}
            >
              PREDICTION MODELS
            </button>
            <button
              onClick={() => setActiveTab("repository")}
              className={`px-2.5 py-1 rounded text-[10px] sm:text-[10.5px] transition cursor-pointer ${
                activeTab === "repository"
                  ? "bg-blue-600 text-white font-bold"
                  : "text-slate-400 hover:text-white hover:bg-slate-850"
              }`}
            >
              DATA REPOSITORY
            </button>
          </nav>
        </div>

        {/* Global Science telemetry metrics readout */}
        <div className="flex items-center space-x-6">
          <div className="flex items-center space-x-4 text-[11px] font-mono">
            <div className="flex flex-col text-right">
              <span className="text-slate-500 text-[9px] uppercase leading-none mb-0.5">Global Temp anomaly</span>
              <span className="text-orange-400 font-bold leading-none">{warmingMetric}°C vs Baseline</span>
            </div>
            <div className="w-px h-5.5 bg-slate-800" />
            <div className="flex flex-col text-right">
              <span className="text-slate-500 text-[9px] uppercase leading-none mb-0.5">CO2 Concentration</span>
              <span className="text-red-400 font-bold leading-none">{co2Metric} ppm</span>
            </div>
            <div className="w-px h-5.5 bg-slate-800" />
            <div className="hidden sm:flex flex-col text-right">
              <span className="text-slate-500 text-[9px] uppercase leading-none mb-0.5">Pathway Model</span>
              <span className="text-blue-400 font-bold leading-none">{activeScenarioDetails.id}</span>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-7 h-7 rounded-full bg-slate-800 border border-slate-700 flex items-center justify-center text-[10.5px] font-bold text-slate-300">JD</div>
          </div>
        </div>
      </header>

      {/* Main dashboard core visual sections */}
      <div className="flex-1 w-full flex overflow-hidden min-h-0 relative bg-[#05070a]" id="main-interface-layout">
        {activeTab === "explorer" && (
          <>
            {/* Leftmost setting sidebar (24% widths) */}
            <div className="w-76 md:w-80 h-full flex-shrink-0">
              <ClimateSidebar
                config={config}
                onChangeConfig={setConfig}
                selectedScenario={activeScenarioDetails}
                onChangeScenario={(sc) => setConfig((prev) => ({ ...prev, scenario: sc }))}
                customLayers={customLayers}
                onUploadCustomLayer={handleUploadCustomLayer}
                onClearCustomLayers={handleClearCustomLayers}
              />
            </div>

            {/* Center Canvas workspace (including map and timeline) */}
            <div className="flex-1 h-full flex flex-col p-4 space-y-4 overflow-hidden min-w-0 bg-[#04060a]">
              
              {/* Main Visualizer Map Box */}
              <div className="flex-1 w-full min-h-0 relative">
                <ClimateMap
                  config={config}
                  selectedScenario={activeScenarioDetails}
                  customLayers={customLayers}
                  onInspectNode={setInspectedNode}
                  onChangeProjection={(projection) =>
                    setConfig((prev) => ({ ...prev, projection }))
                  }
                />

                {/* Click node details panel display HUD */}
                {inspectedNode && (
                  <div className="absolute top-16 left-3 z-20 bg-[#0a0f1d]/95 border border-slate-700 p-3 rounded-lg max-w-sm backdrop-blur-md shadow-2xl font-mono text-[10.5px] text-slate-300" id="inspection-readout-hud">
                    <div className="flex justify-between items-center mb-1.5 border-b border-slate-800 pb-1">
                      <span className="font-bold text-cyan-400 font-mono">NODE SATELLITE INSPECT</span>
                      <button
                        onClick={() => setInspectedNode(null)}
                        className="text-slate-500 hover:text-slate-300 transition text-[9px] font-bold font-sans uppercase border border-slate-800/80 px-1 py-0.5 rounded"
                      >
                        Close
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-slate-400 mb-2">
                      <div>Latitude: <b className="text-slate-200">{inspectedNode.lat.toFixed(2)}°</b></div>
                      <div>Longitude: <b className="text-slate-200">{inspectedNode.lng.toFixed(2)}°</b></div>
                    </div>
                    <div className="space-y-1 border-t border-slate-800/40 pt-1.5 mb-2">
                      <div className="flex justify-between">
                        <span>• Surface Temp rise:</span>
                        <strong className="text-rose-450 text-rose-400">+{inspectedNode.values.temperature}°C</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>• Atmos CO2:</span>
                        <strong className="text-orange-400">{inspectedNode.values.co2} ppm</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>• Sea Level delta:</span>
                        <strong className="text-cyan-400">+{inspectedNode.values["sea-level"]} mm</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>• Precipitation dev:</span>
                        <strong className="text-emerald-400">{inspectedNode.values.precipitation}%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>• Arctic Ice sheet:</span>
                        <strong className="text-sky-300">{inspectedNode.values["ice-sheets"]}%</strong>
                      </div>
                      <div className="flex justify-between">
                        <span>• Thermal fire anomaly:</span>
                        <strong className="text-amber-500">{inspectedNode.values.fires}%</strong>
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-800/60 flex justify-end">
                      <button
                        onClick={() => {
                          const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(inspectedNode, null, 2));
                          const downloadAnchor = document.createElement("a");
                          downloadAnchor.setAttribute("href", dataStr);
                          downloadAnchor.setAttribute("download", `climate_metrics_node_${inspectedNode.lat.toFixed(2)}_${inspectedNode.lng.toFixed(2)}.json`);
                          document.body.appendChild(downloadAnchor);
                          downloadAnchor.click();
                          downloadAnchor.remove();
                        }}
                        className="flex items-center gap-1 px-2.5 py-1 text-[9px] bg-blue-600 hover:bg-blue-500 text-white font-bold font-sans uppercase rounded transition cursor-pointer"
                        title="Download current node's climate metrics as JSON file"
                      >
                        <Download className="h-3 w-3" /> Export Data
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Lower floating timelines section controls */}
              <div className="h-auto w-full flex-shrink-0">
                <ClimateSimulationTimeline
                   config={config}
                   onChangeConfig={setConfig}
                   selectedScenario={activeScenarioDetails}
                />
              </div>
            </div>

            {/* Right side drawer AI assistant (26% widths) */}
            <div className="w-80 md:w-88 h-full flex-shrink-0">
              <ClimateChatAssistant
                messages={chatMessages}
                onSendMessage={handleSendMessage}
                isGenerating={isGenerating}
                activeConfig={config}
              />
            </div>
          </>
        )}

        {activeTab === "models" && <ClimatePredictionModels />}

        {activeTab === "repository" && (
          <ClimateDataRepository
            customLayers={customLayers}
            onUploadCustomLayer={handleUploadCustomLayer}
            onClearCustomLayers={handleClearCustomLayers}
            onNavigateToExplorer={() => setActiveTab("explorer")}
          />
        )}
      </div>

      {/* Footer Status Bar */}
      <footer className="h-6 bg-blue-900/10 border-t border-slate-850 flex items-center justify-between px-3 shrink-0 text-[9px] uppercase tracking-wider text-slate-500 font-mono">
        <div className="flex items-center space-x-4">
          <span>Status: <span className="text-green-500 font-bold">Operational</span></span>
          <span>API Latency: <span className="text-slate-300">42ms</span></span>
          <span>Source: NASA GIBS / CMIP6 HighResMIP</span>
        </div>
        <div className="flex items-center space-x-3">
          <span className="text-blue-400">V0.9.4-BETA</span>
        </div>
      </footer>
    </div>
  );
}
