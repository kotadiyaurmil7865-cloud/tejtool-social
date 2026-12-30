import {
  AbsoluteFill,
  Audio,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { C, FONT, PORTALS, CAPTIONS, SCENES } from './config';

// ---------- background ----------
const Background: React.FC = () => {
  const f = useCurrentFrame();
  const drift = interpolate(f, [0, 525], [0, 40]);
  const glow = interpolate(f % 180, [0, 90, 180], [0.1, 0.22, 0.1]);
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(160deg, ${C.navy2} 0%, ${C.navy} 55%, #0d1326 100%)`,
      }}
    >
      {/* subtle grid */}
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${C.line} 1px, transparent 1px), linear-gradient(90deg, ${C.line} 1px, transparent 1px)`,
          backgroundSize: '120px 120px',
          backgroundPosition: `${drift}px ${drift}px`,
          opacity: 0.12,
        }}
      />
      {/* warm glow */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(1100px 700px at 50% 22%, rgba(255,106,0,${glow}), transparent 70%)`,
        }}
      />
    </AbsoluteFill>
  );
};

// ---------- persistent brand bar ----------
const TopBar: React.FC = () => {
  const f = useCurrentFrame();
  const o = interpolate(f, [4, 20], [0, 1], { extrapolateRight: 'clamp' });
  return (
    <div
      style={{
        position: 'absolute',
        top: 70,
        left: 0,
        right: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 22,
        opacity: o,
      }}
    >
      <Img src={staticFile('logo.png')} style={{ width: 96, height: 96, borderRadius: 22 }} />
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        <div
          style={{
            fontFamily: FONT,
            color: C.text,
            fontSize: 48,
            fontWeight: 800,
            letterSpacing: 1,
            lineHeight: 1,
          }}
        >
          TEJ TOOL
        </div>
        <div style={{ fontFamily: FONT, color: C.grey, fontSize: 26, marginTop: 6 }}>
          tejtool.in
        </div>
      </div>
    </div>
  );
};

// fade helper for a scene: fades in first 12f, out last 12f
const sceneOpacity = (f: number, dur: number) =>
  interpolate(f, [0, 12, dur - 12, dur], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

// ---------- Scene A: hook ----------
const SceneA: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = SCENES.a[1] - SCENES.a[0];
  const up = interpolate(f, [0, 22], [60, 0], { extrapolateRight: 'clamp' });
  const s = spring({ frame: f - 10, fps, config: { damping: 9, stiffness: 120 } });
  const shake = Math.sin(f / 2) * interpolate(f, [18, 40], [6, 0], { extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        opacity: sceneOpacity(f, dur),
        transform: `translateY(${up}px)`,
      }}
    >
      <div style={{ textAlign: 'center', fontFamily: FONT, padding: '0 80px' }}>
        <div style={{ color: C.text, fontSize: 70, fontWeight: 700, lineHeight: 1.25 }}>
          ऑर्डर पैक करने में
        </div>
        <div
          style={{
            color: C.orange,
            fontSize: 150,
            fontWeight: 900,
            lineHeight: 1.1,
            marginTop: 14,
            transform: `scale(${0.6 + s * 0.4}) translateX(${shake}px)`,
          }}
        >
          घंटों?
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Scene B: one click ----------
const SceneB: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = SCENES.b[1] - SCENES.b[0];
  const s = spring({ frame: f - 6, fps, config: { damping: 10, stiffness: 140 } });
  const ring = interpolate(f, [8, 46], [0, 1], { extrapolateRight: 'clamp' });
  const checkO = interpolate(f, [40, 60], [0, 1], { extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill
      style={{ justifyContent: 'center', alignItems: 'center', opacity: sceneOpacity(f, dur) }}
    >
      {/* click ripple */}
      <div
        style={{
          position: 'absolute',
          width: 520,
          height: 520,
          borderRadius: '50%',
          border: `4px solid ${C.orange}`,
          opacity: (1 - ring) * 0.8,
          transform: `scale(${0.3 + ring * 1.6})`,
        }}
      />
      <div style={{ textAlign: 'center', fontFamily: FONT }}>
        <div style={{ color: C.text, fontSize: 60, fontWeight: 600 }}>बस</div>
        <div
          style={{
            color: C.orange,
            fontSize: 140,
            fontWeight: 900,
            lineHeight: 1.05,
            transform: `scale(${0.5 + s * 0.5})`,
          }}
        >
          एक क्लिक
        </div>
        <div
          style={{
            marginTop: 34,
            color: C.text,
            fontSize: 64,
            fontWeight: 700,
            opacity: checkO,
          }}
        >
          सारे लेबल तैयार&nbsp;
          <span style={{ color: '#38d39f' }}>✓</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- Scene C: portals ----------
const Chip: React.FC<{ label: string; i: number }> = ({ label, i }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const start = 14 + i * 12;
  const s = spring({ frame: f - start, fps, config: { damping: 12, stiffness: 120 } });
  const x = interpolate(s, [0, 1], [160, 0]);
  return (
    <div
      style={{
        opacity: s,
        transform: `translateX(${x}px)`,
        background: C.panel,
        border: `1px solid ${C.line}`,
        borderLeft: `8px solid ${C.orange}`,
        borderRadius: 18,
        padding: '26px 40px',
        marginBottom: 22,
        width: 620,
        display: 'flex',
        alignItems: 'center',
        gap: 20,
        boxShadow: '0 10px 30px rgba(0,0,0,0.35)',
      }}
    >
      <span style={{ color: C.orange, fontSize: 40 }}>✓</span>
      <span style={{ fontFamily: FONT, color: C.text, fontSize: 48, fontWeight: 700 }}>
        {label}
      </span>
    </div>
  );
};

const SceneC: React.FC = () => {
  const f = useCurrentFrame();
  const dur = SCENES.c[1] - SCENES.c[0];
  const tO = interpolate(f, [0, 16], [0, 1], { extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill
      style={{
        justifyContent: 'center',
        alignItems: 'center',
        opacity: sceneOpacity(f, dur),
      }}
    >
      <div
        style={{
          fontFamily: FONT,
          color: C.text,
          fontSize: 64,
          fontWeight: 800,
          marginBottom: 40,
          opacity: tO,
          textAlign: 'center',
        }}
      >
        सब पोर्टल — <span style={{ color: C.orange }}>एक ही जगह</span>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        {PORTALS.map((p, i) => (
          <Chip key={p} label={p} i={i} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

// ---------- Scene D: CTA ----------
const SceneD: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const dur = SCENES.d[1] - SCENES.d[0];
  const s = spring({ frame: f - 4, fps, config: { damping: 11, stiffness: 100 } });
  const tagO = interpolate(f, [24, 42], [0, 1], { extrapolateRight: 'clamp' });
  const btnO = interpolate(f, [44, 62], [0, 1], { extrapolateRight: 'clamp' });
  const pulse = 1 + Math.sin(f / 6) * 0.03;
  return (
    <AbsoluteFill
      style={{ justifyContent: 'center', alignItems: 'center', opacity: sceneOpacity(f, dur) }}
    >
      <div style={{ textAlign: 'center', fontFamily: FONT }}>
        <Img
          src={staticFile('logo.png')}
          style={{
            width: 240,
            height: 240,
            borderRadius: 48,
            transform: `scale(${0.6 + s * 0.4})`,
            boxShadow: '0 20px 60px rgba(255,106,0,0.25)',
          }}
        />
        <div
          style={{
            color: C.text,
            fontSize: 96,
            fontWeight: 900,
            letterSpacing: 2,
            marginTop: 30,
          }}
        >
          TEJ TOOL
        </div>
        <div style={{ color: C.grey, fontSize: 52, fontWeight: 600, marginTop: 10, opacity: tagO }}>
          पैकिंग अब <span style={{ color: C.orange }}>सेकंडों</span> में
        </div>
        <div
          style={{
            display: 'inline-block',
            marginTop: 50,
            background: C.orange,
            color: '#1a1200',
            fontSize: 48,
            fontWeight: 800,
            padding: '26px 60px',
            borderRadius: 60,
            opacity: btnO,
            transform: `scale(${pulse})`,
          }}
        >
          tejtool.in
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- bottom captions ----------
const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const cur = CAPTIONS.find(([, a, b]) => f >= a && f < b);
  if (!cur) return null;
  const [text, a, b] = cur;
  const o = interpolate(f, [a, a + 8, b - 8, b], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <div
      style={{
        position: 'absolute',
        bottom: 190,
        left: 0,
        right: 0,
        display: 'flex',
        justifyContent: 'center',
        opacity: o,
      }}
    >
      <div
        style={{
          fontFamily: FONT,
          color: C.text,
          fontSize: 46,
          fontWeight: 700,
          background: 'rgba(8,12,22,0.78)',
          border: `1px solid ${C.line}`,
          padding: '20px 40px',
          borderRadius: 20,
          maxWidth: 900,
          textAlign: 'center',
        }}
      >
        {text}
      </div>
    </div>
  );
};

// ---------- main ----------
export const Reel: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: C.navy }}>
      <Background />
      <TopBar />
      <Sequence from={SCENES.a[0]} durationInFrames={SCENES.a[1] - SCENES.a[0]}>
        <SceneA />
      </Sequence>
      <Sequence from={SCENES.b[0]} durationInFrames={SCENES.b[1] - SCENES.b[0]}>
        <SceneB />
      </Sequence>
      <Sequence from={SCENES.c[0]} durationInFrames={SCENES.c[1] - SCENES.c[0]}>
        <SceneC />
      </Sequence>
      <Sequence from={SCENES.d[0]} durationInFrames={SCENES.d[1] - SCENES.d[0]}>
        <SceneD />
      </Sequence>
      <Captions />
      <Audio src={staticFile('voice.mp3')} />
    </AbsoluteFill>
  );
};
