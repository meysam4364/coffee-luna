import provinceData from "./data/iran-cities-gpl/provinces.json";
import cityData from "./data/iran-cities-gpl/cities-filtered.json";

export interface Province {
  id: number;
  name: string;
  cities: string[];
}

interface ProvinceRecord {
  id: number;
  name: string;
}

interface CityRecord {
  id: number;
  name: string;
  province_id: number;
}

const sourceProvinces = provinceData as ProvinceRecord[];
const sourceCities = cityData as CityRecord[];

const citiesByProvince = new Map<number, string[]>();

for (const city of sourceCities) {
  const cities = citiesByProvince.get(city.province_id) ?? [];
  cities.push(city.name);
  citiesByProvince.set(city.province_id, cities);
}

export const provinces: Province[] = sourceProvinces.map((province) => ({
  id: province.id,
  name: province.name,
  cities: citiesByProvince.get(province.id) ?? [],
}));

export function isValidIranLocation(
  province: string,
  city: string,
): boolean {
  const selectedProvince = provinces.find((item) => item.name === province);

  return selectedProvince?.cities.includes(city) ?? false;
}