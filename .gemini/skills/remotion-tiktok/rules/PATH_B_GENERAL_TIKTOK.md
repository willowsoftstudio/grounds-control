# General TikTok Video Production (Path B)

## 0. Replacement Variable
- **{ticket_id}**: Replace this with the actual ticket ID (e.g., `T-915362`) in ALL commands.

## 1. Setup Phase (BASH)
Execute these commands to prepare your workspace (using the standard Remotion base):
```bash
# 1. Ensure the destination directory exists
mkdir -p data/videos/{ticket_id}

# 2. Copy the base template (CRITICAL: DO NOT SKIP)
# We use spillnado-video as the project base for all Remotion work.
cp -r tools/spillnado-video/* data/videos/{ticket_id}/

# 3. Enter the project directory
cd data/videos/{ticket_id}/
```

# 2. Data Mapping Phase (CRITICAL)
Before rendering, you **MUST** populate `props.json` with the data from the ticket.

1. **Extract `data.events`** from the ticket JSON.
2. **Identify the composition structure**. If reusing the `spillnado-video` base for a non-spillnado video, you **MUST** ensure the `splashTitle` and `gossipItems` do not contain "spillnado".
3. **Write `props.json`** with the appropriate content from the ticket.

# 3. Implementation Phase (BASH/Manual)
- **Edit/Create Compositions**: Implement the specific video requirements for the ticket.
- **Set Aspect Ratio**: Ensure the composition is set to 1080x1920 (TikTok) in `Root.tsx` or via props.
- **CRITICAL**: Do NOT use the word "spillnado" in your new composition or any filenames.
- **Update `src/Root.tsx`**: Register your new composition name (e.g., `GeneralTikTokVideo`).

## 3. Render Phase (BASH)
Execute these commands from inside `data/videos/{ticket_id}/`:
```bash
# 1. Clean up any existing renders
rm -f out.mp4

# 2. Render your specific composition (NOT Spillnado)
# Note: Replace {CompositionName} with your actual composition name
npx remotion render src/index.ts {CompositionName} out.mp4

# 3. Rename to the FINAL PRODUCTION NAME (MANDATORY)
# Path B format: {ticket_id}-tiktok.mp4
mv out.mp4 {ticket_id}-tiktok.mp4

# 4. Verify existence
ls -l {ticket_id}-tiktok.mp4
```

## 4. Production Cleanup Phase (BASH)
Execute these commands to finalize the ticket directory:
```bash
# 1. Delete all source, config, and node_modules
# (We are in data/videos/{ticket_id}/)
rm -rf src/ public/ scripts/ node_modules/ .gitignore .prettierrc eslint.config.mjs package.json package-lock.json props.json remotion.config.ts tsconfig.json README.md

# 2. Final check: There should only be ONE file in this directory
ls -a
```

## 5. Result Verification
- Final path: `data/videos/{ticket_id}/{ticket_id}-tiktok.mp4`
- **CRITICAL**: Filename MUST NOT contain "spillnado".
