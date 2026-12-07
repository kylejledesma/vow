export const APP_NAME = 'Party of Honor';

export interface PalettePreset {
  key: string;
  label: string;
  accent: string;
  bg: string;
}

export const PALETTE_PRESETS: PalettePreset[] = [
  { key: 'sage', label: 'Sage garden', accent: '#2F5D50', bg: '#FAF8F5' },
  { key: 'dusty-blue', label: 'Dusty blue', accent: '#3F5F7A', bg: '#F6F8FA' },
  { key: 'terracotta', label: 'Terracotta', accent: '#A4533A', bg: '#FBF7F3' },
  { key: 'burgundy', label: 'Burgundy', accent: '#7A2E3F', bg: '#FBF6F6' },
  { key: 'midnight-navy', label: 'Midnight navy', accent: '#1F3250', bg: '#F7F7F5' },
  { key: 'lavender-plum', label: 'Lavender plum', accent: '#5E4B8B', bg: '#F8F7FB' },
];

export const DEFAULT_PALETTE = PALETTE_PRESETS[0];

export const ROLE_PRESETS = [
  {
    key: 'maid-of-honor',
    label: 'Maid of Honor',
    roleTitle: 'Maid of Honor',
    teams: ['Bridesmaids'],
    channels: ['Everyone', 'Bridesmaids', 'Shower planning'],
    isMusicMaster: false,
    isAdmin: false,
  },
  {
    key: 'best-man',
    label: 'Best man',
    roleTitle: 'Best man',
    teams: ['Groomsmen'],
    channels: ['Everyone', 'Groomsmen'],
    isMusicMaster: false,
    isAdmin: false,
  },
  {
    key: 'bridesmaid',
    label: 'Bridesmaid',
    roleTitle: 'Bridesmaid',
    teams: ['Bridesmaids'],
    channels: ['Everyone', 'Bridesmaids', 'Shower planning'],
    isMusicMaster: false,
    isAdmin: false,
  },
  {
    key: 'groomsman',
    label: 'Groomsman',
    roleTitle: 'Groomsman',
    teams: ['Groomsmen'],
    channels: ['Everyone', 'Groomsmen'],
    isMusicMaster: false,
    isAdmin: false,
  },
  {
    key: 'family-helper',
    label: 'Family helper',
    roleTitle: 'Family helper',
    teams: ['Catering & setup'],
    channels: ['Everyone', 'Catering & setup'],
    isMusicMaster: false,
    isAdmin: false,
  },
  {
    key: 'vendor',
    label: 'Vendor',
    roleTitle: 'Vendor',
    teams: [],
    channels: ['Everyone'],
    isMusicMaster: false,
    isAdmin: false,
  },
  {
    key: 'planner',
    label: 'Planner',
    roleTitle: 'Planner',
    teams: [],
    channels: ['Everyone'],
    isMusicMaster: false,
    isAdmin: true,
  },
] as const;

export type RolePresetKey = (typeof ROLE_PRESETS)[number]['key'];
