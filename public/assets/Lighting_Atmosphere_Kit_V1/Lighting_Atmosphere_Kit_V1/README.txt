LIGHTING & ATMOSPHERE KIT V1
Grid 16 px. PNG RGBA native. Compatible with six station themes.

Layer order: ground shadows and puddles, world, ambient overlay, additive lights, environmental particles, weather, UI.
Ambient: stretch one 16x16 tint to viewport, normal alpha. Day is intentionally transparent. Fade between presets by interpolating color and alpha at runtime. Do not tint UI.
Light: ADD blend, position by anchor_px (headlights have asymmetric anchors), nearest filtering. Use masks/zones to avoid shining through walls.
Weather: repeat seamless weather frames over outdoor areas only, using a mask for roof/interior. Animation fps and frame order are in manifest. Fog is a tiled overlay. Weather sequences are texture animations, not weather simulation.
Ground shadow: draw underneath sprites. Strips can repeat horizontally.
Animation metadata: loop=false for splash. All other sequences loop; move pigeon sprites via your own NPC system.
Preview uses previous Character Animation Kit V2 scene, downscaled to native pixels; effect placement is illustrative. No runtime integration tested. No unique station building textures are included.
