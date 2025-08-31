import { ComposableMap, Geographies, Geography, Marker } from "react-simple-maps";

const geoUrl = "https://raw.githubusercontent.com/deldersveld/topojson/master/world-countries.json";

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
  };
  
  return countryCoordinates[country] || null;
};

export function WorldMap({ companies }: WorldMapProps) {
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

  return (
    <div className="w-full h-full">
      <ComposableMap
        projection="geoMercator"
        projectionConfig={{
          scale: 100,
          center: [0, 20],
        }}
        width={800}
        height={400}
      >
        <Geographies geography={geoUrl}>
          {({ geographies }: any) =>
            geographies.map((geo: any) => (
              <Geography
                key={geo.rsmKey}
                geography={geo}
                fill="hsl(var(--muted))"
                stroke="hsl(var(--border))"
                strokeWidth={0.5}
                className="outline-none"
                style={{
                  default: { outline: "none" },
                  hover: { outline: "none", fill: "hsl(var(--muted-foreground))" },
                  pressed: { outline: "none" },
                }}
              />
            ))
          }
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