export interface Bounds {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface QuadTreeConfig {
  width: number;
  height: number;
  looseness?: number;
  maxObjects?: number;
  maxDepth?: number;
}

export interface HasBounds {
  x: number;
  y: number;
  w: number;
  h: number;
  [key: string]: unknown;
}
