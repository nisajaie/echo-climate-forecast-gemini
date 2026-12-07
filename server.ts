import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

// Lazy initialization helper for GoogleGenAI
let aiClient: GoogleGenAI | null = null;
function getAIClient(apiKey: string) {
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

app.use(express.json());

// API endpoints
app.get("/api/health", (req, res) => {
  res.json({ status: "healthy", timestamp: new Date().toISOString() });
});

// NASA GIBS layer info / metadata proxy
app.get("/api/gibs/info", (req, res) => {
  res.json({
    title: "NASA Global Imagery Browse Services (GIBS)",
    endpoint: "https://gibs.earthdata.nasa.gov/wmts/epsg4326/best/wmts.cgi",
    supportedLayers: [
      {
        id: "MODIS_Terra_CorrectedReflectance_TrueColor",
        title: "Corrected Reflectance (True Color - MODIS Terra)",
        format: "image/jpeg",
        timeRange: "2000-02-24 to Present",
      },
      {
        id: "MODIS_Terra_Land_Surface_Temp_Day",
        title: "Land Surface Temperature (Day - MODIS Terra)",
        format: "image/png",
        timeRange: "2000-02-24 to Present",
      },
      {
        id: "Sea_Ice_Index_Extent_North",
        title: "Sea Ice Index Extent (Northern Hemisphere)",
        format: "image/png",
        timeRange: "1979-11-01 to Present",
      },
      {
        id: "Reference_Features_Card",
        title: "Coastlines, Borders and Roads",
        format: "image/png",
        timeRange: "Static",
      }
    ],
  });
});

// Primary Chat Assistant API
app.post("/api/chat", async (req, res) => {
  try {
    const { message, history, currentConfig } = req.body;

    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "MY_GEMINI_API_KEY") {
      return res.status(200).json({
        explanation: "### ⚠️ Configuration Required\n\nAI Studio automatically injects your **GEMINI_API_KEY** at runtime. Please make sure your key is configured in the **Secrets** panel (bottom-left gear icon or Settings).",
        configUpdate: null
      });
    }

    const systemInstruction = `You are a NASA Worldview Climate Forecast expert and senior research scientist.
Your job is to assist users in understanding future climate forecasting, model predictions (CMIP6, IPCC Scenarios like SSP1-2.6, SSP2-4.5, and SSP5-8.5), and help them visualize climate data quickly.

The user is interacting with an interactive 2D/3D Globe Earth application containing the following simulation layers:
- "temperature" (Temperature Anomaly in Kelvin/°C)
- "co2" (Atmospheric CO2 concentrations in ppm, ranging from ~340ppm in 1980 up to over 1000ppm under fossil-fuelled heavy development by 2100)
- "sea-level" (Sea Level Rise anomaly in mm, showing impacts on coastlines and global sea metrics)
- "precipitation" (Precipitation Deviation percentage, mapping desertification and intense tropical dampening)
- "ice-sheets" (Arctic and Antarctic Ice Sheet Coverage percentage, illustrating polar feedback loops and melting timelines)
- "fires" (NASA static thermal anomalies mapping high-resolution fire data)

Currently, the user has selected these settings on their dashboard:
- Active Layer: "${currentConfig?.layer || "temperature"}"
- Target Simulation Year: ${currentConfig?.year || 2026} (Timeline span: 1980 - 2100)
- Active IPCC Scenario: "${currentConfig?.scenario || "SSP5-8.5"}"
- Active Projection: "${currentConfig?.projection || "2d"}"
- Animation Running: ${currentConfig?.animate ? "Yes" : "No"}

Your response MUST be returned as a JSON object matching this schema:
{
  "explanation": "A Markdown string explaining the requested phenomena, answering questions scientifically with professional NASA-level insight, keeping bullet points clean, scannable and direct.",
  "configUpdate": {
    "layer": "temperature" | "co2" | "sea-level" | "precipitation" | "ice-sheets" | "fires" (optional: set if the user suggests showing/visualizing a layer),
    "year": number between 1980 and 2100 (optional: set if user asks about a year or asks to view a certain timeline),
    "scenario": "SSP1-2.6" | "SSP2-4.5" | "SSP5-8.5" (optional: set if user asks about a policy pathway or emission scenario),
    "projection": "2d" | "3d" (optional: set if user asks to switch view or change perspective),
    "animate": boolean (optional: set to true/false if they ask to run, play, animate, or stop simulation/timeline)
  }
}

If the user asks a question like "Animate global temperature rise under high emissions starting in 2050", you should set:
"configUpdate": { "layer": "temperature", "year": 2050, "scenario": "SSP5-8.5", "animate": true }
Be helpful, proactive, and always include relevant scientific context (e.g., radiative forcing, thermal expansion, albedo feedback). Keep explanation concise, objective, and beautifully formatted with markdown. Do not include path strings, telemetry logs, or self-praising fluff.`;

    const chatHistory = history ? history.map((h: any) => ({
      role: h.role,
      parts: [{ text: h.text }]
    })) : [];

    // Query Gemini
    const ai = getAIClient(process.env.GEMINI_API_KEY!);
    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: [
        ...chatHistory,
        { text: `Current user request: "${message}"\nActive State: ${JSON.stringify(currentConfig)}` }
      ],
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          required: ["explanation"],
          properties: {
            explanation: {
              type: Type.STRING,
              description: "Markdown answer explaining climate science, forecast data, or predictions."
            },
            configUpdate: {
              type: Type.OBJECT,
              description: "Optional instruction to adjust the dashboard mapping visual state.",
              properties: {
                layer: { type: Type.STRING, enum: ["temperature", "co2", "sea-level", "precipitation", "ice-sheets", "fires"] },
                year: { type: Type.INTEGER },
                scenario: { type: Type.STRING, enum: ["SSP1-2.6", "SSP2-4.5", "SSP5-8.5"] },
                projection: { type: Type.STRING, enum: ["2d", "3d"] },
                animate: { type: Type.BOOLEAN }
              }
            }
          }
        }
      }
    });

    const bodyText = response.text;
    if (!bodyText) {
      throw new Error("Empty response from AI");
    }

    const result = JSON.parse(bodyText.trim());
    res.json(result);

  } catch (error: any) {
    console.error("Gemini Chat API Error:", error);
    res.status(500).json({
      explanation: `### ❌ Integration Issue\n\nUnable to complete AI model query: \`${error.message}\`. Please check that your Gemini API key is active.`,
      configUpdate: null
    });
  }
});

// Setup Vite Dev server or production static serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    console.log("Starting server in development mode...");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    console.log("Starting server in production mode...");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`EcoScope NASA worldview proxy server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
