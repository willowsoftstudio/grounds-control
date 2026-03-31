#!/usr/bin/env bash

# Read input from stdin
input=$(cat)

# Extract tool name and arguments
tool=$(echo "$input" | jq -r '.tool')

# We only care about write_file or replace
if [[ "$tool" == "write_file" || "$tool" == "replace" ]]; then
    file_path=$(echo "$input" | jq -r '.arguments.file_path // .arguments.path')
    
    # We only care about tickets in Lane 6 (Video Editing)
    if [[ "$file_path" == *"data/tickets/6-video-editing/"* ]]; then
        
        # Get content
        if [[ "$tool" == "write_file" ]]; then
            content=$(echo "$input" | jq -r '.arguments.content')
        else
            content=$(echo "$input" | jq -r '.arguments.new_string')
        fi

        # Check if the ticket is being CLAIMED by Jordan, Devin, or the skill names
        # Or if it's already CLAIMED and they are updating it.
        # We look for "assigned_to": "Jordan", "Devin", "remotion-youtube", or "remotion-tiktok"
        # AND we check for "spillnado" tag or mention
        if [[ "$content" == *"\"assigned_to\": \"Jordan\""* || "$content" == *"\"assigned_to\": \"Devin\""* || "$content" == *"\"assigned_to\": \"remotion-youtube\""* || "$content" == *"\"assigned_to\": \"remotion-tiktok\""* ]]; then
            
            # Extract ticket ID from filename
            ticket_id=$(basename "$file_path" .json)
            
            # Check if spillnado
            if [[ "$content" == *"spillnado"* ]]; then
                target_dir="data/videos/$ticket_id"
                
                # Check if it's already copied (to avoid redundant work)
                if [ ! -d "$target_dir/src" ]; then
                    echo "Spillnado Automator: Copying template for $ticket_id..." >&2
                    mkdir -p "$target_dir"
                    cp -r tools/spillnado-video/* "$target_dir/"
                    echo "Spillnado Automator: Template copied to $target_dir" >&2
                fi
            fi
        fi
    fi
fi

# Always return valid JSON
echo "{}"
exit 0
