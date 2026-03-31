<script lang="ts">
  import { themeState } from '$lib/theme.svelte';

  let { data } = $props();
  let employee = $derived(data.employee);
  let allEmployees = $derived(data.allEmployees);
  let isEditing = $state(false);

  const themes: Record<string, { manager: string; current: string; sub: string }> = {
    classic: { manager: '👤', current: '⭐', sub: '📁' },
    minion: { manager: '🧥', current: '🟡', sub: '🍌' },
    jurassic: { manager: '🦖', current: '🌋', sub: '🦕' },
    coffeehouse: { manager: '☕', current: '🥯', sub: '🥐' }
  };

  let delegates = $state<{ name: string; reason: string }[]>([]);

  $effect(() => {
    delegates = employee.delegates || [];
  });

  // Map of full employee objects for delegates
  let managedEmployees = $derived(
    (employee.delegates || []).map((d: any) => {
      const full = allEmployees.find((e: any) => e.id === d.name);
      return { ...d, ...full };
    })
  );

  // Calculate lineage (ancestors)
  let lineage = $derived.by(() => {
    const list = [];
    let current = employee;
    
    // Simple iterative search for managers. 
    // In a real tree we'd have a 'reports_to' field, but here we can infer from delegates.
    let foundManager = true;
    while (foundManager) {
      const manager = allEmployees.find(e => 
        (e.delegates || []).some((d: any) => d.name === current.id)
      );
      
      if (manager && !list.find(m => m.id === manager.id)) {
        list.unshift(manager);
        current = manager;
      } else {
        foundManager = false;
      }
    }
    return list;
  });

  function addDelegate() {
    delegates = [...delegates, { name: '', reason: '' }];
  }

  function removeDelegate(index: number) {
    delegates = delegates.filter((_: any, i: number) => i !== index);
  }

  const getDinoClass = (name: string, role: string) => {
    const n = (name || '').toLowerCase();
    const r = (role || '').toLowerCase();
    if (n.includes('barista')) return 'dino-trex';
    if (r.includes('manager') || r.includes('lead')) return 'dino-bronto';
    return 'dino-stego';
  };

  const getRoleColor = (role: string) => {
    const r = (role || '').toLowerCase();
    if (r.includes('researcher')) return '#81c784';
    if (r.includes('graphics') || r.includes('image')) return '#90a4ae';
    if (r.includes('market')) return '#e57373';
    if (r.includes('social') || r.includes('content') || r.includes('strategist')) return '#ba68c8';
    if (r.includes('tool') || r.includes('builder') || r.includes('developer')) return '#ffb74d';
    if (r.includes('video') || r.includes('editor')) return '#4db6ac';
    if (r.includes('orchestrator') || r.includes('lead')) return '#ffeb3b';
    if (r.includes('qa') || r.includes('test')) return '#f06292';
    return '#3b82f6';
  };
</script>

<style>
  :global(body) {
    background-color: #0c0c0e;
    color: #e2e2e2;
    font-family: 'Inter', -apple-system, sans-serif;
  }

  /* PIXEL ART STYLES */
  .pixel-preview {
    width: 120px;
    height: 120px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #1a1a1e;
    border-radius: 12px;
    border: 1px solid #2d2d33;
    margin-bottom: 24px;
    image-rendering: pixelated;
    overflow: hidden;
  }

  .sprite {
    width: 8px;
    height: 8px;
    position: relative;
    transform: scale(4); /* Large preview */
  }

  .theme-classic .sprite {
    background: var(--agent-color);
    box-shadow: 
      0 -8px 0 var(--agent-color), -8px -8px 0 var(--agent-color), 8px -8px 0 var(--agent-color),
      -16px -8px 0 var(--agent-color), 16px -8px 0 var(--agent-color),
      0 -16px 0 var(--agent-color), -8px -16px 0 var(--agent-color), 8px -16px 0 var(--agent-color),
      0 -8px 0 #f0f, 8px -8px 0 #f0f, 16px -8px 0 #f0f, 
      -8px 0 0 var(--agent-color), 8px 0 0 var(--agent-color), -16px 0 0 var(--agent-color), 16px 0 0 var(--agent-color),
      0 8px 0 var(--agent-color), -8px 8px 0 var(--agent-color), 8px 8px 0 var(--agent-color),
      0 16px 0 #1a1a2e, -8px 16px 0 #1a1a2e, 8px 16px 0 #1a1a2e,
      0 24px 0 #1a1a2e, -8px 24px 0 #1a1a2e, 8px 24px 0 #1a1a2e,
      -8px 32px 0 #000, 8px 32px 0 #000;
  }

  .theme-minion .sprite {
    background: #fdfd47;
    box-shadow: 
      0 -8px 0 #fdfd47, -8px -8px 0 #fdfd47, 8px -8px 0 #fdfd47,
      -16px -8px 0 #fdfd47, 16px -8px 0 #fdfd47,
      0 -16px 0 #fdfd47, -8px -16px 0 #fdfd47, 8px -16px 0 #fdfd47,
      0 -8px 0 #999, 8px -8px 0 #999, 16px -8px 0 #999,
      8px -8px 0 #fff,
      -8px 0 0 #fdfd47, 8px 0 0 #fdfd47, -16px 0 0 #fdfd47, 16px 0 0 #fdfd47,
      0 8px 0 #fdfd47, -8px 8px 0 #fdfd47, 8px 8px 0 #fdfd47,
      0 16px 0 #23439b, -8px 16px 0 #23439b, 8px 16px 0 #23439b,
      0 24px 0 #23439b, -8px 24px 0 #23439b, 8px 24px 0 #23439b,
      -8px 32px 0 #000, 8px 32px 0 #000;
  }

  /* JURASSIC PIXEL ART */
  .theme-jurassic .sprite {
    background: transparent;
    box-shadow: none;
    transform: scale(5); /* Dinosaurs are even bigger */
  }

  .theme-jurassic .sprite.dino-trex {
    background: #388e3c;
    box-shadow: 
      8px -8px 0 #388e3c, 16px -8px 0 #388e3c, 24px -8px 0 #388e3c,
      24px 0 0 #000, 32px 0 0 #388e3c,
      16px 0 0 #388e3c, 8px 0 0 #388e3c, 0 0 0 #388e3c,
      -8px 8px 0 #388e3c, -16px 16px 0 #388e3c,
      8px 16px 0 #1b5e20, 16px 16px 0 #1b5e20,
      8px 24px 0 #000, 16px 24px 0 #000;
  }

  .theme-jurassic .sprite.dino-bronto {
    background: #1976d2;
    box-shadow: 
      -16px -24px 0 #1976d2, -8px -24px 0 #1976d2,
      -16px -16px 0 #1976d2, -16px -8px 0 #1976d2, -16px 0 0 #1976d2,
      -8px 0 0 #1976d2, 0 0 0 #1976d2, 8px 0 0 #1976d2, 16px 0 0 #1976d2,
      24px 8px 0 #1976d2, 32px 16px 0 #1976d2,
      0 16px 0 #0d47a1, 16px 16px 0 #0d47a1,
      0 24px 0 #000, 16px 24px 0 #000;
  }

  .theme-jurassic .sprite.dino-stego {
    background: #ef6c00;
    box-shadow: 
      -8px -8px 0 #e65100, 0 -8px 0 #e65100, 8px -8px 0 #e65100,
      -16px 0 0 #ef6c00, -8px 0 0 #ef6c00, 0 0 0 #ef6c00, 8px 0 0 #ef6c00, 16px 0 0 #ef6c00,
      24px -8px 0 #ef6c00, 32px 0 0 #000,
      -8px 8px 0 #bf360c, 8px 8px 0 #bf360c,
      -8px 16px 0 #000, 8px 16px 0 #000;
      }

      /* COFFEE HOUSE THEME PIXEL ART */
      .theme-coffeehouse .sprite {
      background: transparent;
      box-shadow: none;
      transform: scale(5);
      }

      /* Barista / Lead: Professional Espresso Machine */
      .theme-coffeehouse .sprite.dino-trex {
      background: #5d4037; /* Machine Body */
      box-shadow: 
      8px 0 0 #5d4037, 16px 0 0 #5d4037, 24px 0 0 #5d4037,
      0 -8px 0 #5d4037, 8px -8px 0 #5d4037, 16px -8px 0 #5d4037, 24px -8px 0 #5d4037,
      0 8px 0 #3e2723, 8px 8px 0 #3e2723, 16px 8px 0 #3e2723, 24px 8px 0 #3e2723,
      -8px 0 0 #212121, /* Portafilter */
      12px -16px 0 #cfd8dc, /* Steam Wand */
      8px 16px 0 #000, 16px 16px 0 #000; /* Feet */
      }

      /* Manager: Large Fancy Latte with Art */
      .theme-coffeehouse .sprite.dino-bronto {
      background: #f5f5f5; /* Cup */
      box-shadow: 
      -8px 0 0 #f5f5f5, -16px 0 0 #f5f5f5,
      -8px 8px 0 #f5f5f5, 0 8px 0 #f5f5f5,
      8px 0 0 #f5f5f5, /* Handle */
      -4px -4px 0 #6d4c41, 4px -4px 0 #6d4c41, 0 -6px 0 #efebe9; /* Heart Latte Art */
      }

      /* Specialist: Standard Coffee Mug */
      .theme-coffeehouse .sprite.dino-stego {
      background: #d32f2f; /* Red Mug */
      box-shadow: 
      8px 0 0 #d32f2f, 16px 0 0 #d32f2f, 
      0 8px 0 #d32f2f, 8px 8px 0 #d32f2f,
      16px 8px 0 #d32f2f,
      24px 4px 0 #d32f2f, /* Handle */
      4px -4px 0 #3e2723, 12px -4px 0 #3e2723; /* Dark Coffee Liquid */
      }

      .theme-coffeehouse.tree-container {
      background: #2b1e16;
      border-color: #5d4037;
      }

      .theme-coffeehouse .node {
      background: #3e2723;
      border-color: #5d4037;
      }

      .theme-coffeehouse .node.current {
      border-color: #d4a373;
      background: rgba(212, 163, 115, 0.1);
      }

      .theme-coffeehouse .node-connector {
      color: #d4a373;
      }

      .theme-coffeehouse .node-name { color: #faedcd; }
      .theme-coffeehouse .node-role { color: #d4a373; }
      .theme-coffeehouse .node-icon { background: #5d4037; }

      .dossier-container {
    max-width: 1000px;
    margin: 40px auto;
    padding: 0 20px;
  }

  .profile-card, .edit-card {
    background: #141417;
    border: 1px solid #2d2d33;
    border-radius: 16px;
    padding: 40px;
    box-shadow: 0 10px 30px rgba(0,0,0,0.4);
  }
  
  .section-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 32px;
    border-bottom: 1px solid #2d2d33;
    padding-bottom: 20px;
  }

  .section-title {
    font-size: 1.5rem;
    font-weight: 700;
    color: #fff;
    margin: 0;
  }

  .field-grid {
    display: grid;
    grid-template-columns: repeat(2, 1fr);
    gap: 32px;
    margin-bottom: 40px;
  }

  .field-full {
    grid-column: span 2;
  }
  
  .label {
    font-size: 0.75rem;
    font-weight: 600;
    color: #888;
    text-transform: uppercase;
    letter-spacing: 1px;
    margin-bottom: 8px;
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .info-icon {
    display: inline-flex;
    justify-content: center;
    align-items: center;
    width: 14px;
    height: 14px;
    background: #333;
    color: #aaa;
    border-radius: 50%;
    font-size: 9px;
    cursor: help;
    position: relative;
  }

  .tooltip {
    visibility: hidden;
    width: 220px;
    background-color: #1a1a1e;
    color: #ccc;
    text-align: left;
    border: 1px solid #333;
    padding: 12px;
    border-radius: 8px;
    position: absolute;
    z-index: 100;
    bottom: 150%;
    left: 50%;
    transform: translateX(-50%);
    opacity: 0;
    transition: all 0.2s;
    font-size: 0.75rem;
    text-transform: none;
    font-weight: normal;
    pointer-events: none;
    line-height: 1.5;
    box-shadow: 0 4px 12px rgba(0,0,0,0.5);
  }

  .info-icon:hover .tooltip {
    visibility: visible;
    opacity: 1;
    bottom: 130%;
  }
  
  .value {
    font-size: 1rem;
    color: #eee;
    padding: 12px;
    background: rgba(255,255,255,0.03);
    border-radius: 8px;
    border: 1px solid rgba(255,255,255,0.05);
  }

  pre.value {
    font-family: 'JetBrains Mono', 'Fira Code', monospace;
    font-size: 0.85rem;
    color: #10b981;
    overflow-x: auto;
  }

  input, textarea, select {
    background: #0c0c0e;
    border: 1px solid #333;
    border-radius: 8px;
    padding: 12px 16px;
    color: #fff;
    width: 100%;
    box-sizing: border-box;
    font-family: inherit;
    font-size: 0.95rem;
    transition: all 0.2s;
  }

  input:focus, textarea:focus, select:focus {
    outline: none;
    border-color: #3b82f6;
    background: #111;
    box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.1);
  }

  textarea {
    min-height: 120px;
    line-height: 1.6;
  }
  
  .back-link {
    color: #888;
    text-decoration: none;
    font-size: 0.9rem;
    display: flex;
    align-items: center;
    gap: 8px;
    margin-bottom: 32px;
    transition: color 0.2s;
  }
  
  .back-link:hover {
    color: #fff;
  }

  .btn {
    padding: 10px 24px;
    border-radius: 8px;
    font-size: 0.9rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
    border: 1px solid #2d2d33;
    background: #1a1a1e;
    color: #fff;
  }

  .btn:hover { background: #252529; border-color: #444; }
  .btn-primary { background: #3b82f6; border-color: #3b82f6; }
  .btn-primary:hover { background: #2563eb; }
  .btn-danger { color: #f87171; border-color: rgba(248, 113, 113, 0.2); }
  .btn-danger:hover { background: rgba(248, 113, 113, 0.1); border-color: #f87171; }

  /* GLOBAL COFFEE HOUSE UI THEME */
  :global(.site-theme-coffeehouse) {
    background-color: #3e2723 !important; /* Deep roasted bean */
    color: #ede0d4 !important; /* Soft cream text */
  }

  :global(.site-theme-coffeehouse) .profile-card,
  :global(.site-theme-coffeehouse) .edit-card,
  :global(.site-theme-coffeehouse) .node,
  :global(.site-theme-coffeehouse) .tree-container,
  :global(.site-theme-coffeehouse) .delegate-card,
  :global(.site-theme-coffeehouse) .pixel-preview {
    background: #4e342e !important;
    border-color: #7f5539 !important;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3) !important;
  }

  :global(.site-theme-coffeehouse) .section-title,
  :global(.site-theme-coffeehouse) h1 {
    color: #e6ccb2 !important;
  }

  :global(.site-theme-coffeehouse) .label { color: #b08968 !important; }
  :global(.site-theme-coffeehouse) .value { background: rgba(0,0,0,0.2) !important; color: #ede0d4 !important; }
  
  :global(.site-theme-coffeehouse) .btn:not(.btn-primary) {
    background: #5d4037 !important;
    border-color: #7f5539 !important;
    color: #ede0d4 !important;
  }

  :global(.site-theme-coffeehouse) input,
  :global(.site-theme-coffeehouse) textarea,
  :global(.site-theme-coffeehouse) select {
    background: #3e2723 !important;
    border-color: #7f5539 !important;
    color: #ede0d4 !important;
  }

  /* ORGANIGRAM HIERARCHY */
  .hierarchy-section {
    margin-bottom: 48px;
  }

  .tree-container {
    display: flex;
    align-items: center;
    gap: 16px;
    padding: 24px;
    background: #111;
    border-radius: 12px;
    border: 1px solid #222;
    overflow-x: auto;
  }

  .node {
    flex-shrink: 0;
    width: 200px;
    padding: 16px;
    background: #1a1a1e;
    border: 1px solid #333;
    border-radius: 10px;
    display: flex;
    align-items: center;
    gap: 12px;
    text-decoration: none;
    transition: all 0.2s;
  }

  .node:hover {
    border-color: #3b82f6;
    transform: translateY(-2px);
    background: #202025;
  }

  .node.current {
    border: 2px solid #3b82f6;
    background: rgba(59, 130, 246, 0.05);
    cursor: default;
  }

  .node.current:hover { transform: none; }

  .node-icon {
    font-size: 1.2rem;
    width: 32px;
    height: 32px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #252529;
    border-radius: 8px;
  }

  .node-meta {
    overflow: hidden;
  }

  .node-name {
    display: block;
    font-weight: 600;
    font-size: 0.85rem;
    color: #fff;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .node-role {
    display: block;
    font-size: 0.7rem;
    color: #666;
    text-transform: uppercase;
    letter-spacing: 0.5px;
  }

  .node-connector {
    color: #333;
    font-size: 1.5rem;
    font-weight: 300;
  }

  .sub-nodes-group {
    display: flex;
    gap: 12px;
    padding: 12px;
    background: rgba(255,255,255,0.02);
    border-radius: 10px;
    border: 1px dashed #333;
  }

  /* THEME OVERRIDES */
  .theme-jurassic .node.current { border-color: #f59e0b; background: rgba(245, 158, 11, 0.05); }
  .theme-jurassic .node-connector { color: #f59e0b; opacity: 0.4; }
  
  .theme-minion .node.current { border-color: #fef08a; background: rgba(254, 240, 138, 0.05); }

  /* EDITING SPECIFIC */
  .delegate-card {
    background: #1a1a1e;
    border: 1px solid #333;
    border-radius: 10px;
    padding: 20px;
    margin-bottom: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    position: relative;
  }

  .btn-remove-delegate {
    position: absolute;
    top: 12px;
    right: 12px;
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: rgba(248, 113, 113, 0.1);
    color: #f87171;
    border: 1px solid rgba(248, 113, 113, 0.2);
    border-radius: 4px;
    cursor: pointer;
  }

  .btn-remove-delegate:hover { background: #f87171; color: #fff; }

  .theme-selector {
    display: flex;
    gap: 8px;
    margin-bottom: 24px;
  }

  .theme-btn {
    padding: 6px 12px;
    font-size: 0.75rem;
    border-radius: 6px;
    background: #1a1a1e;
    border: 1px solid #333;
    color: #888;
    cursor: pointer;
  }

  .theme-btn.active {
    background: #3b82f6;
    border-color: #3b82f6;
    color: #fff;
  }
</style>

<div class="dossier-container site-theme-{themeState.site}">
  <a href="/" class="back-link">
    <span>←</span> Back to Dashboard
  </a>

  <div class="section-header">
    <div>
      <h1 class="section-title">{employee.employee_name || employee.name || employee.id}</h1>
      <p style="margin: 4px 0 0 0; color: #666; font-size: 0.9rem;">Official Personnel Dossier • {employee.id}</p>
    </div>
    <div style="display: flex; gap: 12px;">
      {#if !isEditing}
        <button class="btn" onclick={() => isEditing = true}>Edit Profile</button>
      {/if}
    </div>
  </div>

  {#if !isEditing}
    <div class="hierarchy-section theme-{themeState.employee}">
      <div class="tree-container">
        {#each lineage as manager}
          <a href={`/employees/${manager.id}`} class="node">
            <span class="node-icon">{themes[themeState.employee].manager}</span>
            <div class="node-meta">
              <span class="node-name">{manager.name || manager.employee_name || manager.id}</span>
              <span class="node-role">{manager.role || 'Manager'}</span>
            </div>
          </a>
          <div class="node-connector">➔</div>
        {/each}

        <div class="node current">
          <span class="node-icon">{themes[themeState.employee].current}</span>
          <div class="node-meta">
            <span class="node-name">{employee.employee_name || employee.name || employee.id}</span>
            <span class="node-role">{employee.role}</span>
          </div>
        </div>

        {#if managedEmployees.length > 0}
          <div class="node-connector">➔</div>
          <div class="sub-nodes-group">
            {#each managedEmployees as managed}
              <a href={`/employees/${managed.id || managed.name}`} class="node" style="width: 180px;">
                <span class="node-icon">{themes[themeState.employee].sub}</span>
                <div class="node-meta">
                  <span class="node-name">{managed.name || managed.employee_name || managed.id}</span>
                  <span class="node-role">{managed.role || 'Specialist'}</span>
                </div>
              </a>
            {/each}
          </div>
        {/if}
      </div>
    </div>

    <div class="profile-card">
      <div class="pixel-preview theme-{themeState.employee}" style="--agent-color: {getRoleColor(employee.role)};">
        <div class="sprite {getDinoClass(employee.employee_name || employee.name, employee.role)}"></div>
      </div>
      <div class="field-grid">
        <div class="field">
          <span class="label">Primary Designation <span class="info-icon">?<span class="tooltip">Standard operational title.</span></span></span>
          <div class="value">{employee.role}</div>
        </div>
        <div class="field">
          <span class="label">Operational Status <span class="info-icon">?<span class="tooltip">Current availability in the office.</span></span></span>
          <div class="value" style="display: flex; align-items: center; gap: 8px;">
            <div style="width: 8px; height: 8px; border-radius: 50%; background: {employee.status === 'busy' ? '#fbbf24' : '#10b981'}"></div>
            {employee.status}
          </div>
        </div>
        
        <div class="field-full">
          <span class="label">Professional Summary <span class="info-icon">?<span class="tooltip">Core responsibilities and objectives.</span></span></span>
          <div class="value" style="line-height: 1.6; color: #aaa;">{employee.description || 'No description provided.'}</div>
        </div>

        <div class="field">
          <span class="label">Current Assignment <span class="info-icon">?<span class="tooltip">Active ticket ID.</span></span></span>
          <div class="value" style="color: #3b82f6; font-weight: 500;">{employee.current_ticket || 'Idle'}</div>
        </div>
        
        <div class="field">
          <span class="label">Capabilities <span class="info-icon">?<span class="tooltip">Specialized skills and tools.</span></span></span>
          <div class="value" style="display: flex; gap: 6px; flex-wrap: wrap;">
            {#each (employee.skills || []) as skill}
              <span style="font-size: 0.7rem; background: #252529; padding: 4px 8px; border-radius: 4px; border: 1px solid #333;">{skill}</span>
            {/each}
          </div>
        </div>

        {#if employee.output_format}
          <div class="field-full">
            <span class="label">Technical Output Schema <span class="info-icon">?<span class="tooltip">Expected JSON response structure.</span></span></span>
            <pre class="value">{JSON.stringify(employee.output_format, null, 2)}</pre>
          </div>
        {/if}

        {#if employee.body}
          <div class="field-full">
            <span class="label">Operational Directives <span class="info-icon">?<span class="tooltip">Detailed procedural logic and constraints.</span></span></span>
            <div class="value" style="white-space: pre-wrap; font-size: 0.9rem; line-height: 1.7; color: #bbb; padding: 24px; background: #0c0c0e;">{employee.body}</div>
          </div>
        {/if}
      </div>
    </div>
  {:else}
    <form method="POST" action="?/save" class="edit-card">
      <input type="hidden" name="isAgent" value={employee.isAgent} />
      <input type="hidden" name="id" value={employee.id} />
      
      <div class="field-grid">
        <div class="field">
          <span class="label">Employee Name</span>
          <input type="text" name="employee_name" value={employee.employee_name || employee.name} />
        </div>

        <div class="field">
          <span class="label">Primary Role</span>
          <input type="text" name="role" value={employee.role} />
        </div>

        <div class="field">
          <span class="label">Current Status</span>
          <select name="status">
            <option value="idle" selected={employee.status === 'idle'}>Idle / Available</option>
            <option value="busy" selected={employee.status === 'busy'}>Busy / Processing</option>
            <option value="away" selected={employee.status === 'away'}>Away / Offline</option>
          </select>
        </div>

        <div class="field-full">
          <span class="label">Professional Summary</span>
          <textarea name="description">{employee.description || ''}</textarea>
        </div>

        <div class="field-full">
          <span class="label">Reporting Structure (Delegates)</span>
          <div style="display: flex; flex-direction: column; gap: 12px;">
            {#each delegates as delegate, i}
              <div class="delegate-card">
                <button type="button" class="btn-remove-delegate" onclick={() => removeDelegate(i)}>×</button>
                <div style="display: grid; grid-template-columns: 1fr 2fr; gap: 12px;">
                  <div>
                    <span class="label" style="font-size: 0.6rem;">Specialist</span>
                    <select bind:value={delegate.name}>
                      <option value="">-- Select --</option>
                      {#each allEmployees as emp}
                        <option value={emp.id}>{emp.name}</option>
                      {/each}
                    </select>
                  </div>
                  <div>
                    <span class="label" style="font-size: 0.6rem;">Operational Context</span>
                    <input type="text" placeholder="Why delegate to this specialist?" bind:value={delegate.reason} />
                  </div>
                </div>
              </div>
            {/each}
            <button type="button" class="btn" style="border-style: dashed; background: transparent; color: #888;" onclick={addDelegate}>+ Add Team Member</button>
            <input type="hidden" name="delegates" value={JSON.stringify(delegates)} />
          </div>
        </div>

        <div class="field-full">
          <span class="label">Output Schema (JSON)</span>
          <textarea name="output_format" style="font-family: monospace; font-size: 0.85rem; color: #10b981;">{JSON.stringify(employee.output_format || {}, null, 2)}</textarea>
        </div>

        <div class="field-full">
          <span class="label">Core Directives (Markdown)</span>
          <textarea name="body" style="min-height: 400px; font-family: monospace; font-size: 0.85rem;">{employee.body || ''}</textarea>
        </div>
      </div>

      <div class="section-header" style="border-top: 1px solid #2d2d33; border-bottom: none; padding-top: 24px; margin-bottom: 0;">
        <div style="display: flex; gap: 12px;">
          <button type="submit" class="btn btn-primary">Commit Changes</button>
          <button type="button" class="btn" onclick={() => isEditing = false}>Discard Edits</button>
        </div>
      </div>
    </form>
  {/if}
</div>