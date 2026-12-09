# KREASI PAI — Interactive Islamic Learning Hub (SPEC)

Islamic elementary school (Madrasah Ibtidaiyah) learning app. UI is Bahasa Indonesia only, light theme by default with a dark toggle.
Fonts: Plus Jakarta Sans (headings), DM Sans (body), Amiri (Arabic).

## Routes
- `/` Bento home: Papan Juara Kelas (top 5 per game mode, GET /api/leaderboard), live stats (Total Materi Aktif = verses+angels, Total Sesi Bermain = score count, Rata-rata Skor), module launchers, recent activity
- `/roda-ayat` (`?tab=susun`) Module 1 (with a **Mode Proyektor Kelas** button: full-viewport overlay + browser fullscreen, Arabic text 44-54px, larger wheel, exit via Keluar Proyektor or Esc): spin the SVG wheel, then pick the matching verse from 4 cards (with a "Lihat Arti" hint), or order the 8 verses in Susun Urutan
- `/arena-malaikat` (`?tab=kelompok`) Module 2: solo card matching with combos, or the 3-student turn-based mode (match: S1+1, S2+1; mismatch: S1+1, S2+0). Group mode auto-saves the score when the game ends.
- `/mode-guru` Teacher console, unlocked with PIN **1234**. The PIN is checked SERVER-SIDE through POST /api/auth/pin-login, which sets the httpOnly cookie `kpai_teacher` (8h session in `teacher_sessions`, TTL). An IP is locked for 60s after 5 wrong PINs (429). The Keluar button logs out. Tab 1 is CRUD for verses and angels plus Reset ke Data Awal. Tab 2 is Rekap Nilai with search and mode filter, inline edit, delete, and SheetJS .xlsx export (3 sheets).

## API (all under /api)
- GET/POST /verses, PUT/DELETE /verses/{id}
- GET/POST /angels, PUT/DELETE /angels/{id}
- GET /scores?q=&mode=, POST /scores, PUT/DELETE /scores/{id}
- GET /stats, GET /leaderboard, POST /admin/reset (restores the seed banks; scores are kept)
- POST /auth/pin-login {pin}, GET /auth/me -> {is_teacher}, POST /auth/logout
- AUTHZ: every POST/PUT/DELETE on verses and angels, PUT/DELETE on scores, and POST /admin/reset return 401 without the teacher cookie. POST /scores and all GETs are public (students save scores).

## Data (Mongo, string uuid `id`)
- verses {surah_name, verse_number, arabic_text, translation, topic, created_at}
- angels {name, duty, created_at}
- scores {player_name, game_mode, score, accuracy 0-100, correct_count, total_rounds, detail, created_at}

## Seed
Seeded automatically on startup when a collection is empty: 8 Al-Insyirah verses and 10 angels (Jibril, Mikail, Israfil, Izrail, Munkar, Nakir, Raqib, Atid, Malik, Ridwan). Run `python seed.py` to reset the banks.
Game modes: "Roda Ayat — Tebak Ayat", "Roda Ayat — Susun Urutan", "Malaikat — Cocok Kartu", "Malaikat — Kelompok 3 Siswa".
