import { useEffect, useState } from 'react';
import type { Feature, FeatureCollection, MultiPolygon } from 'geojson';
import { feature } from 'topojson-client';
import type { GeometryCollection, Topology } from 'topojson-specification';

export type WorldFeature = Feature<MultiPolygon, null>;

let cached: WorldFeature[] | undefined;
let loading: Promise<WorldFeature[]> | undefined;

/** The world map is only needed after the first answer, so it is loaded separately. */
export function loadWorld(): Promise<WorldFeature[]> {
  loading ??= import('../data/world.json').then(
    (module) => {
      const topology = module.default as unknown as Topology<{ countries: GeometryCollection }>;
      const collection = feature(topology, topology.objects.countries) as FeatureCollection;
      cached = collection.features as WorldFeature[];
      return cached;
    },
    (error: unknown) => {
      loading = undefined; // Try again next time.
      throw error;
    },
  );
  return loading;
}

export function useWorld(): WorldFeature[] | undefined {
  const [world, setWorld] = useState(cached);
  useEffect(() => {
    if (world) return;
    let live = true;
    loadWorld().then(
      (loaded) => live && setWorld(loaded),
      () => undefined, // The outline is still shown without its surroundings.
    );
    return () => {
      live = false;
    };
  }, [world]);
  return world;
}
