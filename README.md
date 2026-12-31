# New Year Surprise — Emaan & Shehar (2027)

An interactive 3D New Year friendship surprise website featuring a floating island world, clock tower photo-globe heart explosion, lantern-lit boat and hot air balloon rides, Sunrise Pier airmail letter, cozy campfire, rising sky lanterns, live chat speech bubbles, **You or me?** quiz, **Catch The Stars**, sky heart drawing, 10 Polaroid memories, a virtual movement joystick, and an automatic Canvas 2D fallback for Android mobile browsers without WebGL.

## Run Locally

1. Install Node.js (v18+ recommended).
2. Extract this folder and open a terminal inside it.
3. Install dependencies:
   ```bash
   npm install
   ```
4. Start the development server:
   ```bash
   npm run dev
   ```
5. Open the local URL shown in your terminal (default `http://localhost:3000`).

## Build for Production

```bash
npm run build
```

The production-ready static files will be generated inside the `dist/` folder and can be hosted on Vercel, Netlify, GitHub Pages, or any static host.

## Customize

- **Names, year, letter, quiz questions & default memories**: Edit `src/config/defaults.ts`.
- **Add or replace photos directly in the browser**: Open the **Memories** section and tap **Add Photo** or **Replace Photo**. Changes save locally and sync automatically to the clock tower photo-globe and island frames.
- **Controls**: Drag to orbit, scroll/pinch to zoom, use the bottom-left **joystick** (or `WASD` / Arrow keys) to walk as Emaan or Shehar, and press `H` to hide/show the bottom menu.
