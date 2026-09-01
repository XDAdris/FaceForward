import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {staticFile} from 'remotion';

const fontFamily = 'Inter';
loadFont({
  family: fontFamily,
  url: staticFile('inter-var.woff2'),
  weight: '100 900',
});

export const AD_FPS = 30;

// Scene layout (frames @ 30fps)
const S1 = {from: 0, duration: 85}; // Hook: 1 AM scrolling
const S2 = {from: 85, duration: 145}; // Screen-time report
const S3 = {from: 230, duration: 65}; // Day break: meet Skydo
const CARD_LEN = 62;
const S4 = {from: 295, duration: CARD_LEN * 4}; // Feature cards
const S5 = {from: 543, duration: 145}; // CTA
export const AD_DURATION_IN_FRAMES = S5.from + S5.duration; // 688 ≈ 22.9s

// Night palette (scenes 1-2)
const NIGHT_A = '#0B1026';
const NIGHT_B = '#171F42';
// Day palette (scenes 3-5)
const DAY_A = '#2F7CD0';
const DAY_B = '#7FC0F2';
const SUN = '#FFD166';
const ALARM = '#FF6B6B';
const WHITE = '#FFFFFF';
const NIGHT_MUTED = 'rgba(255,255,255,0.6)';
const DAY_MUTED = 'rgba(255,255,255,0.85)';
const INK = '#123A66';

const DAY_SWITCH = S3.from; // background flips to day when scene 3 starts

const springIn = (frame: number, fps: number, delay = 0) =>
  spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: 24});

const popIn = (frame: number, fps: number, delay = 0) =>
  spring({frame: frame - delay, fps, config: {damping: 12, stiffness: 180, mass: 0.7}});

// Decaying shake used when alarming numbers land
const shake = (frame: number, start: number, amp = 14) => {
  const t = frame - start;
  if (t < 0) return 0;
  return Math.sin(t * 1.9) * amp * Math.exp(-t / 7);
};

const Cloud: React.FC<{w: number; x: number; y: number; drift: number; o?: number}> = ({w, x, y, drift, o = 0.5}) => (
  <div
    style={{
      position: 'absolute',
      width: w,
      height: w * 0.36,
      borderRadius: w,
      left: x + drift,
      top: y,
      background: `rgba(255,255,255,${o})`,
      filter: 'blur(28px)',
    }}
  />
);

const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 90) * 60;
  const isDay = frame >= DAY_SWITCH;

  if (!isDay) {
    return (
      <AbsoluteFill style={{background: `linear-gradient(175deg, ${NIGHT_B} 0%, ${NIGHT_A} 60%, #070B1C 100%)`}}>
        {/* cold phone-screen glow rising from the bottom */}
        <div
          style={{
            position: 'absolute',
            width: 1300,
            height: 1000,
            borderRadius: '50%',
            left: -110 + drift * 0.4,
            bottom: -560,
            background: 'radial-gradient(circle, rgba(120,150,255,0.22) 0%, rgba(120,150,255,0) 65%)',
          }}
        />
        <AbsoluteFill style={{boxShadow: 'inset 0 0 420px rgba(0,0,0,0.55)'}} />
      </AbsoluteFill>
    );
  }

  return (
    <AbsoluteFill style={{background: `linear-gradient(180deg, ${DAY_A} 0%, ${DAY_B} 100%)`}}>
      <Cloud w={620} x={-140} y={260} drift={drift} o={0.4} />
      <Cloud w={480} x={640} y={520} drift={-drift} o={0.32} />
      <Cloud w={560} x={140} y={1450} drift={drift * 0.6} o={0.3} />
      {/* sun glow */}
      <div
        style={{
          position: 'absolute',
          width: 800,
          height: 800,
          borderRadius: '50%',
          right: -300,
          top: -300,
          background: 'radial-gradient(circle, rgba(255,209,102,0.5) 0%, rgba(255,209,102,0) 65%)',
        }}
      />
    </AbsoluteFill>
  );
};

const SceneShell: React.FC<{children: React.ReactNode; fadeOutFrom?: number; fadeOutLen?: number}> = ({
  children,
  fadeOutFrom,
  fadeOutLen = 10,
}) => {
  const frame = useCurrentFrame();
  const opacity =
    fadeOutFrom === undefined
      ? 1
      : interpolate(frame, [fadeOutFrom, fadeOutFrom + fadeOutLen], [1, 0], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
  return (
    <AbsoluteFill
      style={{
        opacity,
        padding: '0 90px',
        justifyContent: 'center',
        alignItems: 'center',
        fontFamily,
        textAlign: 'center',
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

// ---------- Scene 1: Hook ----------
const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const l1 = popIn(frame, fps, 4);
  const l2 = springIn(frame, fps, 24);
  const l3 = springIn(frame, fps, 46);

  return (
    <SceneShell fadeOutFrom={S1.duration - 10}>
      <div
        style={{
          fontSize: 210,
          fontWeight: 900,
          color: WHITE,
          letterSpacing: '-0.03em',
          opacity: Math.min(1, l1),
          transform: `scale(${0.5 + Math.min(1, l1) * 0.5})`,
          textShadow: '0 0 120px rgba(120,150,255,0.45)',
        }}
      >
        1:07 AM
      </div>
      <div
        style={{
          fontSize: 78,
          fontWeight: 800,
          color: WHITE,
          marginTop: 40,
          lineHeight: 1.2,
          opacity: l2,
          transform: `translateY(${(1 - l2) * 60}px)`,
        }}
      >
        Your kid is still
        <br />
        scrolling.
      </div>
      <div
        style={{
          fontSize: 52,
          fontWeight: 600,
          color: NIGHT_MUTED,
          marginTop: 44,
          opacity: l3,
          transform: `translateY(${(1 - l3) * 50}px)`,
        }}
      >
        School starts in 7 hours.
      </div>
    </SceneShell>
  );
};

// ---------- Scene 2: Screen-time report ----------
const Row: React.FC<{label: string; amount: string; delay: number; color?: string; bold?: boolean}> = ({
  label,
  amount,
  delay,
  color = '#D6455A',
  bold,
}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p = springIn(frame, fps, delay);
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        opacity: p,
        transform: `translateX(${(1 - p) * 80}px)`,
        padding: '26px 0',
        borderBottom: bold ? 'none' : '2px solid rgba(10,18,38,0.08)',
      }}
    >
      <span style={{fontSize: 44, fontWeight: bold ? 800 : 500, color: bold ? '#0A1226' : 'rgba(10,18,38,0.65)'}}>
        {label}
      </span>
      <span
        style={{
          fontSize: bold ? 64 : 48,
          fontWeight: bold ? 900 : 700,
          color,
          transform: bold ? `translateX(${shake(frame, delay + 8, 10)}px)` : undefined,
        }}
      >
        {amount}
      </span>
    </div>
  );
};

const Report: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cardIn = springIn(frame, fps, 0);
  const stamp = popIn(frame, fps, 96);

  return (
    <SceneShell fadeOutFrom={S2.duration - 10}>
      <div
        style={{
          width: '100%',
          background: '#F7F8FC',
          borderRadius: 48,
          padding: '64px 56px',
          opacity: cardIn,
          transform: `translateY(${(1 - cardIn) * 220}px)`,
          boxShadow: '0 60px 140px rgba(0,0,0,0.5)',
          position: 'relative',
          textAlign: 'left',
        }}
      >
        <div style={{fontSize: 38, fontWeight: 600, color: 'rgba(10,18,38,0.45)', marginBottom: 8}}>
          Yesterday on their phone
        </div>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 40}}>
          <span style={{fontSize: 56, fontWeight: 800, color: '#0A1226'}}>Screen time</span>
          <span style={{fontSize: 64, fontWeight: 900, color: '#D6455A'}}>7h 48m</span>
        </div>
        <Row label="Short videos" amount="4h 12m" delay={26} />
        <Row label="Games" amount="2h 05m" delay={44} />
        <Row label="Phone pickups" amount="112×" delay={62} />
        <div style={{marginTop: 18}}>
          <Row label="After midnight" amount="1h 03m" delay={84} color="#D6455A" bold />
        </div>

        <div
          style={{
            position: 'absolute',
            top: 40,
            right: 40,
            padding: '18px 34px',
            border: '6px solid #D6455A',
            borderRadius: 18,
            color: '#D6455A',
            fontSize: 40,
            fontWeight: 900,
            letterSpacing: '0.06em',
            transform: `rotate(-12deg) scale(${Math.min(1.15, stamp * 1.15)})`,
            opacity: Math.min(1, stamp),
          }}
        >
          SCHOOL NIGHT
        </div>
      </div>
    </SceneShell>
  );
};

// ---------- Scene 3: Day break / brand reveal ----------
const Reveal: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  // sun-colored flash that opens the daylight half of the ad
  const wipe = spring({frame, fps, config: {damping: 200}, durationInFrames: 18});
  const line = springIn(frame, fps, 10);
  const brand = popIn(frame, fps, 24);
  const underline = springIn(frame, fps, 36);

  return (
    <SceneShell fadeOutFrom={S3.duration - 8}>
      <AbsoluteFill
        style={{
          background: SUN,
          borderRadius: '50%',
          transform: `scale(${(1 - wipe) * 2.4})`,
          opacity: 1 - wipe,
        }}
      />
      <div
        style={{
          fontSize: 66,
          fontWeight: 700,
          color: DAY_MUTED,
          opacity: line,
          transform: `translateY(${(1 - line) * 50}px)`,
          marginBottom: 30,
        }}
      >
        Time to take it back.
      </div>
      <div
        style={{
          fontSize: 220,
          fontWeight: 900,
          color: WHITE,
          letterSpacing: '-0.04em',
          opacity: Math.min(1, brand),
          transform: `scale(${0.5 + Math.min(1, brand) * 0.5})`,
          textShadow: '0 30px 90px rgba(18,58,102,0.35)',
        }}
      >
        Skydo
      </div>
      <div
        style={{
          height: 18,
          width: 470 * underline,
          background: SUN,
          borderRadius: 9,
          marginTop: 12,
          boxShadow: '0 12px 50px rgba(255,209,102,0.6)',
        }}
      />
    </SceneShell>
  );
};

// ---------- Scene 4: Feature cards ----------
const CARDS = [
  {index: '01', title: 'Limits that stick', sub: 'Daily screen-time schedules for every app on their phone.'},
  {index: '02', title: 'Block the junk', sub: 'You pick what’s off-limits. Skydo keeps it that way.'},
  {index: '03', title: 'See their day', sub: 'A clear picture of where the hours actually went.'},
  {index: '04', title: 'Bedtime, back', sub: 'Screens wind down when it’s time to sleep. No arguments.'},
];

const FeatureCard: React.FC<{card: (typeof CARDS)[number]}> = ({card}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = popIn(frame, fps, 0);
  const exit = interpolate(frame, [CARD_LEN - 10, CARD_LEN], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const check = springIn(frame, fps, 10);

  return (
    <SceneShell>
      <div
        style={{
          width: '100%',
          padding: '90px 70px',
          borderRadius: 44,
          background: 'rgba(255,255,255,0.16)',
          border: '2px solid rgba(255,255,255,0.35)',
          boxShadow: '0 40px 110px rgba(18,58,102,0.25)',
          opacity: Math.min(1, enter) * (1 - exit),
          transform: `translateY(${(1 - Math.min(1, enter)) * 300 - exit * 200}px)`,
          textAlign: 'left',
        }}
      >
        <div style={{display: 'flex', alignItems: 'center', gap: 34, marginBottom: 44}}>
          <div
            style={{
              width: 96,
              height: 96,
              borderRadius: '50%',
              background: SUN,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `scale(${check})`,
              boxShadow: '0 16px 60px rgba(255,209,102,0.5)',
            }}
          >
            <svg width="52" height="52" viewBox="0 0 24 24" fill="none">
              <path d="M4 12.5L9.5 18L20 6.5" stroke={INK} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={{fontSize: 52, fontWeight: 800, color: SUN, letterSpacing: '0.12em', textShadow: '0 4px 20px rgba(18,58,102,0.3)'}}>
            {card.index}
          </span>
        </div>
        <div style={{fontSize: 104, fontWeight: 900, color: WHITE, lineHeight: 1.05, letterSpacing: '-0.02em', textShadow: '0 10px 40px rgba(18,58,102,0.25)'}}>
          {card.title}
        </div>
        <div style={{fontSize: 50, fontWeight: 600, color: DAY_MUTED, marginTop: 34, lineHeight: 1.35}}>{card.sub}</div>
      </div>
    </SceneShell>
  );
};

// ---------- Scene 5: CTA ----------
const Cta: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const l1 = springIn(frame, fps, 2);
  const btn = popIn(frame, fps, 20);
  const pulse = 1 + Math.sin(Math.max(0, frame - 32) / 9) * 0.03;
  const sub = springIn(frame, fps, 34);
  const foot = springIn(frame, fps, 48);

  return (
    <SceneShell>
      <div
        style={{
          fontSize: 104,
          fontWeight: 900,
          color: WHITE,
          lineHeight: 1.1,
          letterSpacing: '-0.02em',
          opacity: l1,
          transform: `translateY(${(1 - l1) * 70}px)`,
          textShadow: '0 10px 40px rgba(18,58,102,0.25)',
        }}
      >
        Less scroll.
        <br />
        More <span style={{color: SUN}}>childhood.</span>
      </div>
      <div
        style={{
          marginTop: 80,
          padding: '44px 100px',
          borderRadius: 999,
          background: WHITE,
          color: DAY_A,
          fontSize: 68,
          fontWeight: 900,
          letterSpacing: '-0.01em',
          opacity: Math.min(1, btn),
          transform: `scale(${Math.min(1, btn) * pulse})`,
          boxShadow: '0 30px 100px rgba(18,58,102,0.35)',
        }}
      >
        Get Skydo
      </div>
      <div
        style={{
          marginTop: 70,
          fontSize: 46,
          fontWeight: 700,
          color: DAY_MUTED,
          opacity: sub,
          transform: `translateY(${(1 - sub) * 40}px)`,
        }}
      >
        Free on the App Store
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: 90,
          left: 0,
          right: 0,
          fontSize: 30,
          fontWeight: 600,
          color: 'rgba(255,255,255,0.55)',
          opacity: foot,
        }}
      >
        Skydo · Parental control that keeps the peace
      </div>
    </SceneShell>
  );
};

// ---------- Main ----------
export const SkydoAd: React.FC = () => {
  return (
    <AbsoluteFill>
      <Background />
      <Sequence from={S1.from} durationInFrames={S1.duration}>
        <Hook />
      </Sequence>
      <Sequence from={S2.from} durationInFrames={S2.duration}>
        <Report />
      </Sequence>
      <Sequence from={S3.from} durationInFrames={S3.duration}>
        <Reveal />
      </Sequence>
      {CARDS.map((card, i) => (
        <Sequence key={card.index} from={S4.from + i * CARD_LEN} durationInFrames={CARD_LEN}>
          <FeatureCard card={card} />
        </Sequence>
      ))}
      <Sequence from={S5.from} durationInFrames={S5.duration}>
        <Cta />
      </Sequence>
    </AbsoluteFill>
  );
};
