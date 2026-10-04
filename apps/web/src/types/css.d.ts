// Ambient module declaration for plain (non-module) CSS files.
// Next.js only declares `*.module.css` (see node_modules/next/types/global.d.ts),
// so a side-effect import like `import "./globals.css"` in src/app/layout.tsx
// fails to resolve when `noUncheckedSideEffectImports` is enabled.
declare module "*.css";
