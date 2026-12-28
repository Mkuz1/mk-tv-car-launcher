#!/bin/bash
# Makes car/assets/map/maplibre.js and rtl.js: MapLibre GL JS 3.6.2 (BSD-3) and mapbox-gl-rtl-text 0.2.3 (BSD-2),
# rewritten for old WebViews (Android 9 came with Chrome 66: no globalThis, no Array.flat / flatMap, no postMessage options, WebGL 2 without doubles).
set -euo pipefail
OUT="$(cd "$(dirname "$0")/../../car/assets/map" && pwd)"; T="$(mktemp -d)"; cd "$T"
npm init -y >/dev/null; npm i -s maplibre-gl@3.6.2 @mapbox/mapbox-gl-rtl-text@0.2.3 esbuild@0.24.0
npx esbuild node_modules/maplibre-gl/dist/maplibre-gl.js --target=chrome62 --minify --legal-comments=inline --define:globalThis=self --log-level=warning --outfile=m.js
{ echo 'if(!Array.prototype.flat)Object.defineProperty(Array.prototype,"flat",{configurable:true,writable:true,value:function(){return this.reduce(function(a,b){return a.concat(b)},[])}});if(!Array.prototype.flatMap)Object.defineProperty(Array.prototype,"flatMap",{configurable:true,writable:true,value:function(f){return this.map(f).reduce(function(a,b){return a.concat(b)},[])}});if(!Object.fromEntries)Object.fromEntries=function(e){var o={};for(const p of e)o[p[0]]=p[1];return o};(function(c){if(!c)return;var f=c.prototype.uniformMatrix4fv;c.prototype.uniformMatrix4fv=function(l,t,v){return f.call(this,l,t,v instanceof Float64Array?new Float32Array(v):v)}})(self.WebGL2RenderingContext);'; cat m.js; } > m2.js
sed -i -E 's/,\{transfer:(\w+)\}\)/,\1||[])/g' m2.js # postMessage's older form
! grep -q "{transfer:" m2.js || { echo "transfer is still there"; exit 1; }
grep -c "globalThis" m2.js && { echo "globalThis is still there"; exit 1; } || true
cp m2.js "$OUT/maplibre.js"; cp node_modules/@mapbox/mapbox-gl-rtl-text/mapbox-gl-rtl-text.min.js "$OUT/rtl.js"
cat node_modules/maplibre-gl/LICENSE.txt node_modules/@mapbox/mapbox-gl-rtl-text/LICENSE.md > "$OUT/LICENSES.txt"
rm -r "$T"
