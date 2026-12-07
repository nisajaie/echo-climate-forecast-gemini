export interface SimulationConfig {
  layer: "temperature" | "co2" | "sea-level" | "precipitation" | "ice-sheets" | "fires" | "custom";
  year: number;
  scenario: "SSP1-2.6" | "SSP2-4.5" | "SSP5-8.5";
  projection: "2d" | "3d";
  animate: boolean;
  playSpeed: number; // years per interval
  source?: "NASA" | "ESA" | "JAXA" | "Copernicus";
}

export interface ChatMessage {
  id: string;
  role: "user" | "model";
  text: string;
  timestamp: string;
  configUpdate?: {
    layer?: SimulationConfig["layer"];
    year?: number;
    scenario?: SimulationConfig["scenario"];
    projection?: SimulationConfig["projection"];
    animate?: boolean;
  };
}

export interface CustomUploadedLayer {
  name: string;
  type: "geojson" | "csv" | "netcdf";
  description: string;
  points: {
    lat: number;
    lng: number;
    value: number;
    altitude: number;
  }[];
}
