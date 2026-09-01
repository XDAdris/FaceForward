# Skydo TikTok Ad

A 9:16 (1080x1920) motion-graphics TikTok ad for Skydo (parental control app), built with Remotion.
22.7 seconds @ 30fps, five scenes: late-night scroll hook → screen-time report → daylight brand reveal →
feature cards → App Store CTA.

## Render

```bash
npm install
npm run render   # outputs out/skydo-tiktok-ad.mp4
```

The render script points at the container's Chromium
(`--browser-executable=/opt/pw-browsers/chromium --chrome-mode=chrome-for-testing`);
drop those flags to let Remotion use its own browser locally.

## Preview / edit

```bash
npm run studio
```

Scene timings, copy, and colors all live in `src/SkydoAd.tsx`.
