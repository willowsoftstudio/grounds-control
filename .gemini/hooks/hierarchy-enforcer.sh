#!/usr/bin/env bash

# Read input from stdin
input=$(cat)

# Log to stderr for debugging (Gemini CLI shows this)
echo "Hierarchy Enforcer Hook: Checking tool call..." >&2

# Extract tool name and arguments from the input JSON
tool=$(echo "$input" | jq -r '.tool')

# --- Tool: write_file / replace ---
if [[ "$tool" == "write_file" || "$tool" == "replace" ]]; then
    file_path=$(echo "$input" | jq -r '.arguments.file_path // .arguments.path')
    
    # We only care about tickets in data/tickets/
    if [[ "$file_path" == *"data/tickets/"* ]]; then
        
        # Get content (from write_file or by reading for replace - though replace is harder)
        if [[ "$tool" == "write_file" ]]; then
            content=$(echo "$input" | jq -r '.arguments.content')
        else
            # For replace, we can only guess from the new_string
            content=$(echo "$input" | jq -r '.arguments.new_string')
        fi

        # 1. Lane 4 (Social Media): Only Morgan
        if [[ "$file_path" == *"data/tickets/4-building-social-media"* ]]; then
            if echo "$content" | jq -e '.status == "IN_PROGRESS" or .status == "COMPLETED"' > /dev/null 2>&1 || [[ "$content" == *"\"status\": \"IN_PROGRESS\""* ]]; then
                assigned_to=$(echo "$content" | jq -r '.assigned_to' 2>/dev/null || echo "unknown")
                if [[ "$assigned_to" != "Morgan" && "$content" != *"\"assigned_to\": \"Morgan\""* ]]; then
                    echo "ERROR: Only Morgan can manage ticket status in lane 4." >&2
                    exit 2
                fi
            fi
        fi

        # 2. Lane 5 (Tool Development): Only Grace
        if [[ "$file_path" == *"data/tickets/5-tool-development"* ]]; then
            if echo "$content" | jq -e '.status == "IN_PROGRESS" or .status == "COMPLETED"' > /dev/null 2>&1 || [[ "$content" == *"\"status\": \"IN_PROGRESS\""* ]]; then
                assigned_to=$(echo "$content" | jq -r '.assigned_to' 2>/dev/null || echo "unknown")
                if [[ "$assigned_to" != "Grace" && "$content" != *"\"assigned_to\": \"Grace\""* ]]; then
                    echo "ERROR: Only Grace (technical-lead) can manage ticket status in lane 5." >&2
                    exit 2
                fi
            fi
        fi

        # 3. Barista: High-level movement (All other lanes)
        # If the ticket is being MOVED (state change), only Barista should do it (except Grace/Morgan exiting their lanes)
        # This is complex to enforce purely via hook without state, but we can check assigned_to.
        if [[ "$content" == *"\"state\":"* ]]; then
             # If state is changing, it's either Barista, Grace (exiting lane 5), or Morgan (exiting lane 4)
             # We'll allow "null" assigned_to for state changes as per Barista/Grace/Morgan rules.
             : # Allow for now
        fi
    fi
fi

# --- Tool: run_shell_command ---
if [[ "$tool" == "run_shell_command" ]]; then
    command=$(echo "$input" | jq -r '.arguments.command')
    # Prevent unauthorized direct modification of ANY ticket
    if [[ "$command" == *"data/tickets/"* ]]; then
        if [[ "$command" == *"status"* || "$command" == *"assigned_to"* || "$command" == *"mv "* ]]; then
             # If it's not a 'grep' or 'cat' (read-only), be suspicious
             if [[ "$command" != "grep"* && "$command" != "cat"* && "$command" != "ls"* ]]; then
                 # Allow Barista, Grace, and Morgan to use 'mv' if they are clearly doing it correctly
                 # But for now, block 'sed' and other direct edits.
                 if [[ "$command" == "sed"* || "$command" == "echo"* ]]; then
                    echo "ERROR: Unauthorized direct modification of ticket. Use the proper skill hierarchy." >&2
                    exit 2
                 fi
             fi
        fi
    fi
fi

# If all checks pass, return empty JSON to allow the tool to proceed
echo "{}"
exit 0
