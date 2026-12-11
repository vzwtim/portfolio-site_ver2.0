# Hero ingredient models

Base ingredients downloaded 2026-12-11 from Mint's publicly released CC0 model library.
The Mint GLBs include geometry, vertex normals, UVs and embedded PBR textures. The local WebP posters are studio renders of these exact GLBs, used when WebGL2 is unavailable or reduced motion is requested.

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

The egg asset depicts ordinary boiled egg halves. One of its two scene instances was replaced with bamboo shoot; one egg instance remains.

## Additional ingredients and edits

| File | Source | Edits |
| --- | --- | --- |
| pork.glb | https://3d.freegameui.net/en/models/food-meat-kit (CC0) | Extracted PB_Block only, rounded cut edges; preserved its baked PBR textures. |
| peeled-shrimp.glb | Original model created for this site | Continuous curved tailless prawn, rounded ends, shallow segmentation and ivory bands; no plate or garnish. |
| bamboo-shoot.glb | Original model created for this site | Peeled tapered shoot with fine growth rings and three overlapping sheaths. |
| wood-ear.glb | Original model created for this site | Three thickened cupped lobes with irregular curled rims. |

The public Innerscene shrimp platter was evaluated but is **not used** in the delivered scene. The original assets above are real curved meshes with vertex normals; they do not use image planes or substitute primitives. All WebP previews are renders of the actual GLBs. Asset-building source is in scripts/build-ingredient-assets.py.

## Interaction

Ambient movement is limited to about 0.02 scene units (a few pixels) and a slight tilt. There is no continuous full rotation. Hover nudges only the nearest ingredient. Drag uses pointer capture and tracks recent pointer velocity; releasing throws the ingredient with damped inertia, angular momentum and soft viewport rebounds. After settling it slowly returns toward its original position. Links, buttons and the main photograph are excluded from picking. Individual ingredient targets use touch-action:none; the rest of the page retains scrolling. Hidden/off-screen animation pauses. Reduced motion disables ambient animation while retaining deliberate manual interaction. Native 3D meshes and high-resolution fallback previews share exactly the same physics poses.

## Collision paint

Screen-plane capsule proxies follow the ingredient dimensions and rotations. Mass-weighted impulses, contact-point torque and limited friction transfer motion to another ingredient. Physics runs in substeps no longer than 1/120 s to catch fast throws; held items act as kinematic bodies. Motionless overlaps do not cause ambient activity.

A deliberate drag/throw can produce a small ripple and six pigment droplets at an energetic contact. That contact's two ingredient colors expand into soft watercolor washes, scaled by approach speed, and remain for the lifetime of the page. Effects are limited to one per pair per 500 ms, a global 90 ms gap, six expanding washes and eight short bursts. Completed washes are deposited into one fixed-resolution canvas, so older colors stay visible without an ever-growing layer count. The canvas is preserved when the viewport resizes; total pigment-layer opacity is capped for legibility. Hover alone does not paint the background. CSS compositor animations pause off-screen or when the document is hidden; reduced motion deposits stationary color without droplets or expansion. No extra rendering dependency or asset download is required.
