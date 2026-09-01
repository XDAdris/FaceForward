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
const S1 = {from: 0, duration: 80}; // Hook
const S2 = {from: 80, duration: 145}; // Fee statement
const S3 = {from: 225, duration: 65}; // Switch to Skydo
const CARD_LEN = 60;
const S4 = {from: 290, duration: CARD_LEN * 4}; // Benefit cards
const S5 = {from: 530, duration: 150}; // CTA
export const AD_DURATION_IN_FRAMES = S5.from + S5.duration; // 680 = 22.7s

const NAVY = '#0A1226';
const NAVY_2 = '#101C3F';
const GOLD = '#FFC736';
const GREEN = '#2DD283';
const RED = '#FF5C6C';
const WHITE = '#FFFFFF';
const MUTED = 'rgba(255,255,255,0.62)';

const springIn = (frame: number, fps: number, delay = 0) =>
  spring({frame: frame - delay, fps, config: {damping: 200}, durationInFrames: 24});

const popIn = (frame: number, fps: number, delay = 0) =>
  spring({frame: frame - delay, fps, config: {damping: 12, stiffness: 180, mass: 0.7}});

// Decaying shake used when big red numbers land
const shake = (frame: number, start: number, amp = 14) => {
  const t = frame - start;
  if (t < 0) return 0;
  return Math.sin(t * 1.9) * amp * Math.exp(-t / 7);
};

const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const drift = Math.sin(frame / 90) * 60;
  return (
    <AbsoluteFill style={{background: `linear-gradient(175deg, ${NAVY_2} 0%, ${NAVY} 55%, #070D1D 100%)`}}>
      <div
        style={{
          position: 'absolute',
          width: 1100,
          height: 1100,
          borderRadius: '50%',
          left: -420 + drift,
          top: -320,
          background: 'radial-gradient(circle, rgba(51,92,255,0.20) 0%, rgba(51,92,255,0) 65%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 900,
          height: 900,
          borderRadius: '50%',
          right: -380 - drift,
          bottom: -260,
          background: 'radial-gradient(circle, rgba(255,199,54,0.13) 0%, rgba(255,199,54,0) 65%)',
        }}
      />
      <AbsoluteFill style={{boxShadow: 'inset 0 0 420px rgba(0,0,0,0.55)'}} />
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

  const l1 = springIn(frame, fps, 2);
  const num = popIn(frame, fps, 18);
  const l3 = springIn(frame, fps, 34);

  return (
    <SceneShell fadeOutFrom={S1.duration - 10}>
      <div
        style={{
          fontSize: 84,
          fontWeight: 800,
          color: WHITE,
          opacity: l1,
          transform: `translateY(${(1 - l1) * 60}px)`,
          lineHeight: 1.15,
        }}
      >
        Your bank ate
      </div>
      <div
        style={{
          fontSize: 230,
          fontWeight: 900,
          color: RED,
          letterSpacing: '-0.03em',
          margin: '24px 0',
          opacity: Math.min(1, num),
          transform: `scale(${0.4 + Math.min(1, num) * 0.6}) translateX(${shake(frame, 24)}px)`,
          textShadow: '0 30px 80px rgba(255,92,108,0.35)',
        }}
      >
        ₹9,000
      </div>
      <div
        style={{
          fontSize: 62,
          fontWeight: 600,
          color: MUTED,
          opacity: l3,
          transform: `translateY(${(1 - l3) * 50}px)`,
          lineHeight: 1.3,
        }}
      >
        of your last $5,000
        <br />
        international payment.
      </div>
    </SceneShell>
  );
};

// ---------- Scene 2: Fee statement ----------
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

const Statement: React.FC = () => {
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
          Payment received
        </div>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 40}}>
          <span style={{fontSize: 56, fontWeight: 800, color: '#0A1226'}}>Acme Inc, USA</span>
          <span style={{fontSize: 64, fontWeight: 900, color: '#1FA968'}}>$5,000</span>
        </div>
        <Row label="Forex markup (bank rate)" amount="−₹6,300" delay={26} />
        <Row label="Wire + SWIFT charges" amount="−₹1,700" delay={44} />
        <Row label="GST on bank fees" amount="−₹1,000" delay={62} />
        <div style={{marginTop: 18}}>
          <Row label="You lose" amount="₹9,000" delay={84} color="#D6455A" bold />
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
            fontSize: 44,
            fontWeight: 900,
            letterSpacing: '0.08em',
            transform: `rotate(-12deg) scale(${Math.min(1.15, stamp * 1.15)})`,
            opacity: Math.min(1, stamp),
          }}
        >
          HIDDEN FEES
        </div>
      </div>
    </SceneShell>
  );
};

// ---------- Scene 3: Switch ----------
const Switch: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();

  const wipe = spring({frame, fps, config: {damping: 200}, durationInFrames: 18});
  const line = springIn(frame, fps, 10);
  const brand = popIn(frame, fps, 24);
  const underline = springIn(frame, fps, 34);

  return (
    <SceneShell fadeOutFrom={S3.duration - 8}>
      {/* Gold flash wipe that opens the scene */}
      <AbsoluteFill
        style={{
          background: GOLD,
          borderRadius: '50%',
          transform: `scale(${(1 - wipe) * 2.4})`,
          opacity: 1 - wipe,
        }}
      />
      <div
        style={{
          fontSize: 66,
          fontWeight: 600,
          color: MUTED,
          opacity: line,
          transform: `translateY(${(1 - line) * 50}px)`,
          marginBottom: 30,
        }}
      >
        There&rsquo;s a smarter way.
      </div>
      <div
        style={{
          fontSize: 210,
          fontWeight: 900,
          color: WHITE,
          letterSpacing: '-0.04em',
          opacity: Math.min(1, brand),
          transform: `scale(${0.5 + Math.min(1, brand) * 0.5})`,
        }}
      >
        Skydo
      </div>
      <div
        style={{
          height: 18,
          width: 460 * underline,
          background: GOLD,
          borderRadius: 9,
          marginTop: 10,
          boxShadow: '0 12px 50px rgba(255,199,54,0.45)',
        }}
      />
    </SceneShell>
  );
};

// ---------- Scene 4: Benefit cards ----------
const CARDS = [
  {index: '01', title: '0% forex markup', sub: 'The exact rate you see on Google. No spread, no games.'},
  {index: '02', title: 'One flat fee', sub: '$19 up to $2,000 · $29 up to $10,000. That’s it.'},
  {index: '03', title: 'Money in 24 hours', sub: 'Settled straight into your INR account.'},
  {index: '04', title: 'FIRA? Automatic.', sub: 'Compliance docs generated free, every payment.'},
];

const BenefitCard: React.FC<{card: (typeof CARDS)[number]}> = ({card}) => {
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
          background: 'rgba(255,255,255,0.055)',
          border: '2px solid rgba(255,255,255,0.13)',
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
              background: GOLD,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              transform: `scale(${check})`,
              boxShadow: '0 16px 60px rgba(255,199,54,0.35)',
            }}
          >
            {/* check mark */}
            <svg width="52" height="52" viewBox="0 0 24 24" fill="none">
              <path d="M4 12.5L9.5 18L20 6.5" stroke={NAVY} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <span style={{fontSize: 52, fontWeight: 800, color: GOLD, letterSpacing: '0.12em'}}>{card.index}</span>
        </div>
        <div style={{fontSize: 104, fontWeight: 900, color: WHITE, lineHeight: 1.05, letterSpacing: '-0.02em'}}>
          {card.title}
        </div>
        <div style={{fontSize: 50, fontWeight: 500, color: MUTED, marginTop: 34, lineHeight: 1.35}}>{card.sub}</div>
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
        }}
      >
        Get paid like
        <br />a <span style={{color: GOLD}}>business.</span>
      </div>
      <div
        style={{
          marginTop: 80,
          padding: '44px 110px',
          borderRadius: 999,
          background: GOLD,
          color: NAVY,
          fontSize: 76,
          fontWeight: 900,
          letterSpacing: '-0.01em',
          opacity: Math.min(1, btn),
          transform: `scale(${Math.min(1, btn) * pulse})`,
          boxShadow: '0 30px 100px rgba(255,199,54,0.4)',
        }}
      >
        skydo.com
      </div>
      <div
        style={{
          marginTop: 70,
          fontSize: 46,
          fontWeight: 600,
          color: MUTED,
          opacity: sub,
          transform: `translateY(${(1 - sub) * 40}px)`,
        }}
      >
        Zero forex markup · Flat fee · 24-hr settlement
      </div>
      <div
        style={{
          position: 'absolute',
          bottom: 90,
          left: 0,
          right: 0,
          fontSize: 28,
          fontWeight: 500,
          color: 'rgba(255,255,255,0.35)',
          opacity: foot,
        }}
      >
        Figures illustrative · Skydo is RBI-authorised (PA-CB)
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
        <Statement />
      </Sequence>
      <Sequence from={S3.from} durationInFrames={S3.duration}>
        <Switch />
      </Sequence>
      {CARDS.map((card, i) => (
        <Sequence key={card.index} from={S4.from + i * CARD_LEN} durationInFrames={CARD_LEN}>
          <BenefitCard card={card} />
        </Sequence>
      ))}
      <Sequence from={S5.from} durationInFrames={S5.duration}>
        <Cta />
      </Sequence>
    </AbsoluteFill>
  );
};
