declare module 'd3-geo-projection' {
  export function geoStitch<T extends import('geojson').GeoJSON>(object: T): T;
}
