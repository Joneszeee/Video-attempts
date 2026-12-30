# engine/vendor

`three.bundle.js`: three.js 0.180.0 and cannon-es 0.20.0 (both MIT licence), bundled for `world3d.js` with
`npm i three@0.180.0 cannon-es@0.20.0 esbuild && npx esbuild entry.js --bundle --minify --format=iife --outfile=three.bundle.js`.
Loaded only by specs with a `world3d` scene.
