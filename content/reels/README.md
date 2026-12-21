# Reel library content

One folder per Reel: `reel.json` plus its stills (`cover.jpg`, `01.jpg`...). The folder name is the URL slug (`/reels/<slug>`).
Each folder also has `video.mp4` (the Reel, ~480px wide, CRF 31, faststart). Fields are typed in `src/lib/reels.ts` (`Reel`). `niches` = niches the pattern works for (each should have a matching example in `how.examples`).
Who can see the library: `src/lib/reels-access.ts` (`REELS_OPEN_TO_MEMBERS`, admin only while false).
