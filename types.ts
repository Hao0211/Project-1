export interface CountryData {
  id: string; // ISO3 code
  name: string;
  gdp: number; // In Billions USD
  gdpPerCapita: number;
  growthRate: number; // Percentage
  region: string;
  majorIndustries: string[];
  rank: number;
}

export interface GeoFeature {
  type: "Feature";
  properties: {
    name: string;
    id?: string; // Sometimes ISO3 is here
    iso_a3?: string; // Common key for ISO3
  };
  geometry: any;
}

export interface GeoJSON {
  type: "FeatureCollection";
  features: GeoFeature[];
}

export interface AiInsight {
  summary: string;
  drivers: string[];
  risks: string[];
  outlook: string;
}
