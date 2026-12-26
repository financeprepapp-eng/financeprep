// The tower look: sky, rooms and light. Pure data and functions, no React Native imports.
// Materials (steel, stone, wood) depend on the color theme, see `skin` in palettes.ts.

export type SkyPhase = 'day' | 'evening' | 'night';

export type SkyColors = {
  /** Gradient, top to bottom. */
  stops: readonly [string, string, string];
  /** Far and near row of houses. */
  far: string;
  near: string;
  /** Lit windows in the near row. */
  windows: string;
  /** Text that sits on the upper half of the sky. */
  ink: string;
};

export const SKY: Record<SkyPhase, SkyColors> = {
  day: { stops: ['#6FB7C9', '#CFE6DF', '#FFF0CF'], far: '#A9CDD0', near: '#7FA9B0', windows: '#FFF3D6', ink: '#0B2A31' },
  evening: { stops: ['#17525D', '#E58A74', '#F8C9A0'], far: '#8D6A70', near: '#4A4A58', windows: '#FFD9A0', ink: '#FFFFFF' },
  night: { stops: ['#06151B', '#0F3039', '#1C4D56'], far: '#123640', near: '#0B242C', windows: '#FFC873', ink: '#FFFFFF' },
};

/** The sky follows the learner's own clock. Dark mode always shows the night. */
export function skyPhase(hour: number, dark = false): SkyPhase {
  if (dark || hour < 6 || hour >= 21) return 'night';
  return hour < 17 ? 'day' : 'evening';
}

/** Room walls, one per floor in turn. Dark text (LAMP_INK) is readable on all of them. */
export const WALLS = ['#E8C4B4', '#F6CF8F', '#9FD0C6', '#F2A98F'] as const;

/** Warm light: the current floor, lit windows, the elevator display. */
export const LAMP = '#FFC45C';
export const LAMP_ROOM = '#FFD9A8';
export const LAMP_INK = '#2B1A0B';
/** Elevator display: amber digits on near-black. */
export const DISPLAY_BG = '#2B1A0B';
export const DISPLAY_INK = '#FFCA7A';
/** Desks and plants inside the rooms. */
export const DESK = { front: '#7B4A35', top: '#B06F4E' } as const;
export const PLANT = { leaf: '#3E8C73', pot: '#E0674F' } as const;

/** Deal toys: cast acrylic, one color and shape per unit. */
export const TOY_COLORS = ['#FF5FA2', '#2FC4E8', '#FFB11F', '#5CD6A0', '#A98BFF'] as const;
export const TOY_SHAPES = ['house', 'hex', 'slab', 'gem', 'tower'] as const;
export type ToyShape = (typeof TOY_SHAPES)[number];

/** A unit always gets the same toy, whatever the path or language. */
export function toyFor(unitId: string): { shape: ToyShape; color: string } {
  let h = 7;
  for (const c of unitId) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return { shape: TOY_SHAPES[h % TOY_SHAPES.length], color: TOY_COLORS[Math.floor(h / 5) % TOY_COLORS.length] };
}

/** The crew member who works on a floor. */
export const CREW = ['bix', 'ava', 'kai', 'rio', 'theo', 'nova'] as const;
export type CrewMember = (typeof CREW)[number];
export const crewFor = (floor: number): CrewMember => CREW[((floor % CREW.length) + CREW.length) % CREW.length];
