export interface CityHub {
  city: string;
  center: { lat: number; lng: number };
  localities: Array<{ name: string; lat: number; lng: number }>;
}

export const INDIAN_CITY_HUBS: CityHub[] = [
  {
    city: "Bengaluru",
    center: { lat: 12.9516, lng: 77.6412 },
    localities: [
      { name: "Indiranagar", lat: 12.9784, lng: 77.6408 },
      { name: "HSR Layout", lat: 12.9121, lng: 77.6446 },
      { name: "Koramangala", lat: 12.9352, lng: 77.6245 },
      { name: "Bellandur", lat: 12.9255, lng: 77.6762 },
      { name: "Whitefield", lat: 12.9698, lng: 77.75 },
    ],
  },
  {
    city: "Mumbai",
    center: { lat: 19.076, lng: 72.8777 },
    localities: [
      { name: "Bandra West", lat: 19.0596, lng: 72.8295 },
      { name: "Powai", lat: 19.1176, lng: 72.906 },
      { name: "Andheri West", lat: 19.1363, lng: 72.8277 },
      { name: "Lower Parel", lat: 18.9982, lng: 72.8301 },
    ],
  },
  {
    city: "Delhi NCR",
    center: { lat: 28.5355, lng: 77.25 },
    localities: [
      { name: "Hauz Khas", lat: 28.5494, lng: 77.2001 },
      { name: "CyberHub Gurugram", lat: 28.495, lng: 77.0895 },
      { name: "Sector 62 Noida", lat: 28.6279, lng: 77.3649 },
      { name: "Saket", lat: 28.5245, lng: 77.2066 },
    ],
  },
  {
    city: "Pune",
    center: { lat: 18.56, lng: 73.85 },
    localities: [
      { name: "Koregaon Park", lat: 18.5362, lng: 73.894 },
      { name: "Viman Nagar", lat: 18.5679, lng: 73.9143 },
      { name: "Baner", lat: 18.559, lng: 73.7868 },
      { name: "Hinjewadi", lat: 18.5913, lng: 73.7389 },
    ],
  },
  {
    city: "Hyderabad",
    center: { lat: 17.44, lng: 78.38 },
    localities: [
      { name: "Gachibowli", lat: 17.4401, lng: 78.3489 },
      { name: "Madhapur", lat: 17.4483, lng: 78.3915 },
      { name: "Jubilee Hills", lat: 17.4326, lng: 78.4071 },
      { name: "Kondapur", lat: 17.4622, lng: 78.3568 },
    ],
  },
  {
    city: "Indore",
    center: { lat: 22.7196, lng: 75.8577 },
    localities: [
      { name: "Vijay Nagar", lat: 22.7533, lng: 75.8937 },
      { name: "Palasia", lat: 22.7244, lng: 75.8839 },
      { name: "Bhawarkua", lat: 22.6926, lng: 75.8676 },
    ],
  },
];

/**
 * Haversine distance in kilometers between two coordinates.
 */
export function distanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

/**
 * Resolves coordinates for a city/locality using preset metro hubs when available.
 */
export function resolveCoordinates(
  city?: string | null,
  locality?: string | null
): { lat: number; lng: number } {
  const normCity = (city ?? "").trim().toLowerCase();
  const normLoc = (locality ?? "").trim().toLowerCase();
  const hub = INDIAN_CITY_HUBS.find(
    (h) => h.city.toLowerCase() === normCity
  );
  if (hub) {
    const loc = hub.localities.find(
      (l) => l.name.toLowerCase() === normLoc
    );
    return loc ? { lat: loc.lat, lng: loc.lng } : hub.center;
  }
  return INDIAN_CITY_HUBS[0].center;
}

/**
 * Finds the nearest Indian metro hub and locality to a GPS coordinate.
 */
export function findNearestHubLocation(
  lat: number,
  lng: number
): { city: string; locality: string; distanceKm: number } {
  let best = {
    city: INDIAN_CITY_HUBS[0].city,
    locality: INDIAN_CITY_HUBS[0].localities[0].name,
    distanceKm: Infinity,
  };

  for (const hub of INDIAN_CITY_HUBS) {
    for (const loc of hub.localities) {
      const km = distanceKm(lat, lng, loc.lat, loc.lng);
      if (km < best.distanceKm) {
        best = { city: hub.city, locality: loc.name, distanceKm: km };
      }
    }
  }
  return best;
}

/**
 * Checks whether a candidate matches the user's same city or lies within radiusKm.
 */
export function isSameCityOrNearby(
  anchor: { city: string; lat: number; lng: number },
  candidate: { city: string; lat: number; lng: number },
  radiusKm: number
): { matched: boolean; sameCity: boolean; km: number } {
  const km = distanceKm(anchor.lat, anchor.lng, candidate.lat, candidate.lng);
  const sameCity =
    Boolean(anchor.city.trim()) &&
    Boolean(candidate.city.trim()) &&
    anchor.city.trim().toLowerCase() === candidate.city.trim().toLowerCase();
  return {
    matched: sameCity || km <= radiusKm,
    sameCity,
    km,
  };
}
