export const COLOR = {
  title: '#c084fc',
  border: '#7c3aed',
  active: '#f3e8ff',
  dim: '#6b7280',
  muted: '#4b5563',
  fresh: '#6b7280',
  alive: '#10b981',
  dead: '#ef4444',
  yellow: '#dbe273',
};

/** One-line version for short terminals. */
export const BANNER_COMPACT = 'LUNA';

export const TAGLINE = 'persistent terminal sessions';

export const HELP_FULL =
  '↑↓ nav · 1–9 jump · ↵ open · a add · g group · r rename · m move · x delete · ⌃D detach · ⌃C quit';

export const HELP_MID =
  '↑↓ · ↵ open · a add · g group · r rename · m move · x del · ⌃C quit';

export const HELP_SHORT = '↑↓ · ↵ · a · g · r · m · x · ⌃C';

export const SPACE_WORDS = [
  'altair', 'antares', 'betelgeuse', 'rigel', 'sirius',
  'vega', 'polaris', 'aldebaran', 'arcturus', 'canopus',

  'apollo', 'artemis', 'odyssey', 'voyager', 'pioneer',
  'hubble', 'kepler', 'cassini', 'sputnik', 'gemini',

  'asterism', 'aphelion', 'perihelion', 'umbra', 'penumbra',
  'zenith', 'nadir', 'equator', 'equinox', 'solstice',

  'ion', 'fusion', 'neutron', 'proton', 'electron',
  'darkmatter', 'antimatter', 'radiance', 'gravitywell', 'magnetar',

  'starborn', 'sunfire', 'skyforge', 'voidcore', 'moonfall',
  'starwave', 'astroflux', 'nightfall', 'sunburst', 'dawnstar',

  'hypernova', 'whiteDwarf', 'reddwarf', 'blueshift', 'redshift',
  'eventhorizon', 'spacetime', 'continuum', 'singularity', 'supercluster',

  'exo', 'cosmosphere', 'starline', 'orbitron', 'lunaris',
  'solaris', 'ecliptica', 'aether', 'astralis', 'galaxia',

  'rocketfuel', 'thruster', 'lander', 'rover', 'shuttle',
  'starliner', 'liftoff', 'telemetry', 'dockyard', 'mission',

  'constellation', 'milkyway', 'andromeda', 'centauri', 'orionis',
  'nebular', 'starfield', 'interstellar', 'deepvoid', 'supermoon',

  'astrobyte', 'cyberspace', 'quantum', 'tachyon', 'nanostar',
  'cryostasis', 'megastructure', 'dysonsphere', 'terraform', 'wormgate',
];

export const PREVIEW_BUFFER = 5000;
export const REFRESH_INTERVAL_MS = 1000;

/** Layout constants. */
export const LAYOUT = {
  outerPad: 1,
  panelGap: 2,
  cardHeight: 7,
  minListRows: 2,
  /** below this terminal height the big wordmark is swapped for one line */
  bigBannerMinRows: 21,
  /** below this terminal width the side panel is dropped */
  sidePanelMinCols: 64,
  /** left pane share of the content width */
  listShare: 0.52,
};
