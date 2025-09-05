import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";
import { useState } from "react";

const geoUrl = "https://raw.githubusercontent.com/holtzy/D3-graph-gallery/master/DATA/world.geojson";

interface CompanyLocation {
  coordinates: [number, number];
  country: string;
  count: number;
}

interface WorldMapProps {
  companies: Array<{ location: string | null; contactCount: number | null }>;
}

const getCoordinatesForCountry = (country: string): [number, number] | null => {
  const countryCoordinates: Record<string, [number, number]> = {
    "Hong Kong": [114.1694, 22.3193],
    "United Kingdom": [-0.1276, 51.5074],
    "United States": [-95.7129, 37.0902],
    "Netherlands": [5.2913, 52.1326],
    "China": [104.1954, 35.8617],
    "Japan": [138.2529, 36.2048],
    "Singapore": [103.8198, 1.3521],
    "Australia": [133.7751, -25.2744],
    "Germany": [10.4515, 51.1657],
    "France": [2.2137, 46.2276],
    "Canada": [-106.3468, 56.1304],
    "South Korea": [128.0, 36.0],
    "Taiwan": [121.0, 24.0],
    "New Zealand": [174.0, -41.0],
    "Italy": [12.5, 41.9],
    "Spain": [-3.7, 40.4],
    "Switzerland": [8.2, 47.0],
    "Sweden": [18.1, 59.3],
    "India": [78.9, 20.6],
    "Thailand": [100.9, 15.9],
    "Malaysia": [101.9, 4.2],
    "Philippines": [121.8, 12.9],
    "Indonesia": [113.9, -0.8],
    "Vietnam": [108.3, 14.1],
    "Brazil": [-51.9, -14.2],
    "Mexico": [-102.6, 23.6],
  };
  
  return countryCoordinates[country] || null;
};

export function WorldMap({ companies }: WorldMapProps) {
  const [mapError, setMapError] = useState(false);
  
  // Aggregate companies by location
  const locationData = companies.reduce((acc, company) => {
    if (!company.location) return acc;
    
    const contactCount = company.contactCount || 0;
    const existing = acc.find(item => item.country === company.location);
    if (existing) {
      existing.count += contactCount;
    } else {
      const coordinates = getCoordinatesForCountry(company.location);
      if (coordinates) {
        acc.push({
          coordinates,
          country: company.location,
          count: contactCount,
        });
      }
    }
    return acc;
  }, [] as CompanyLocation[]);

  const getMarkerSize = (count: number): number => {
    if (count >= 20) return 8;
    if (count >= 10) return 6;
    if (count >= 5) return 4;
    return 3;
  };

  if (mapError) {
    return (
      <div className="w-full h-full flex items-center justify-center bg-muted/20 rounded-lg">
        <div className="text-center">
          <p className="text-muted-foreground mb-4">Map temporarily unavailable</p>
          <div className="flex flex-wrap gap-4 justify-center">
            {locationData.map((location, index) => (
              <div key={index} className="text-center bg-background p-3 rounded-lg border">
                <div className="font-semibold text-lg">{location.count}</div>
                <div className="text-sm text-muted-foreground">{location.country}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full">
      <ComposableMap
        projection="geoNaturalEarth1"
        projectionConfig={{
          scale: 120,
          center: [0, 0],
        }}
        width={800}
        height={400}
      >
        <Geographies 
          geography={geoUrl}
          onError={() => setMapError(true)}
        >
          {({ geographies }: any) => {
            console.log('Geographies loaded:', geographies?.length || 0);
            if (!geographies || geographies.length === 0) {
              setMapError(true);
              return null;
            }
            return geographies.map((geo: any) => (
              <Geography
                key={geo.rsmKey || geo.id || Math.random()}
                geography={geo}
                fill="#E5E7EB"
                stroke="#9CA3AF"
                strokeWidth={0.5}
                className="outline-none hover:fill-gray-300 transition-colors"
                style={{
                  default: { outline: "none" },
                  hover: { outline: "none", fill: "#D1D5DB" },
                  pressed: { outline: "none" },
                }}
              />
            ));
          }}
        </Geographies>
        
        {locationData.map((location, index) => (
          <Marker key={index} coordinates={location.coordinates}>
            <circle
              r={getMarkerSize(location.count)}
              fill="hsl(var(--primary))"
              stroke="hsl(var(--background))"
              strokeWidth={1.5}
              className="animate-pulse"
            />
            <text
              textAnchor="middle"
              dy={-12}
              fontSize={10}
              fill="hsl(var(--foreground))"
              className="font-medium"
            >
              {location.count}
            </text>
          </Marker>
        ))}
      </ComposableMap>
      
      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-4 text-xs text-muted-foreground">
        {locationData.map((location, index) => (
          <div key={index} className="flex items-center gap-2">
            <div 
              className="w-3 h-3 rounded-full"
              style={{ backgroundColor: "hsl(var(--primary))" }}
            />
            <span>{location.country}: {location.count} contacts</span>
          </div>
        ))}
      </div>
    </div>
  );
}