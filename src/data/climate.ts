// Valores climatológicos normales de la AEMET (periodo 1981-2010), copiados tal cual de las fichas
// de cada estación (consultadas el 2026-11-30). Fuente única para la serie /travel/best-season/
// (tabla de cada mes y gráfica del hub): si se actualizan, cambian a la vez en todas las páginas.
// tmax/tmin = media de las máximas/mínimas (°C) · rain = precipitación (mm) · rainDays = días con
// ≥1 mm · sun = horas de sol (null cuando la ficha de la AEMET no da el dato).

export interface MonthClimate {
  tmax: number;
  tmin: number;
  rain: number;
  rainDays: number;
  sun: number | null;
}

export interface CityClimate {
  id: string;
  name: string;
  station: string;
  url: string;
  months: MonthClimate[]; // enero (0) … diciembre (11)
}

const AEMET = 'https://www.aemet.es/es/serviciosclimaticos/datosclimatologicos/valoresclimatologicos';
const m = (tmax: number, tmin: number, rain: number, rainDays: number, sun: number | null): MonthClimate => ({ tmax, tmin, rain, rainDays, sun });

export const CLIMATE_PERIOD = '1981〜2010年';

export const CITIES: CityClimate[] = [
  {
    id: 'madrid', name: 'マドリード', station: 'Madrid, Retiro', url: `${AEMET}?l=3195&k=mad`,
    months: [m(9.8, 2.7, 33, 5.7, 149), m(12.0, 3.7, 34, 5.2, 158), m(16.3, 6.2, 25, 4.1, 211), m(18.2, 7.7, 45, 6.7, 230), m(22.2, 11.3, 50, 7.3, 268), m(28.2, 16.1, 21, 3.4, 315),
      m(32.1, 19.0, 12, 1.7, 355), m(31.3, 18.8, 10, 1.7, 332), m(26.4, 15.4, 22, 3.3, 259), m(19.4, 10.7, 60, 6.9, null), m(13.5, 6.3, 58, 6.5, 144), m(10.0, 3.6, 51, 6.8, 124)],
  },
  {
    id: 'barcelona', name: 'バルセロナ', station: 'Barcelona Aeropuerto', url: `${AEMET}?l=0076&k=cat`,
    months: [m(13.6, 4.7, 37, 3.7, 151), m(14.3, 5.4, 35, 4.0, 163), m(16.1, 7.4, 36, 4.5, 206), m(18.0, 9.4, 40, 5.1, 228), m(21.1, 12.8, 47, 4.7, 250), m(24.9, 16.8, 30, 3.6, 266),
      m(28.0, 19.8, 21, 1.8, 305), m(28.5, 20.2, 62, 4.5, 278), m(26.0, 17.4, 81, 5.2, null), m(22.1, 13.5, 91, 6.3, 182), m(17.3, 8.6, 59, 5.1, 145), m(14.3, 5.7, 40, 4.4, 141)],
  },
  {
    id: 'sevilla', name: 'セビリア', station: 'Sevilla Aeropuerto', url: `${AEMET}?l=5783&k=and`,
    months: [m(16.0, 5.7, 66, 6.1, 183), m(18.1, 7.0, 50, 5.8, 189), m(21.9, 9.2, 36, 4.3, 220), m(23.4, 11.1, 54, 6.1, 238), m(27.2, 14.2, 30, 3.7, 293), m(32.2, 18.0, 10, 1.3, 317),
      m(36.0, 20.3, 2, 0.2, 354), m(35.5, 20.4, 5, 0.5, 328), m(31.7, 18.2, 27, 2.4, 244), m(26.0, 14.4, 68, 6.1, 216), m(20.2, 10.0, 91, 6.4, 181), m(16.6, 7.3, 99, 7.5, 154)],
  },
  {
    id: 'granada', name: 'グラナダ', station: 'Granada Aeropuerto', url: `${AEMET}?l=5530E&k=and`,
    months: [m(13.0, 0.0, 42, 5.6, 168), m(15.4, 1.6, 38, 5.9, 175), m(19.0, 3.8, 32, 4.9, 223), m(20.6, 6.0, 36, 6.2, 234), m(25.0, 9.4, 28, 4.2, 288), m(31.0, 13.6, 11, 1.7, 338),
      m(34.8, 15.7, 2, 0.3, 372), m(34.2, 15.5, 4, 0.6, 340), m(29.4, 12.8, 19, 2.8, 258), m(23.2, 8.7, 40, 5.0, 210), m(17.0, 4.2, 54, 6.8, 163), m(13.4, 1.7, 56, 7.4, 146)],
  },
  {
    id: 'bilbao', name: 'ビルバオ', station: 'Bilbao Aeropuerto', url: `${AEMET}?l=1082&k=pva`,
    months: [m(13.4, 5.1, 120, 12.6, 85), m(14.3, 5.1, 86, 10.6, 97), m(16.5, 6.4, 90, 10.5, 132), m(17.6, 7.6, 107, 12.5, 138), m(20.8, 10.6, 78, 10.5, 169), m(23.4, 13.4, 60, 7.2, 180),
      m(25.4, 15.4, 50, 7.0, 186), m(26.0, 15.7, 76, 7.9, 179), m(24.6, 13.8, 73, 8.3, 160), m(21.4, 11.4, 111, 10.8, 126), m(16.6, 8.1, 147, 12.7, 88), m(13.9, 5.9, 122, 12.3, 78)],
  },
  {
    id: 'tenerife', name: 'テネリフェ', station: 'Sta. Cruz de Tenerife', url: `${AEMET}?l=C449C&k=coo`,
    months: [m(21.0, 15.4, 32, 4.2, 178), m(21.2, 15.3, 35, 3.8, 186), m(22.1, 15.9, 38, 3.8, 221), m(22.7, 16.5, 12, 2.4, 237), m(24.1, 17.8, 4, 0.9, 282), m(26.2, 19.5, 1, 0.2, 306),
      m(28.7, 21.2, 0, 0.0, 337), m(29.0, 21.9, 2, 0.3, 319), m(28.1, 21.7, 7, 0.9, 253), m(26.3, 20.3, 19, 3.1, 222), m(24.1, 18.4, 34, 4.7, 178), m(22.1, 16.6, 43, 5.4, 168)],
  },
];

export const MONTH_NAMES = ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'];
export const MONTH_SLUGS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

// Salida y puesta de sol en Madrid el día 15 de cada mes (hora local; timeanddate.com, dic. 2026 y ene.-nov. 2027).
export const SUN_MADRID: { sunrise: string; sunset: string }[] = [
  { sunrise: '8:36', sunset: '18:12' }, { sunrise: '8:08', sunset: '18:49' }, { sunrise: '7:26', sunset: '19:21' },
  { sunrise: '7:37', sunset: '20:53' }, { sunrise: '6:58', sunset: '21:24' }, { sunrise: '6:44', sunset: '21:46' },
  { sunrise: '6:57', sunset: '21:44' }, { sunrise: '7:25', sunset: '21:12' }, { sunrise: '7:55', sunset: '20:24' },
  { sunrise: '8:25', sunset: '19:35' }, { sunrise: '8:00', sunset: '17:57' }, { sunrise: '8:30', sunset: '17:49' },
];
