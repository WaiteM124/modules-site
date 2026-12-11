-- Migration 0002: seed entry 001.
-- published_at uses the date in the source media filename (2026-12-10).
INSERT INTO entries (
  slug, code, section, title, summary,
  media_url, poster_url, aspect_ratio, instagram_url,
  specs_json, sort_order, published_at
) VALUES (
  'colour-wave-wireframe-study',
  '001',
  'project',
  'Colour Wave / Wireframe Study',
  'MIDI-driven wireframe geometry and GLSL colour wave triggered directly from Ableton Live into TouchDesigner.',
  'https://media.mileswaite.net/social/2026-12-10_miditest12_4_colorwave_30s_v3_closeups_4x5_final.mp4',
  NULL,
  '4:5',
  'https://www.instagram.com/reel/Dgz8ZVsB-Mv/',
  '{"engine":"TouchDesigner 2025","audio_control":"Ableton Live (MIDI/OSC)","format":"1080x1350 · 30 fps · 35s","shader":"GLSL colour wave"}',
  1,
  '2026-12-10T00:00:00.000Z'
)
ON CONFLICT (slug) DO NOTHING;
