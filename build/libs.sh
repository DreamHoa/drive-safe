#!/bin/bash
# Rebuild site/lib from npm packages. Run from the project root after: npm i three meshoptimizer
set -e; mkdir -p site/lib; B=node_modules/three
for f in core module; do npx esbuild $B/build/three.$f.js --minify --format=esm --legal-comments=inline > site/lib/three.$f.js; done
for f in loaders/GLTFLoader utils/BufferGeometryUtils utils/SkeletonUtils; do n=$(basename $f); npx esbuild $B/examples/jsm/$f.js --minify --format=esm --legal-comments=inline > site/lib/$n.js; done
sed -i -E "s#from\"three\"#from\"./three.module.js\"#g; s#from\"\.\./utils/([A-Za-z]+)\.js\"#from\"./\1.js\"#g" site/lib/{GLTFLoader,BufferGeometryUtils,SkeletonUtils}.js
cp node_modules/meshoptimizer/meshopt_decoder_reference.js site/lib/meshopt_decoder.module.js # plain JS: no WebAssembly needed under the artifact's security policy
