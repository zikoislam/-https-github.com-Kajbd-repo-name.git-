export interface CountryOption {
  code: string;
  name: string;
  lat: number;
  lng: number;
}

export const COUNTRIES: CountryOption[] = [
  { code: "BD", name: "Bangladesh", lat: 23.8103, lng: 90.4125 },
  { code: "US", name: "United States", lat: 40.7128, lng: -74.006 },
  { code: "GB", name: "United Kingdom", lat: 51.5074, lng: -0.1278 },
  { code: "CA", name: "Canada", lat: 43.6532, lng: -79.3832 },
  { code: "AU", name: "Australia", lat: -33.8688, lng: 151.2093 },
  { code: "AE", name: "United Arab Emirates", lat: 25.2048, lng: 55.2708 },
  { code: "SA", name: "Saudi Arabia", lat: 24.7136, lng: 46.6753 },
  { code: "QA", name: "Qatar", lat: 25.2854, lng: 51.531 },
  { code: "MY", name: "Malaysia", lat: 3.139, lng: 101.6869 },
  { code: "SG", name: "Singapore", lat: 1.3521, lng: 103.8198 },
  { code: "IN", name: "India", lat: 28.6139, lng: 77.209 },
  { code: "PK", name: "Pakistan", lat: 24.8607, lng: 67.0011 },
  { code: "DE", name: "Germany", lat: 52.52, lng: 13.405 },
  { code: "FR", name: "France", lat: 48.8566, lng: 2.3522 },
  { code: "IT", name: "Italy", lat: 41.9028, lng: 12.4964 },
  { code: "ES", name: "Spain", lat: 40.4168, lng: -3.7038 },
  { code: "JP", name: "Japan", lat: 35.6762, lng: 139.6503 },
  { code: "KR", name: "South Korea", lat: 37.5665, lng: 126.978 },
];
