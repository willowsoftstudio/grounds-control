# Spillnado TikTok Video Production (Path A)

## 0. Replacement Variable
- **{ticket_id}**: Replace this with the actual ticket ID (e.g., `T-915362`) in ALL commands.

## 1. Setup Phase (AUTOMATED)
A project hook automatically prepares your workspace by:
1. Creating `data/videos/{ticket_id}`.
2. Copying `tools/spillnado-video/*` to the target.

**You can proceed directly to Data Mapping.**
If for any reason the directory is missing, you may still run:
```bash
mkdir -p data/videos/{ticket_id} && cp -r tools/spillnado-video/* data/videos/{ticket_id}/
```

# 2. Data Mapping Phase (CRITICAL)
Before rendering, you **MUST** populate `props.json` with the data from the ticket.

1. **Extract Data**: Look in the ticket's `data` object for an array of events (possible under a `research` key). It might be named `top_10_events`, `events`, `findings`, or similar.
2. **Create `props.json`** in `data/videos/{ticket_id}/` with this structure:
```json
{
  "splashTitle": "{ticket_title}",
  "gossipItems": [
    {
      "text": "{title}: {description}",
      "mood": "{mood_selection}"
    }
  ]
}
```
3. **Mood Selection Guide**: For each event, pick the most appropriate mood from the `SpillnadoVideo.tsx` themes:
   - `danger`: Conflict, war, accidents, high risk.
   - `romance`: Relationships, weddings, soft/emotional news.
   - `celebration`: Awards, milestones, festivals, positive news.
   - `mystery`: Unexplained events, deep dives, secrets.
   - `electric`: Tech, digital, high energy, neon vibes.
   - `epic`: Large scale achievements, nature, grand visuals.
   - `magic`: Art, culture, creativity, whimsical.
   - `serious`: Financial news, policy, sober topics, data.
   - `dramatic`: Intense human interest, cliffhangers, shocking reveals.
   - `grand`: Royal, institutional, massive architectural or historical events.

# 3. Implementation Phase (BASH/Manual)
1. **Update `props.json`**: Use the mapping above to write the file.
2. **Choose Audio**: Pick a random song from `src/assets/playlist/` and copy it to `public/assets/audio.wav`.
   ```bash
   # Example command to pick a random song and copy it
   ls src/assets/playlist/*.wav | shuf -n 1 | xargs -I {} cp "{}" public/assets/audio.wav
   ```
3. **Set Aspect Ratio**: Ensure the composition is set to 1080x1920 (TikTok) in `Root.tsx` or via props.
4. **Report Song**: Note the filename of the song you picked for the final report.

## 3. Render Phase (BASH)
Execute these commands from inside `data/videos/{ticket_id}/`:
```bash
# 1. Clean up any existing renders
rm -f out.mp4

# 2. Render the 'Spillnado' composition for TikTok
# Note: Ensure the composition handles the vertical aspect ratio!
npx remotion render src/index.ts Spillnado out.mp4

# 3. Rename to the FINAL PRODUCTION NAME (MANDATORY)
mv out.mp4 {ticket_id}-spillnado-tiktok.mp4

# 4. Verify existence
ls -l {ticket_id}-spillnado-tiktok.mp4
```

## 4. Production Cleanup Phase (BASH)
Execute these commands to finalize the ticket directory:
```bash
# 1. Delete all source, config, and node_modules
# (We are in data/videos/{ticket_id}/)
rm -rf src/ public/ scripts/ node_modules/ .gitignore .prettierrc eslint.config.mjs package.json package-lock.json props.json remotion.config.ts tsconfig.json README.md out/

# 2. Final check: There should only be ONE file in this directory
ls -a
```

## 5. Result Verification
- Final path: `data/videos/{ticket_id}/{ticket_id}-spillnado-tiktok.mp4`
- Move the file to the root of the ticket directory if you aren't already there.

## 6. Completion
- Report back to Rumi in the following JSON structure:
```json
{
  "video_path": "data/videos/{ticket_id}/{ticket_id}-spillnado-tiktok.mp4",
  "song_title": "{original_song_filename}",
  "history": "Devin: Rendered TikTok video to data/videos/{ticket_id}/ using song: {original_song_filename}"
}
```
