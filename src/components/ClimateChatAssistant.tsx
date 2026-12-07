import React, { useState, useRef, useEffect } from "react";
import { ChatMessage, SimulationConfig } from "../types";
import { Send, Sparkles, MessageSquare, Compass, ArrowRight, CornerDownLeft, BrainCircuit } from "lucide-react";

interface ChatAssistantProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  isGenerating: boolean;
  activeConfig: SimulationConfig;
}

export default function ClimateChatAssistant({
  messages,
  onSendMessage,
  isGenerating,
  activeConfig,
}: ChatAssistantProps) {
  const [inputText, setInputText] = useState("");
  const scrollRef = useRef<HTMLDivElement | null>(null);

  // Auto scroll to latest chats
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isGenerating]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim() || isGenerating) return;
    onSendMessage(inputText);
    setInputText("");
  };

  // Preset fast prompt suggestions
  const PROMPT_SUGGESTIONS = [
    { label: "Animate CO2 rise under worst-case scenario (SSP5-8.5)", text: "Animate Carbon Dioxide concentrations rising in 3D under the high-emissions SSP5-8.5 model up to the year 2100." },
    { label: "Which coastal cities flood fastest?", text: "Explain which coastal cities face extreme flooding from sea level rise by 2080 and adjust layer to sea-level." },
    { label: "Show Arctic polar ice sheet melting", text: "Visualize the polar ice sheet melting anomalies up to year 2090 using standard 3D globe projection." },
  ];

  return (
    <div className="flex flex-col h-full bg-[#0b0f1a] border-l border-slate-800 p-3 font-sans justify-between" id="climate-copilot-panel">
      {/* Header metadata with pulsing active status indicator */}
      <div className="pb-2 border-b border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
          <span className="text-[10px] font-bold font-mono uppercase tracking-wider text-slate-300">
            CLIMATE CO-PILOT ASSISTANT
          </span>
        </div>
        <span className="text-[8px] font-mono text-slate-500 px-1 py-0.2 border border-slate-800 rounded">
          MODEL: SECR-G2
        </span>
      </div>

      {/* Chat Logs Window */}
      <div className="flex-1 overflow-y-auto my-3 space-y-3 pr-1 text-[11px] scrollbar-thin">
        {messages.length === 0 ? (
          <div className="space-y-4 py-2">
            <div className="text-center p-3 rounded bg-slate-900/40 border border-slate-850">
              <Sparkles className="h-5 w-5 text-blue-400 mx-auto animate-pulse mb-1" />
              <p className="text-slate-300 text-[10.5px] font-semibold">
                Ask about future climate forecasts
              </p>
              <p className="text-slate-500 text-[9px] leading-tight mt-1 max-w-[220px] mx-auto font-sans">
                I can process IPCC datasets, predict global anomalies, and adjust active 3D visualization layers.
              </p>
            </div>

            {/* Fast suggestion cards */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[8px] font-bold text-slate-550 font-mono tracking-wider block text-left uppercase">
                Explore scenarios instantly:
              </span>
              {PROMPT_SUGGESTIONS.map((suggestion, idx) => (
                <button
                  key={idx}
                  onClick={() => onSendMessage(suggestion.text)}
                  className="w-full text-left p-2 rounded bg-slate-900 border border-slate-850 hover:border-slate-700 hover:bg-slate-900/90 text-[10px] text-slate-300 leading-snug transition-all flex items-start gap-1.5 group font-sans"
                >
                  <span className="text-blue-400 font-bold group-hover:translate-x-0.5 transition-transform">→</span>
                  <span>{suggestion.label}</span>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col space-y-0.5 ${
                  msg.role === "user" ? "items-end" : "items-start"
                }`}
              >
                <div className="flex items-center gap-1.5 text-[8.5px] font-mono text-slate-500">
                  <span>{msg.role === "user" ? "USER RESEARCHER" : "AI SCIENCE MODEL"}</span>
                  <span>•</span>
                  <span>{msg.timestamp}</span>
                </div>

                <div
                  className={`p-2.5 rounded leading-relaxed font-sans max-w-[95%] break-words border ${
                    msg.role === "user"
                      ? "bg-slate-900 text-slate-100 border-slate-800"
                      : "bg-[#05070a]/80 text-slate-200 border-slate-850"
                  }`}
                >
                  {/* Simplistic Markdown renderer supporting headers, line breaks, tables and highlights */}
                  <div className="space-y-1.5 text-[10.5px]">
                    {msg.text.split("\n\n").map((para, pIdx) => {
                      if (para.startsWith("###")) {
                        return (
                          <h3 key={pIdx} className="text-[10px] font-semibold text-blue-400 font-mono mt-1 mb-0.5">
                            {para.slice(3).trim()}
                          </h3>
                        );
                      }
                      if (para.startsWith("-") || para.startsWith("*")) {
                        return (
                          <ul key={pIdx} className="list-disc list-inside space-y-0.5 text-slate-350 pl-0.5 font-sans leading-tight">
                            {para.split("\n").map((line, lIdx) => {
                              const cleaned = line.replace(/^[-*]\s*/, "");
                              return <li key={lIdx}>{cleaned}</li>;
                            })}
                          </ul>
                        );
                      }
                      return <p key={pIdx} className="font-sans text-slate-300">{para}</p>;
                    })}
                  </div>

                  {/* AI automatic configuration alert block */}
                  {msg.configUpdate && (
                    <div className="mt-2.5 p-2 bg-blue-950/20 border border-blue-900/40 rounded text-[9px] font-mono text-blue-300 flex flex-col gap-0.5 shadow-sm">
                      <div className="flex items-center gap-1 font-bold text-[9.5px]">
                        <span className="h-1.5 w-1.5 rounded-full bg-blue-400"></span>
                        <span>AI SYSTEM MAP ADJUSTMENTS ACTIVATED</span>
                      </div>
                      <div className="grid grid-cols-2 gap-x-2 text-slate-400 pt-0.5 border-t border-blue-900/10">
                        {msg.configUpdate.layer && (
                          <div>• Layer: <span className="text-blue-400 font-bold">{msg.configUpdate.layer}</span></div>
                        )}
                        {msg.configUpdate.year && (
                          <div>• Year: <span className="text-blue-400 font-bold">{msg.configUpdate.year}</span></div>
                        )}
                        {msg.configUpdate.scenario && (
                          <div>• Pathway: <span className="text-blue-400 font-bold">{msg.configUpdate.scenario}</span></div>
                        )}
                        {msg.configUpdate.projection && (
                          <div>• View: <span className="text-blue-400 font-bold">{msg.configUpdate.projection.toUpperCase()}</span></div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}

            {isGenerating && (
              <div className="flex flex-col space-y-0.5 items-start">
                <span className="text-[8.5px] font-mono text-slate-500">CO-PILOT ANALYSIS...</span>
                <div className="bg-[#05070a]/80 border border-slate-850 p-2 rounded text-slate-400 font-mono flex items-center gap-2">
                  <div className="flex items-center gap-0.5">
                    <span className="h-1 w-1 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                    <span className="h-1 w-1 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                    <span className="h-1 w-1 bg-blue-500 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                  </div>
                  <span className="text-[10px]">Evaluating IPCC data...</span>
                </div>
              </div>
            )}
            <div ref={scrollRef} />
          </div>
        )}
      </div>

      {/* Input Chat bar form with space saving inline style from design template */}
      <form onSubmit={handleSubmit} className="flex bg-black p-0.5 rounded border border-slate-800">
        <input
          type="text"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          placeholder="Ask about global warming, CO2 rising..."
          className="flex-1 bg-transparent px-2.5 py-1 text-[11px] text-white placeholder-slate-500 outline-none"
          disabled={isGenerating}
          id="chat-input-text-bar"
        />
        <button
          type="submit"
          className="px-3 py-1 bg-slate-800 hover:bg-slate-700 text-white font-bold text-[10px] rounded transition disabled:opacity-40"
          disabled={isGenerating || !inputText.trim()}
          id="chat-submit-btn"
        >
          SEND
        </button>
      </form>
    </div>
  );
}
