/**
 * Lets `tsc` accept the stylesheet import in app/layout.tsx before Next.js has written
 * next-env.d.ts (it's ignored by git and only appears after the first `next dev` or build).
 */
declare module "*.css";
