import React, { useEffect, useRef, useState, useMemo } from 'react';
import { 
  select, 
  zoom, 
  zoomIdentity, 
  geoMercator, 
  geoPath, 
  max, 
  scaleSequential, 
  interpolateGnBu, 
  ZoomTransform 
} from 'd3';
import { GeoJSON, CountryData } from '../types';
import { MAP_GEOJSON_URL } from '../constants';
import { ZoomIn, ZoomOut, Loader2 } from 'lucide-react';

interface InteractiveMapProps {
  data: CountryData[];
  onSelectCountry: (country: CountryData | null) => void;
  selectedCountryId: string | null;
}

const InteractiveMap: React.FC<InteractiveMapProps> = ({ data, onSelectCountry, selectedCountryId }) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [geoJson, setGeoJson] = useState<GeoJSON | null>(null);
  const [loading, setLoading] = useState(true);
  const [transform, setTransform] = useState<ZoomTransform>(zoomIdentity);

  // Load GeoJSON
  useEffect(() => {
    const fetchGeo = async () => {
      try {
        const res = await fetch(MAP_GEOJSON_URL);
        const json = await res.json();
        setGeoJson(json);
        setLoading(false);
      } catch (err) {
        console.error("Failed to load map data", err);
        setLoading(false);
      }
    };
    fetchGeo();
  }, []);

  // Data Map for O(1) lookup
  const dataMap = useMemo(() => {
    const map = new Map<string, CountryData>();
    data.forEach(d => map.set(d.id, d));
    return map;
  }, [data]);

  // Color Scale
  const colorScale = useMemo(() => {
    const maxGdp = max(data, d => d.gdp) || 1000;
    return scaleSequential(interpolateGnBu) // Green-Blue scale looks professional
      .domain([0, Math.log(maxGdp)]); // Log scale for better differentiation
  }, [data]);

  // Draw Map
  useEffect(() => {
    if (!geoJson || !svgRef.current || !wrapperRef.current) return;

    const svg = select(svgRef.current);
    const { width, height } = wrapperRef.current.getBoundingClientRect();

    // Clear previous
    svg.selectAll("*").remove();

    // Projection
    const projection = geoMercator()
      .scale(width / 6.5) // Adjust scale based on width
      .translate([width / 2, height / 1.5]);

    const pathGenerator = geoPath().projection(projection);

    const g = svg.append("g");

    // Zoom behavior
    const zoomBehavior = zoom<SVGSVGElement, unknown>()
      .scaleExtent([1, 8])
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
        setTransform(event.transform);
      });

    svg.call(zoomBehavior);

    // Render Countries
    g.selectAll("path")
      .data(geoJson.features)
      .join("path")
      .attr("d", (feature: any) => pathGenerator(feature))
      .attr("class", "country-path transition-all duration-300 ease-in-out cursor-pointer")
      .attr("stroke", "#1e293b") // Slate 800
      .attr("stroke-width", 0.5)
      .attr("fill", (feature: any) => {
        const iso = feature.id || feature.properties?.iso_a3;
        const country = dataMap.get(iso);
        if (selectedCountryId && iso === selectedCountryId) return "#f59e0b"; // Amber 500 for selection
        if (country) {
          return colorScale(Math.log(country.gdp));
        }
        return "#334155"; // Slate 700 for no data
      })
      .on("mouseenter", function(event, d: any) {
        select(this)
          .attr("opacity", 0.8)
          .attr("stroke", "#94a3b8")
          .attr("stroke-width", 1);
          
        // Show tooltip (simple implementation via React state elsewhere usually, but direct DOM is faster for d3)
        const iso = d.id || d.properties?.iso_a3;
        const country = dataMap.get(iso);
        const tooltipText = country ? `${country.name}: $${country.gdp.toLocaleString()}B` : (d.properties.name || "未知");
        
        // Add a temporary text label near cursor or bottom left
        const tooltipGroup = svg.append("g").attr("id", "map-tooltip");
        
        // Calculate text width approximation (roughly) for background rect
        const textWidth = tooltipText.length * 14 + 20;

        tooltipGroup.append("rect")
            .attr("x", 10)
            .attr("y", height - 40)
            .attr("width", textWidth)
            .attr("height", 30)
            .attr("rx", 4)
            .attr("fill", "rgba(15, 23, 42, 0.9)");
        
        tooltipGroup.append("text")
            .attr("x", 20)
            .attr("y", height - 20)
            .text(tooltipText)
            .attr("fill", "white")
            .attr("font-size", "14px")
            .attr("font-family", "sans-serif");

      })
      .on("mouseleave", function() {
        select(this)
          .attr("opacity", 1)
          .attr("stroke", "#1e293b")
          .attr("stroke-width", 0.5);
        
        svg.select("#map-tooltip").remove();
      })
      .on("click", (event, d: any) => {
        const iso = d.id || d.properties?.iso_a3;
        const country = dataMap.get(iso);
        onSelectCountry(country || null);
        event.stopPropagation();
      });

      // Background click to deselect
      svg.on("click", (event) => {
          if (event.target === svgRef.current) {
              onSelectCountry(null);
          }
      });

  }, [geoJson, data, selectedCountryId, dataMap, colorScale, onSelectCountry]);

  if (loading) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-400">
        <Loader2 className="animate-spin h-8 w-8 mr-2" />
        <span>正在加载地球数据...</span>
      </div>
    );
  }

  return (
    <div ref={wrapperRef} className="w-full h-full relative overflow-hidden bg-slate-900 rounded-xl border border-slate-800 shadow-2xl">
      <svg ref={svgRef} className="w-full h-full" />
      
      {/* Legend */}
      <div className="absolute bottom-4 right-4 bg-slate-800/90 backdrop-blur p-3 rounded-lg border border-slate-700">
        <div className="text-xs text-slate-400 mb-1">GDP (十亿美元)</div>
        <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">低</span>
            <div className="w-32 h-2 rounded bg-gradient-to-r from-[#334155] via-cyan-700 to-blue-900"></div>
            <span className="text-xs text-white">高</span>
        </div>
      </div>

      <div className="absolute top-4 right-4 flex flex-col gap-2">
        <button className="p-2 bg-slate-800 text-slate-300 hover:bg-slate-700 rounded-lg shadow-lg" title="放大">
          <ZoomIn size={20} />
        </button>
        <button className="p-2 bg-slate-800 text-slate-300 hover:bg-slate-700 rounded-lg shadow-lg" title="缩小">
          <ZoomOut size={20} />
        </button>
      </div>
    </div>
  );
};

export default InteractiveMap;