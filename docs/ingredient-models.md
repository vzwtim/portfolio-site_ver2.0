# Hero ingredient models

Downloaded 2026-12-11 from Mint's publicly released CC0 model library.
GLBs include geometry, vertex normals, UVs and embedded PBR textures. The local WebP posters are studio renders of these exact GLBs, used when WebGL2 is unavailable or reduced motion is requested.

| File | Model source | License |
| --- | --- | --- |
| shiitake.glb | https://mint.gg/free-3d-models/shiitake-mushroom | CC0 1.0 Universal |
| carrot.glb | https://mint.gg/free-3d-models/fresh-orange-carrot | CC0 1.0 Universal |
| scallion.glb | https://mint.gg/free-3d-models/green-onion-bunch | CC0 1.0 Universal |
| snow-pea.glb | https://mint.gg/free-3d-models/snow-pea-pods | CC0 1.0 Universal |

License grant covers commercial use, modification and redistribution of meshes and embedded textures. https://creativecommons.org/publicdomain/zero/1.0/

Rendering: MSAA on the default framebuffer, fixed supersampled pixel ratio, mipmapped PBR textures with anisotropic filtering, premultiplied-alpha transparent canvas. No stochastic shader noise, polygon-by-polygon canvas rendering or runtime texture regeneration.

Additional models (same CC0 license, downloaded 2026-12-11):

| File | Model source |
| --- | --- |
| bok-choy.glb | https://mint.gg/free-3d-models/bok-choy |
| napa-cabbage.glb | https://mint.gg/free-3d-models/napa-cabbage |
| boiled-egg.glb | https://mint.gg/free-3d-models/hard-boiled-egg-half |

The egg asset depicts two ordinary boiled egg halves, not a quail egg. Pork, peeled shrimp and wood-ear mushrooms have not been substituted with unrelated assets. The active scene now uses carrot, shiitake, bok choy, napa cabbage and boiled egg, with eight instances.

Motion uses continuous mixed sine paths, per-ingredient speeds, depth drift and a slow full Y-axis rotation. Preview images share the same paths and screen-plane rotation. Native rendering runs at display refresh rate while visible; both renderers stop when off-screen or the page is hidden, and reduced motion stays static. Compact layouts contract the horizontal paths to keep ingredients visible.
