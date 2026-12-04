/** Tipos do que o projeto usa de `free-human-design` (o pacote não traz tipos). */
declare module 'free-human-design' {
  export interface FhdAtivacao {
    body: string;
    gate: number;
    line: number;
    longitude: number;
  }
  export function computeActivations(args: { birthUtc: Date }): {
    personality: FhdAtivacao[];
    design: FhdAtivacao[];
  };
  export function jdUtcFromDate(data: Date): number;
  export function computeHouses(args: {
    jdUT: number;
    lat: number;
    lng: number;
    system?: 'placidus' | 'whole' | 'equal';
  }): {
    system: string;
    cusps: { house: number; longitude: number }[];
    angles?: unknown;
  };
}
