/**
 * Cursor Effects Types
 * 
 * Shared cursor effects interface for queues, custom widgets, wallet displays, and loadouts
 */

export type CursorType = 
  | 'static' // Static snapshot of data at cursor open time
  | 'dynamic' // Reflects all changes (inserts, updates, deletes)
  | 'forward_only' // Traversal only first to last row
  | 'keyset_driven' // Uses predefined keys, sensitive to changes
  | 'fast_forward' // High-performance forward-only, not sensitive to changes
  | 'arrow' // Standard arrow for navigation/selection
  | 'text_pointer' // I-beam for text selection/editing
  | 'hand' // Interactive elements (links, buttons)
  | 'hourglass' // Program busy/waiting
  | 'help' // Arrow with question mark for help
  | 'resize_n' // Resize north
  | 'resize_s' // Resize south
  | 'resize_e' // Resize east
  | 'resize_w' // Resize west
  | 'resize_ne' // Resize northeast
  | 'resize_nw' // Resize northwest
  | 'resize_se' // Resize southeast
  | 'resize_sw' // Resize southwest
  | 'move' // Four-directional arrow for moving
  | 'crosshair' // Plus sign for precise positioning
  | 'pen' // Drawing tool active
  | 'scroll_n' // Scroll north
  | 'scroll_s' // Scroll south
  | 'scroll_e' // Scroll east
  | 'scroll_w' // Scroll west
  | 'scroll_ne' // Scroll northeast
  | 'scroll_nw' // Scroll northwest
  | 'scroll_se' // Scroll southeast
  | 'scroll_sw' // Scroll southwest
  | 'unavailable'; // Circle with line through it

export interface CursorEffect {
  enabled: boolean;
  type?: CursorType;
  color?: string; // Cursor effect color
  intensity?: number; // 0-1, effect intensity
  speed?: number; // Animation speed multiplier
  hoverSpeed?: number; // Speed multiplier on hover (faster)
}

export const DEFAULT_CURSOR_EFFECT: CursorEffect = {
  enabled: false,
  type: 'arrow',
  color: '#0047FF',
  intensity: 0.5,
  speed: 1,
  hoverSpeed: 2, // 2x faster on hover
};

export const CURSOR_TYPE_NAMES: Record<CursorType, string> = {
  static: 'Static Cursor',
  dynamic: 'Dynamic Cursor',
  forward_only: 'Forward-Only Cursor',
  keyset_driven: 'Keyset-Driven Cursor',
  fast_forward: 'FAST_FORWARD Cursor',
  arrow: 'Arrow Cursor',
  text_pointer: 'Text Pointer (I-beam)',
  hand: 'Hand Cursor',
  hourglass: 'Hourglass/Waiting Cursor',
  help: 'Help Cursor',
  resize_n: 'Resize North',
  resize_s: 'Resize South',
  resize_e: 'Resize East',
  resize_w: 'Resize West',
  resize_ne: 'Resize Northeast',
  resize_nw: 'Resize Northwest',
  resize_se: 'Resize Southeast',
  resize_sw: 'Resize Southwest',
  move: 'Move Cursor',
  crosshair: 'Crosshair Cursor',
  pen: 'Pen Cursor',
  scroll_n: 'Scroll North',
  scroll_s: 'Scroll South',
  scroll_e: 'Scroll East',
  scroll_w: 'Scroll West',
  scroll_ne: 'Scroll Northeast',
  scroll_nw: 'Scroll Northwest',
  scroll_se: 'Scroll Southeast',
  scroll_sw: 'Scroll Southwest',
  unavailable: 'Unavailable Pointer',
};

