declare module "react-simple-maps" {
  import type * as React from "react";

  export const ComposableMap: React.FC<{
    children?: React.ReactNode;
    width?: number;
    height?: number;
    projection?: string;
    projectionConfig?: { scale?: number; rotate?: number[] };
    className?: string;
  }>;

  export const Marker: React.FC<{
    coordinates: [number, number];
    children?: React.ReactNode;
    className?: string;
  }>;

  export const Geographies: React.FC<{
    geography: string;
    children: (arg: {
      geographies: Array<{
        rsmKey: string;
        properties: { ISO_A2?: string; ISO_A3?: string; NAME?: string; name?: string };
        id?: string;
      }>;
    }) => React.ReactNode;
  }>;

  export const Geography: React.FC<{
    geography: {
      rsmKey: string;
      properties: Record<string, unknown>;
    };
    fill?: string;
    stroke?: string;
    style?: Record<string, React.CSSProperties>;
  }>;

  export const Graticule: React.FC<{
    stroke?: string;
    strokeWidth?: number;
  }>;
}
