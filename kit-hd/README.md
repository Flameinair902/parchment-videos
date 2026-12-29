# kit-hd: the full-HD (1080x1920) video kits, from 2026-12-29
Use these instead of the older artifact kits. Copy the whole folder (hd.js and tex/ are siblings of kit3/ and kit/):
  cp -r /home/claude/parchment-videos/kit-hd ~/kit-hd && cd ~/kit-hd/kit3 && npm i && cd ../kit && npm i
- ~/kit-hd/kit3 = cosmic, exploded, lowpoly, data. ~/kit-hd/kit = parchment.
- content.json schemas and commands are unchanged: see kit3/README.md and kit/README.md.
- Ignore their older notes about 720x1280 and code-painted textures only: output is 1080x1920; cosmic uses NASA Blue Marble
  for Earth and GPU-generated surfaces for other bodies; parchment shades land from a real elevation map.
- Still draw and position everything in 720x1280 units; the safe zone rules are unchanged.
- Software rendering takes up to 0.6 s per frame (a 30 s video can take 10 minutes): run render.js with nohup in the
  background and wait for its JSON line, so a command timeout cannot kill it.
- Cosmic `colors` (6 hex values) and `ring` work as before. Exploded `mat` (metal, glass, screen, plastic, matte, rubber, wood) now matters visibly: choose it accurately.
Image sources: Earth and elevation images from the three-globe npm package (NASA imagery).
