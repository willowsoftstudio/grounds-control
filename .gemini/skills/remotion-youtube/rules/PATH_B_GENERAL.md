# General YouTube Video Production (Path B)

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

1. **Extract `data.research` or `data.events`** from the ticket JSON.
2. **Identify the composition structure**. .
3. **Write `props.json`** with the appropriate content from the ticket.

# 3. Implementation Phase (BASH/Manual)
- **Create** A complete new Video.tsx from the research with new Composition, index, Root, ...etc.

## 3. Render Phase (BASH)
Execute these commands from inside `data/videos/{ticket_id}/`:
```bash
# 1. Clean up any existing renders
rm -f out.mp4

# 2. Render your specific composition (NOT Spillnado)
# Replace {CompositionName} with your actual composition name
npx remotion render src/index.ts {CompositionName} out.mp4

# 3. Rename to the FINAL PRODUCTION NAME (MANDATORY)
# Path B format: {ticket_id}-youtube.mp4
mv out.mp4 {ticket_id}-youtube.mp4

# 4. Verify existence
ls -l {ticket_id}-youtube.mp4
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
- Final path: `data/videos/{ticket_id}/{ticket_id}-youtube.mp4`
