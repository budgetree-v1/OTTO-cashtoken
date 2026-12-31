const INDIA_CITY_COORDS: Record<string, [number, number]> = {
  mumbai: [19.076, 72.8777],
  delhi: [28.6139, 77.209],
  "new delhi": [28.6139, 77.209],
  noida: [28.5355, 77.391],
  gurugram: [28.4595, 77.0266],
  gurgaon: [28.4595, 77.0266],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  hyderabad: [17.385, 78.4867],
  chennai: [13.0827, 80.2707],
  madras: [13.0827, 80.2707],
  kolkata: [22.5726, 88.3639],
  calcutta: [22.5726, 88.3639],
  pune: [18.5204, 73.8567],
  ahmedabad: [23.0225, 72.5714],
  jaipur: [26.9124, 75.7873],
  lucknow: [26.8467, 80.9462],
  kanpur: [26.4499, 80.3319],
  nagpur: [21.1458, 79.0882],
  indore: [22.7196, 75.8577],
  bhopal: [23.2599, 77.4126],
  visakhapatnam: [17.6868, 83.2185],
  vizag: [17.6868, 83.2185],
  patna: [25.5941, 85.1376],
  vadodara: [22.3072, 73.1812],
  baroda: [22.3072, 73.1812],
  ghaziabad: [28.6692, 77.4538],
  ludhiana: [30.901, 75.8573],
  agra: [27.1767, 78.0081],
  nashik: [19.9975, 73.7898],
  faridabad: [28.4089, 77.3178],
  meerut: [28.9845, 77.7064],
  rajkot: [22.3039, 70.8022],
  varanasi: [25.3176, 82.9739],
  benares: [25.3176, 82.9739],
  srinagar: [34.0837, 74.7973],
  aurangabad: [19.8762, 75.3433],
  dhanbad: [23.7957, 86.4304],
  amritsar: [31.634, 74.8723],
  allahabad: [25.4358, 81.8463],
  prayagraj: [25.4358, 81.8463],
  ranchi: [23.3441, 85.3096],
  coimbatore: [11.0168, 76.9558],
  jabalpur: [23.1815, 79.9864],
  gwalior: [26.2183, 78.1828],
  vijayawada: [16.5062, 80.648],
  jodhpur: [26.2389, 73.0243],
  madurai: [9.9252, 78.1198],
  raipur: [21.2514, 81.6296],
  kochi: [9.9312, 76.2673],
  cochin: [9.9312, 76.2673],
  chandigarh: [30.7333, 76.7794],
  thiruvananthapuram: [8.5241, 76.9366],
  trivandrum: [8.5241, 76.9366],
  guwahati: [26.1445, 91.7362],
  solapur: [17.6599, 75.9064],
  hubli: [15.3647, 75.124],
  mysore: [12.2958, 76.6394],
  mysuru: [12.2958, 76.6394],
  tiruchirappalli: [10.7905, 78.7047],
  trichy: [10.7905, 78.7047],
  bareilly: [28.367, 79.4304],
  aligarh: [27.8974, 78.088],
  moradabad: [28.8386, 78.7733],
  jalandhar: [31.326, 75.5762],
  bhubaneswar: [20.2961, 85.8245],
  salem: [11.6643, 78.146],
  warangal: [17.9689, 79.5941],
  guntur: [16.3067, 80.4365],
  bhiwandi: [19.2813, 73.0483],
  saharanpur: [29.968, 77.551],
  gorakhpur: [26.7606, 83.3732],
  bikaner: [28.0229, 73.3119],
  amravati: [20.9374, 77.7796],
  jammu: [32.7266, 74.857],
  mangalore: [12.9141, 74.856],
  manganuru: [12.9141, 74.856],
  belgaum: [15.8497, 74.5045],
  belagavi: [15.8497, 74.5045],
  udaipur: [24.5854, 73.7125],
  kolhapur: [16.705, 74.2433],
  ajmer: [26.4499, 74.6399],
  akola: [20.7002, 77.0082],
  gulbarga: [17.3297, 76.8343],
  kalaburagi: [17.3297, 76.8343],
  jamnagar: [22.4707, 70.0577],
  ujjain: [23.1765, 75.7885],
  loni: [28.7515, 77.2905],
  siliguri: [26.7271, 88.3953],
  jhansi: [25.4484, 78.5685],
  nellore: [14.4426, 79.9865],
  dehradun: [30.3165, 78.0322],
  asansol: [23.6739, 86.9524],
  cuttack: [20.4625, 85.883],
  imphal: [24.817, 93.9368],
  shillong: [25.5788, 91.8933],
  panaji: [15.4909, 73.8278],
  goa: [15.2993, 74.124],
  portblair: [11.6234, 92.7265],
  shimla: [31.1048, 77.1734],
  gangtok: [27.3389, 88.6065],
  itanagar: [27.0844, 93.6053],
  kohima: [25.6751, 94.1086],
  aizawl: [23.7271, 92.7176],
  agartala: [23.8315, 91.2868],
};

export const INDIA_CENTER: [number, number] = [20.5937, 78.9629];

export const INDIA_BOUNDS: [[number, number], [number, number]] = [
  [6.5, 68.1],
  [35.5, 97.4],
];

export function resolveCityCoords(city: string): [number, number] | null {
  const normalized = city.toLowerCase().trim().replace(/\s+/g, " ");
  if (!normalized) return null;

  if (INDIA_CITY_COORDS[normalized]) return INDIA_CITY_COORDS[normalized];

  for (const [key, coords] of Object.entries(INDIA_CITY_COORDS)) {
    if (normalized.includes(key) || key.includes(normalized)) return coords;
  }

  return null;
}

export type ScanMapPoint = {
  location: string;
  scans: number;
  lat: number;
  lng: number;
};

export function toScanMapPoints(
  cities: { location: string; scans: number; lat?: number; lon?: number }[]
): ScanMapPoint[] {
  return cities
    .map((city) => {
      const coords: [number, number] | null =
        city.lat != null && city.lon != null
          ? [city.lat, city.lon]
          : resolveCityCoords(city.location);
      if (!coords) return null;
      return {
        location: city.location,
        scans: city.scans,
        lat: coords[0],
        lng: coords[1],
      };
    })
    .filter((p): p is ScanMapPoint => p !== null);
}
