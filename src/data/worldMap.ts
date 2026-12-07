// Polyline representations of landmasses in [Longitude, Latitude] format
export interface Coordinate {
  lng: number;
  lat: number;
}

export type Polygon = Coordinate[];

export interface WorldData {
  continents: { [name: string]: Polygon };
  graticules: { longitude: number[]; latitude: number[] };
  vulnerableCities: {
    name: string;
    lng: number;
    lat: number;
    elevation: number; // in meters
    populationMillions: number;
    riskFactor: string;
  }[];
}

export const WORLD_MAP_DATA: WorldData = {
  continents: {
    NorthAmerica: [
      { lng: -168, lat: 65 }, { lng: -150, lat: 70 }, { lng: -120, lat: 70 },
      { lng: -80, lat: 80 }, { lng: -60, lat: 75 }, { lng: -55, lat: 60 },
      { lng: -50, lat: 50 }, { lng: -65, lat: 45 }, { lng: -80, lat: 25 },
      { lng: -97, lat: 25 }, { lng: -80, lat: 9 }, { lng: -100, lat: 16 },
      { lng: -110, lat: 23 }, { lng: -115, lat: 32 }, { lng: -125, lat: 48 },
      { lng: -140, lat: 60 }, { lng: -168, lat: 65 }
    ],
    Greenland: [
      { lng: -55, lat: 60 }, { lng: -45, lat: 60 }, { lng: -30, lat: 70 },
      { lng: -20, lat: 80 }, { lng: -40, lat: 83 }, { lng: -60, lat: 80 },
      { lng: -73, lat: 77 }, { lng: -55, lat: 60 }
    ],
    SouthAmerica: [
      { lng: -80, lat: 9 }, { lng: -70, lat: 12 }, { lng: -50, lat: -5 },
      { lng: -35, lat: -6 }, { lng: -40, lat: -22 }, { lng: -60, lat: -34 },
      { lng: -65, lat: -42 }, { lng: -70, lat: -53 }, { lng: -72, lat: -56 },
      { lng: -75, lat: -45 }, { lng: -71, lat: -33 }, { lng: -80, lat: -5 },
      { lng: -81, lat: -4 }, { lng: -80, lat: 9 }
    ],
    Africa: [
      { lng: -17, lat: 14 }, { lng: -5, lat: 36 }, { lng: 11, lat: 37 },
      { lng: 32, lat: 31 }, { lng: 34, lat: 27 }, { lng: 43, lat: 12 },
      { lng: 51, lat: 11 }, { lng: 46, lat: -10 }, { lng: 33, lat: -34 },
      { lng: 18, lat: -34 }, { lng: 12, lat: -15 }, { lng: 8, lat: 4 },
      { lng: -13, lat: 6 }, { lng: -17, lat: 14 }
    ],
    Madagascar: [
      { lng: 43, lat: -25 }, { lng: 47, lat: -25 }, { lng: 50, lat: -15 },
      { lng: 49, lat: -12 }, { lng: 44, lat: -16 }, { lng: 43, lat: -25 }
    ],
    Eurasia: [
      { lng: -9, lat: 38 }, { lng: -9, lat: 43 }, { lng: -4, lat: 48 },
      { lng: -5, lat: 55 }, { lng: 5, lat: 62 }, { lng: 20, lat: 70 },
      { lng: 45, lat: 68 }, { lng: 80, lat: 73 }, { lng: 115, lat: 77 },
      { lng: 150, lat: 70 }, { lng: 170, lat: 67 }, { lng: 180, lat: 65 },
      { lng: 170, lat: 60 }, { lng: 140, lat: 50 }, { lng: 130, lat: 40 },
      { lng: 125, lat: 30 }, { lng: 110, lat: 20 }, { lng: 108, lat: 15 },
      { lng: 100, lat: 13 }, { lng: 103, lat: 1 }, { lng: 97, lat: 4 },
      { lng: 90, lat: 22 }, { lng: 80, lat: 8 }, { lng: 68, lat: 24 },
      { lng: 57, lat: 25 }, { lng: 50, lat: 13 }, { lng: 43, lat: 12 },
      { lng: 35, lat: 15 }, { lng: 32, lat: 31 }, { lng: 26, lat: 41 },
      { lng: 12, lat: 43 }, { lng: 5, lat: 43 }, { lng: -9, lat: 38 }
    ],
    Japan: [
      { lng: 130, lat: 31 }, { lng: 134, lat: 34 }, { lng: 140, lat: 35 },
      { lng: 142, lat: 43 }, { lng: 140, lat: 45 }, { lng: 136, lat: 37 },
      { lng: 130, lat: 31 }
    ],
    Australia: [
      { lng: 113, lat: -26 }, { lng: 123, lat: -16 }, { lng: 136, lat: -12 },
      { lng: 142, lat: -10 }, { lng: 146, lat: -19 }, { lng: 153, lat: -28 },
      { lng: 150, lat: -34 }, { lng: 147, lat: -38 }, { lng: 138, lat: -35 },
      { lng: 124, lat: -34 }, { lng: 115, lat: -33 }, { lng: 113, lat: -26 }
    ],
    Tasmania: [
      { lng: 144, lat: -41 }, { lng: 148, lat: -41 }, { lng: 147, lat: -43 },
      { lng: 145, lat: -43 }, { lng: 144, lat: -41 }
    ],
    UnitedKingdom: [
      { lng: -5, lat: 50 }, { lng: -1, lat: 50 }, { lng: 1, lat: 52 },
      { lng: -1, lat: 55 }, { lng: -4, lat: 58 }, { lng: -6, lat: 57 },
      { lng: -4, lat: 55 }, { lng: -5, lat: 50 }
    ],
    Antarctica: [
      { lng: -180, lat: -75 }, { lng: -150, lat: -78 }, { lng: -120, lat: -74 },
      { lng: -90, lat: -72 }, { lng: -60, lat: -65 }, { lng: -30, lat: -70 },
      { lng: 0, lat: -69 }, { lng: 30, lat: -69 }, { lng: 60, lat: -66 },
      { lng: 90, lat: -65 }, { lng: 120, lat: -66 }, { lng: 150, lat: -68 },
      { lng: 180, lat: -75 }
    ]
  },
  graticules: {
    longitude: [-150, -120, -90, -60, -30, 0, 30, 60, 90, 120, 150],
    latitude: [-60, -30, 0, 30, 60]
  },
  vulnerableCities: [
    { name: "Miami, USA", lng: -80.19, lat: 25.76, elevation: 1.8, populationMillions: 6.2, riskFactor: "Severe Inundation & High Tide Flooding" },
    { name: "Jakarta, Indonesia", lng: 106.84, lat: -6.2, elevation: 1.1, populationMillions: 10.8, riskFactor: "Rapid Subsidence & Severe Combined Storm Surge" },
    { name: "Dhaka, Bangladesh", lng: 90.41, lat: 23.81, elevation: 4.0, populationMillions: 22.4, riskFactor: "Extreme Monsoon Flooding & River Delta Swell" },
    { name: "Shanghai, China", lng: 121.47, lat: 31.23, elevation: 3.5, populationMillions: 27.0, riskFactor: "Typhoon Storm Surge & Coastal Drainage Lockout" },
    { name: "Rotterdam, Netherlands", lng: 4.47, lat: 51.92, elevation: -2.0, populationMillions: 1.0, riskFactor: "Below Sea Level, Fully Reliant on Delta Dikes" },
    { name: "Lagos, Nigeria", lng: 3.37, lat: 6.52, elevation: 3.0, populationMillions: 15.3, riskFactor: "Dense Marginal Coastal Erosion & Lagoon Bulging" },
    { name: "Alexandria, Egypt", lng: 29.91, lat: 31.20, elevation: 2.5, populationMillions: 5.2, riskFactor: "Nile Delta Sinking & Mediterranean Salinity Intrusion" }
  ]
};

// IPCC Scenarios configurations
export interface ScenarioDetails {
  id: "SSP1-2.6" | "SSP2-4.5" | "SSP5-8.5";
  name: string;
  shortDescription: string;
  description: string;
  warming2100: string;
  co22100: number;
  seaLevel2100: number; // mm
  iceLoss2100: number; // percentage loss
}

export const SCENARIOS: { [key in "SSP1-2.6" | "SSP2-4.5" | "SSP5-8.5"]: ScenarioDetails } = {
  "SSP1-2.6": {
    id: "SSP1-2.6",
    name: "SSP1-2.6 (Sustainability / Low Emissions)",
    shortDescription: "Paris Agreement Target Met",
    description: "The optimistic scenario where global CO2 emissions cut rapidly to net-zero around 2050. Heavy investments in green technologies limit global heating well under 2°C.",
    warming2100: "+1.5°C to +1.8°C",
    co22100: 440,
    seaLevel2100: 380,
    iceLoss2100: 35
  },
  "SSP2-4.5": {
    id: "SSP2-4.5",
    name: "SSP2-4.5 (Middle of the Road / Moderate)",
    shortDescription: "Current Policy Trajectory",
    description: "Emissions hover near current levels before starting to decline after 2050. Global development continues along historical patterns with moderate climate action.",
    warming2100: "+2.7°C to +3.1°C",
    co22100: 600,
    seaLevel2100: 560,
    iceLoss2100: 60
  },
  "SSP5-8.5": {
    id: "SSP5-8.5",
    name: "SSP5-8.5 (Fossil-Fuelled / High Emissions)",
    shortDescription: "Worst-Case/Aggressive Action Needed",
    description: "Highly carbon-intensive growth with a global doubling of coal and oil use. Climate mitigation is largely bypassed, leading to extreme global climate feedback loops.",
    warming2100: "+4.4°C to +5.4°C",
    co22100: 1050,
    seaLevel2100: 920,
    iceLoss2100: 95
  }
};

// Map Layer configurations matching NASA formats but modeling forecasts
export interface ClimateLayer {
  id: "temperature" | "co2" | "sea-level" | "precipitation" | "ice-sheets" | "fires";
  name: string;
  unit: string;
  minVal: number;
  maxVal: number;
  colorScale: { val: number; color: string }[];
  nasaProductCode?: string;
  explanation: string;
}

export const CLIMATE_LAYERS: ClimateLayer[] = [
  {
    id: "temperature",
    name: "Surface Temperature Anomaly",
    unit: "°C Anomaly",
    minVal: -2,
    maxVal: 10,
    nasaProductCode: "MODIS_Terra_Land_Surface_Temp_Day",
    explanation: "Deviation in surface skin temperature relative to the 1951-1980 average. High northern latitudes experience extreme Arctic Amplification.",
    colorScale: [
      { val: -2, color: "#2563eb" }, // Cold (Blue)
      { val: 0, color: "#e2e8f0" },  // Baseline (Light Gray)
      { val: 1.5, color: "#fb7185" }, // Mild warm (Pink)
      { val: 3, color: "#f43f5e" },   // Hot (Red)
      { val: 6, color: "#be123c" },   // Extreme (Deep Crimson)
      { val: 10, color: "#701a75" }   // Catastrophic (Magenta/Purple)
    ]
  },
  {
    id: "co2",
    name: "Atmospheric Carbon Dioxide (CO2)",
    unit: "ppm Density",
    minVal: 330,
    maxVal: 1100,
    nasaProductCode: "AIRS_CO2_Total_Column_Daily",
    explanation: "Total column atmospheric CO2 mole fraction in parts per million (ppm). Rises dynamically with population center densities and scenario emission curves.",
    colorScale: [
      { val: 330, color: "#10b981" }, // Pre-1980 pristine green
      { val: 400, color: "#84cc16" }, // Pre-2015 threshold
      { val: 450, color: "#eab308" }, // Moderate yellow
      { val: 600, color: "#f97316" }, // Elevated orange
      { val: 850, color: "#ef4444" }, // Extreme carbon red
      { val: 1100, color: "#312e81" } // Saturated deep indigo
    ]
  },
  {
    id: "sea-level",
    name: "Coastal & Sea Level Inundation",
    unit: "mm Rise",
    minVal: 0,
    maxVal: 1200,
    nasaProductCode: "Integrated_Multi-Mission_Ocean_Altimetry",
    explanation: "Cumulative mean sea level rise in millimeters from thermal expansion and glacier runoff. Causes severe high-tide intrusions along vulnerable margins.",
    colorScale: [
      { val: 0, color: "#0ea5e9" },    // Baseline blue
      { val: 200, color: "#22d3ee" },  // Inception
      { val: 400, color: "#34d399" },  // High warnings
      { val: 600, color: "#fbbf24" },  // Vulnerable lowlands
      { val: 900, color: "#f97316" },  // Severe flood zones
      { val: 1200, color: "#ef4444" }  // Major displacement
    ]
  },
  {
    id: "precipitation",
    name: "Precipitation Deviation",
    unit: "% Change",
    minVal: -40,
    maxVal: 40,
    nasaProductCode: "GPM_GPROF_Precipitation_Daily",
    explanation: "Percentage deviation in annual precipitation. Dry areas get drier (desertification), while humid bands suffer intense rainfall storms.",
    colorScale: [
      { val: -40, color: "#7c2d12" }, // Extreme Drought (Deep Brown)
      { val: -20, color: "#d97706" }, // Drought (Orange)
      { val: 0, color: "#f8fafc" },   // Neutral (White)
      { val: 20, color: "#38bdf8" },  // Elevated precipitation (Blue)
      { val: 40, color: "#1d4ed8" }   // Violent flooding (Deep Blue)
    ]
  },
  {
    id: "ice-sheets",
    name: "Arctic Sea Ice Index Coverage",
    unit: "% Coverage",
    minVal: 0,
    maxVal: 100,
    nasaProductCode: "Sea_Ice_Index_Extent_Daily",
    explanation: "Polar grid ice sheet density percentage. Critical driver of the planetary albedo effect; as ice retreats, ocean absorbs more thermal energy.",
    colorScale: [
      { val: 0, color: "#0284c7" },    // Complete melt / open water
      { val: 25, color: "#7dd3fc" },   // Slush / highly fractured
      { val: 50, color: "#bae6fd" },   // Partial ice
      { val: 75, color: "#e0f2fe" },   // Solid sea ice
      { val: 100, color: "#ffffff" }   // Saturated pristine glacier / snow
    ]
  },
  {
    id: "fires",
    name: "Thermal Anomalies (Active Fires)",
    unit: "Hotspots/km²",
    minVal: 0,
    maxVal: 100,
    nasaProductCode: "MODIS_Terra_MCD14DL_Thermal_Active_Fires",
    explanation: "Active thermal hotspots mapped onto the landmasses indicating industrial activities, volcano vents, or biomass burning.",
    colorScale: [
      { val: 0, color: "rgba(0,0,0,0)" }, // Transparent (no fire)
      { val: 20, color: "#eab308" },      // Low alert (yellow)
      { val: 60, color: "#ea580c" },      // High density active (orange-red)
      { val: 100, color: "#ef4444" }      // Out of control burning (crimson)
    ]
  }
];

// Helper to calculate forecasted variables at any latitude/longitude coordinate
// based on Year and SSP Scenario. Generates scientifically plausible grids.
export function evaluateClimateGrid(
  lng: number,
  lat: number,
  year: number,
  scenarioId: "SSP1-2.6" | "SSP2-4.5" | "SSP5-8.5",
  activeLayerId: ClimateLayer["id"]
): number {
  // Normalize year factor [0 to 1] where 1980 is 0 and 2100 is 1
  const t = Math.max(0, Math.min(1, (year - 1980) / (2100 - 1980)));

  // Configure scenario multipliers
  const scenarioMultiplier = scenarioId === "SSP1-2.6" ? 0.3 : scenarioId === "SSP2-4.5" ? 0.6 : 1.1;

  // Base geographical functions
  const isArctic = lat > 65;
  const isAntarctic = lat < -65;
  const isEquator = Math.abs(lat) < 20;

  // Spatial noise based on math waves to provide interesting grid metrics across the globe
  const spatialNoise = Math.sin(lng * Math.PI / 180) * Math.cos(lat * Math.PI / 180) * 0.4 +
                       Math.cos(lng * 2 * Math.PI / 180) * Math.sin(lat * 2 * Math.PI / 180) * 0.2;

  switch (activeLayerId) {
    case "temperature": {
      // Historical rises gradually
      let baseRise = t * 3.8 * scenarioMultiplier;
      if (year < 2026) {
        // Linearly track history (1980: +0.2C, 2026: +1.2C)
        const histRatio = (year - 1980) / (2026 - 1980);
        baseRise = 0.2 + histRatio * 1.0;
      }
      
      // Arctic amplification factor: northern high-lats heat much faster
      const amplification = isArctic ? 2.5 : isAntarctic ? 1.4 : isEquator ? 0.75 : 1.1;
      const anomaly = baseRise * amplification + spatialNoise * 1.5;
      return Math.max(-2.0, Math.min(10.0, anomaly));
    }

    case "co2": {
      // 1980 standard CO2 was 338ppm. Rises with year.
      let baseCO2 = 338;
      if (year < 2026) {
        const histRatio = (year - 1980) / (2026 - 1980);
        baseCO2 = 338 + histRatio * 84; // 422 ppm in 2026
      } else {
        const futRatio = (year - 2026) / (2100 - 2026);
        if (scenarioId === "SSP1-2.6") {
          // Stabilization and descent
          baseCO2 = 422 + futRatio * 40 - Math.pow(futRatio, 2) * 22; // max ~462 then declines
        } else if (scenarioId === "SSP2-4.5") {
          baseCO2 = 422 + futRatio * 178; // 600 ppm by 2100
        } else {
          baseCO2 = 422 + futRatio * 628; // 1050 ppm by 2100
        }
      }

      // High concentrations around industrial longitude bands (North America, East China, Europe)
      const isIndustrialZone = (lat > 25 && lat < 55) && ((lng > -125 && lng < -70) || (lng > 5 && lng < 40) || (lng > 90 && lng < 140));
      const industrialOffset = isIndustrialZone ? (25 + 30 * t) : 5;
      return baseCO2 + industrialOffset + (spatialNoise * 6);
    }

    case "sea-level": {
      // Sea level rises as a function of temperature anomaly integrated over time
      let baseRise = 0;
      if (year < 2026) {
        const histRatio = (year - 1980) / (2026 - 1980);
        baseRise = histRatio * 110; // 110mm in 2026
      } else {
        const futRatio = (year - 2026) / (2100 - 2026);
        const maxRise = scenarioId === "SSP1-2.6" ? 380 : scenarioId === "SSP2-4.5" ? 560 : 920;
        baseRise = 110 + futRatio * (maxRise - 110);
      }

      // Gravitational and tide ocean dynamics variations
      const geographicVulnerability = Math.abs(lat) < 30 ? 1.25 : 0.85;
      const variation = baseRise * geographicVulnerability + spatialNoise * 35;
      return Math.max(0, variation);
    }

    case "precipitation": {
      // "Wet get wetter, dry get drier" paradigm
      const sspFactor = scenarioMultiplier * t * 1.5;
      
      // Regions of severe dryness: Sahel, Southwest USA, Mediterranean, Southern Africa, parts of Australia
      const isDryZone = (lat > 20 && lat < 38 && (lng > -120 && lng < -90)) || // SW USA
                        (lat > 28 && lat < 45 && (lng > -10 && lng < 40)) ||   // Med / Sahara North
                        (lat > -35 && lat < -18 && (lng > 15 && lng < 35)) ||  // South Africa
                        (lat > -35 && lat < -15 && (lng > 113 && lng < 150));   // Australia

      // Equatorial monsoon belts and arctic gets increases
      const isWetZone = isEquator || isArctic || isAntarctic;

      if (isDryZone) {
        return -5 - (25 * sspFactor) + spatialNoise * 5;
      } else if (isWetZone) {
        return 5 + (35 * sspFactor) + spatialNoise * 5;
      } else {
        return spatialNoise * 15;
      }
    }

    case "ice-sheets": {
      // Ice sheet coverage starts dense at poles, and melts as temperature increases
      if (!isArctic && !isAntarctic) return 0;

      let maxIceVal = 95;
      let meltFactor = t * 0.95 * scenarioMultiplier;
      if (year < 2026) {
        const histRatio = (year - 1980) / (2026 - 1980);
        meltFactor = histRatio * 0.25;
      }

      // Arctic melts much faster than Antarctic (land-based ice)
      const regionMeltFactor = isArctic ? 1.0 : 0.45;
      const baseIce = maxIceVal - (meltFactor * regionMeltFactor * 90);
      
      // Scale with physical proximity to pole
      const distanceToPole = isArctic ? (90 - lat) : (90 + lat); // degrees
      const boundaryCoverage = Math.max(0, 100 - (distanceToPole * 4));
      
      const coverage = (baseIce * (boundaryCoverage / 100)) + spatialNoise * 8;
      return Math.max(0, Math.min(100, coverage));
    }

    case "fires": {
      // Fire activity peaks in dry, warm conditions when temperature anomalies are high and precipitation is low
      const tAnomaly = evaluateClimateGrid(lng, lat, year, scenarioId, "temperature");
      const precipAnomaly = evaluateClimateGrid(lng, lat, year, scenarioId, "precipitation");

      // Fire hotspots exist on land only. Avoid oceans.
      // Simple lookup for land masses
      const onLand = Math.abs(spatialNoise) < 0.35 && !isAntarctic;
      if (!onLand) return 0;

      const fireSusceptibility = (tAnomaly * 15) - (precipAnomaly * 0.84);
      const val = Math.max(0, Math.min(100, Math.round(fireSusceptibility + (spatialNoise + 0.5) * 12)));
      return val < 12 ? 0 : val;
    }

    default:
      return 0;
  }
}

// Interactive Mock Datasets for 3D Mapping Projection & Prediction Uploads
export interface UploadedDataset {
  name: string;
  type: "geojson" | "csv" | "netcdf";
  description: string;
  points: {
    lat: number;
    lng: number;
    value: number; // custom parameter (e.g. soil moisture, coastal flooding)
    altitude: number; // physical extrusion scale for 3D bar maps
  }[];
}

export const MOCK_UPLOADED_DATASETS: UploadedDataset[] = [
  {
    name: "GRACE_Satelite_Soil_Moisture_2026.csv",
    type: "csv",
    description: "NASA GRACE Follow-On Liquid Water Equivalent Soil Moisture Anomaly dataset supporting localized agricultural prediction indicators.",
    points: [
      { lat: 38.907, lng: -77.036, value: -12.4, altitude: 45 }, // Washington D.C.
      { lat: 34.052, lng: -118.243, value: -38.2, altitude: 90 }, // Los Angeles (extreme dry)
      { lat: 33.749, lng: -84.388, value: 5.6, altitude: 20 },  // Atlanta
      { lat: 51.507, lng: -0.127, value: -15.1, altitude: 50 },  // London
      { lat: -33.868, lng: 151.209, value: -42.8, altitude: 100 }, // Sydney (extreme drought)
      { lat: -23.550, lng: -46.633, value: 8.8, altitude: 25 },  // Sao Paulo
      { lat: 28.613, lng: 77.209, value: -22.3, altitude: 70 },   // New Delhi
      { lat: 1.352, lng: 103.819, value: 30.5, altitude: 15 },   // Singapore (soaking water mass)
    ]
  },
  {
    name: "Coastal_Vulnerability_Extrusions.geojson",
    type: "geojson",
    description: "NASA sea surface radar altimetry projections, mapping direct physical shoreline displacements integrated with low-elevation coastal layouts.",
    points: [
      { lat: 25.761, lng: -80.191, value: 85, altitude: 85 }, // Miami
      { lat: -6.208, lng: 106.845, value: 120, altitude: 120 }, // Jakarta
      { lat: 31.230, lng: 121.473, value: 95, altitude: 95 }, // Shanghai
      { lat: 22.396, lng: 114.109, value: 75, altitude: 75 }, // Hong Kong
      { lat: 6.524, lng: 3.379, value: 110, altitude: 110 }, // Lagos
      { lat: 30.044, lng: 31.235, value: 65, altitude: 65 },  // Cairo (Nile)
      { lat: 51.924, lng: 4.477, value: 130, altitude: 130 },  // Rotterdam
    ]
  }
];
