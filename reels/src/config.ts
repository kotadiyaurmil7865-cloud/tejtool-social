export const FPS = 30;
export const W = 1080;
export const H = 1920;
export const DURATION = 525; // ~17.5s, matches voice (16.9s) + tail

export const C = {
  navy: '#0f1424',
  navy2: '#0b0f1c',
  panel: '#121a2f',
  line: '#243550',
  orange: '#ff6a00',
  orange2: '#ff9142',
  text: '#eaf0ff',
  grey: '#9fb0cc',
};

export const FONT =
  "'Nirmala UI','Noto Sans Devanagari','Segoe UI',system-ui,sans-serif";

// scene windows in frames
export const SCENES = {
  a: [0, 108],
  b: [108, 248],
  c: [248, 384],
  d: [384, 525],
};

export const PORTALS = ['Myntra MDirect', 'Ajio', 'Meesho', 'Snapdeal', 'LimeRoad'];

// bottom burned caption lines (text, startFrame, endFrame)
export const CAPTIONS: [string, number, number][] = [
  ['ऑर्डर पैक करने में घंटों?', 0, 108],
  ['बस एक क्लिक — सारे लेबल तैयार', 108, 248],
  ['सब पोर्टल, एक ही जगह', 248, 384],
  ['पैकिंग अब सेकंडों में', 384, 525],
];
