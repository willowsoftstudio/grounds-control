<script lang="ts">
  import { invalidateAll } from '$app/navigation';
  import { onMount, untrack } from 'svelte';
  import { themeState } from '$lib/theme.svelte';
  import { browser } from '$app/environment';

  let { data } = $props();
  let columns = $derived(data.columns);
  let employees = $derived(data.employees);
  let networks = $derived(data.networks || {});

  const zones = $derived([
    { id: 'lobby', name: themeState.site === 'coffeehouse' ? "Main Entrance" : "Blue Sky", lanes: ["0-backlog", "1-todo"], icon: themeState.site === 'coffeehouse' ? "☕" : "☁️", color: "#4fc3f7" },
    { id: 'research', name: themeState.site === 'coffeehouse' ? "Bean Selection" : "The Research Lab", lanes: ["2-researching"], icon: themeState.site === 'coffeehouse' ? "🫘" : "🧪", color: "#81c784" },
    { id: 'warroom', name: themeState.site === 'coffeehouse' ? "Market Tasting" : "The War Room", lanes: ["3-market-analysis"], icon: themeState.site === 'coffeehouse' ? "🥐" : "⚔️", color: "#e57373" },
    { id: 'studio', name: themeState.site === 'coffeehouse' ? "Latte Art Studio" : "The Creative Studio", lanes: ["4-building-social-media"], icon: themeState.site === 'coffeehouse' ? "🍵" : "🎨", color: "#ba68c8" },
    { id: 'workshop', name: themeState.site === 'coffeehouse' ? "Grinder Maintenance" : "The Workshop", lanes: ["5-tool-development"], icon: themeState.site === 'coffeehouse' ? "⚙️" : "🛠️", color: "#ffb74d" },
    { id: 'editbay', name: themeState.site === 'coffeehouse' ? "Roast Review" : "The Edit Bay", lanes: ["6-video-editing"], icon: themeState.site === 'coffeehouse' ? "🎞️" : "🎬", color: "#4db6ac" },
    { id: 'darkroom', name: themeState.site === 'coffeehouse' ? "Flavor Profiles" : "The Darkroom", lanes: ["7-generating-images"], icon: themeState.site === 'coffeehouse' ? "🧂" : "📸", color: "#90a4ae" },
    { id: 'shipping', name: themeState.site === 'coffeehouse' ? "Takeout Counter" : "The Shipping Dock", lanes: ["8-done"], icon: themeState.site === 'coffeehouse' ? "🛍️" : "📦", color: "#aed581" },
    { id: 'graveyard', name: themeState.site === 'coffeehouse' ? "Spilled Grounds" : "The Graveyard", lanes: ["9-rejected"], icon: themeState.site === 'coffeehouse' ? "🧹" : "🪦", color: "#757575" }
  ]);

  let currentView = $state('dashboard'); // 'dashboard' or 'room'
  let activeRoomId = $state(null);
  let selectedEmployee: any = $state(null);
  let showSkillRegistry = $state(false);
  let isOrchestrating = $state(false);
  let selectedTicket: any = $state(null);
  let showCronModal = $state(false);
  let showCreateTicketModal = $state(false);
  let showEditTicketModal = $state(false);

  let editedTicket = $state({
    title: '',
    description: '',
    skip_tools: false,
    skip_socials: false,
    skip_image: false,
    tags: [] as string[]
  });

  let uploadSelection = $state({
    videoPath: '',
    network: '',
    channel: ''
  });

  async function handleUpload() {
    if (!selectedTicket || !uploadSelection.videoPath || !uploadSelection.network || !uploadSelection.channel) {
      alert('Please select a video, network, and channel.');
      return;
    }

    const res = await fetch('/api/upload', {
      method: 'POST',
      body: JSON.stringify({
        ticketId: selectedTicket.id,
        videoPath: uploadSelection.videoPath,
        network: uploadSelection.network,
        channel: uploadSelection.channel
      })
    });

    if (res.ok) {
      alert('Video staged for upload successfully!');
      uploadSelection = { videoPath: '', network: '', channel: '' };
    } else {
      const err = await res.json();
      alert(`Error: ${err.error}`);
    }
  }

  // ASSEMBLY LINE STATE
  let beltSlots = $state<(any | null)[]>([]); 
  let beltNewDrops = $state<boolean[]>([]);
  let packageAssignments = $state<Record<string, string>>({}); 
  let agentActivities = $state<Record<string, 'working' | 'picking-up' | 'processing' | 'away' | 'returning'>>({});
  let agentPositions = $state<Record<string, {x: number, y: number}>>({});
  let agentAwayTimers = $state<Record<string, number>>({});
  let beltVisualOffset = $state(0); // Progress between two slots (0 to spacing)

  // Stations are evenly spaced along the belt
  // Slot 0 is the drop point (under the pipe)
  // Slots 1+ are employee stations
  const getStationPos = (index: number) => {
    const startX = 10; // Pipe at 10%
    const endX = 94;   // End of belt
    const count = employees.length + 1; // +1 for the drop slot
    const spacing = (endX - startX) / (count - 1);
    return {
      x: startX + (index * spacing),
      y: 35 
    };
  };

  const HALLWAY_Y = 88;

  $effect(() => {
    if (!browser) return;
    // Initialize
    if (untrack(() => beltSlots).length === 0 && employees.length > 0) {
      const initialActivities: Record<string, any> = {};
      const initialPositions: Record<string, any> = {};
      employees.forEach((e, i) => {
        initialActivities[e.name] = 'working';
        initialPositions[e.name] = getStationPos(i + 1); // Start at slot 1
      });
      untrack(() => {
        beltSlots = Array(employees.length + 1).fill(null);
        beltNewDrops = Array(employees.length + 1).fill(false);
        agentActivities = initialActivities;
        agentPositions = initialPositions;
      });
    }

    let lastTick = Date.now();
    let lastDropTime = Date.now();
    let lastBeltMove = Date.now();
    let frameId: number;

    const tick = () => {
      const now = Date.now();
      const elapsed = now - lastTick;
      lastTick = now;

      // Use locally scoped mutable variables for this tick
      const nextActivities = { ...untrack(() => agentActivities) };
      const nextPositions = { ...untrack(() => agentPositions) };
      const nextTimers = { ...untrack(() => agentAwayTimers) };
      const nextBelt = [...untrack(() => beltSlots)];
      const nextDrops = [...untrack(() => beltNewDrops)];
      const nextAssignments = { ...untrack(() => packageAssignments) };
      
      const spacing = employees.length > 0 ? (94 - 10) / employees.length : 0;
      
      // ALIGNED SPEED: Move exactly 2 slots in the 2s movement window
      // Cycle: 3s total. 1s Pause, 2s Move.
      // msPerSpacing = 1000ms.
      const msPerSpacing = 1000; 
      const speedPerMs = spacing / msPerSpacing;

      if (activeRoomId === 'lobby' && employees.length > 0) {
        // 1. Continuous Smooth Visual Offset
        beltVisualOffset += speedPerMs * elapsed;
        
        // 2. Logical Slot Shift AND Automated Drop (Every 1000ms)
        if (beltVisualOffset >= spacing) {
          beltVisualOffset -= spacing; // Carry over remainder for sub-pixel smoothness
          lastBeltMove = now;
          
          // Move items down the belt
          for (let i = nextBelt.length - 1; i > 0; i--) {
            nextBelt[i] = nextBelt[i-1];
            nextDrops[i] = false; 
          }
          
          // Clear slot 0 and prepare for drop
          nextBelt[0] = null;
          nextDrops[0] = false;

          // 3. Drop a box immediately into the newly vacated slot 0
          const backlog = columns['0-backlog'] || [];
          const unbelted = backlog.find(t => !nextBelt.includes(t.id));
          let ticketId = unbelted ? unbelted.id : (Math.random() < 0.3 ? `MOCK-${Math.floor(Math.random()*1000)}` : null);
          
          if (ticketId) {
            nextBelt[0] = ticketId;
            nextDrops[0] = true; 
            const available = employees.filter(e => nextActivities[e.name] === 'working');
            if (available.length > 0) {
              const lucky = available[Math.floor(Math.random() * available.length)];
              nextAssignments[ticketId] = lucky.name;
            }
          }
          lastDropTime = now;
        }

        // 4. Employee Pick Check
        employees.forEach((e, i) => {
          const slotIndex = i + 1; 
          const packageAtStation = nextBelt[slotIndex];
          const isAssignedToMe = packageAtStation && nextAssignments[packageAtStation] === e.name;
          const current = nextActivities[e.name];

          if (isAssignedToMe && current === 'working') {
            nextActivities[e.name] = 'picking-up';
            nextTimers[e.name] = now + 1000; 
            nextBelt[slotIndex] = null;
            nextDrops[slotIndex] = false;
            delete nextAssignments[packageAtStation];
          }
        });

        // 5. State Machine (Precise Timing)
        employees.forEach((e, i) => {
          const current = nextActivities[e.name];
          const station = getStationPos(i + 1); 
          const timer = nextTimers[e.name] || 0;

          if (current === 'picking-up' && now >= timer) {
            nextActivities[e.name] = 'processing';
            nextPositions[e.name] = { x: 130, y: HALLWAY_Y }; 
            nextTimers[e.name] = now + 5000; 
          } else if (current === 'processing' && now >= timer) {
            nextActivities[e.name] = 'away';
            nextTimers[e.name] = now + 10000; 
          } else if (current === 'away' && now >= timer) {
            nextActivities[e.name] = 'returning';
            nextPositions[e.name] = { x: station.x, y: station.y }; 
            nextTimers[e.name] = now + 5000; 
          } else if (current === 'returning' && now >= timer) {
            nextActivities[e.name] = 'working';
            nextPositions[e.name] = station;
            delete nextTimers[e.name];
          }
        });
      }

      // COMMIT ALL CHANGES ONCE
      untrack(() => {
        beltSlots = nextBelt;
        beltNewDrops = nextDrops;
        agentActivities = nextActivities;
        agentPositions = nextPositions;
        agentAwayTimers = nextTimers;
        packageAssignments = nextAssignments;
      });

      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => cancelAnimationFrame(frameId);
  });

  // METRICS
  let totalTickets = $derived(Object.values(columns).flat().length);
  let activeAgents = $derived(employees.filter(e => e.status === 'busy').length);
  let totalAgents = $derived(employees.length);
  let completedTickets = $derived(columns['8-done']?.length || 0);
  let efficiencyScore = $derived(totalTickets > 0 ? Math.round((completedTickets / totalTickets) * 100) : 0);

  let activeRoom = $derived(zones.find(z => z.id === activeRoomId));

  function enterRoom(id: string) {
    console.log('Entering room:', id);
    activeRoomId = id;
    currentView = 'room';
  }

  function exitRoom() {
    currentView = 'dashboard';
    activeRoomId = null;
  }

  let newCron = $state({
    name: '',
    schedule: '* * * * *',
    command: '',
    enabled: true
  });

  let newTicket = $state({
    id: '',
    title: '',
    description: '',
    state: '0-backlog',
    skip_tools: false,
    skip_socials: false,
    skip_image: false
  });

  function closeModal() {
    selectedTicket = null;
    showCronModal = false;
    showCreateTicketModal = false;
    showEditTicketModal = false;
  }

  async function handleAction(ticketId: string, action: string) {
    await fetch('/api/tickets', {
      method: 'POST',
      body: JSON.stringify({ action, ticketId })
    });
    invalidateAll();
  }

  function openEditModal(ticket: any) {
    selectedTicket = ticket;
    editedTicket = {
      title: ticket.title || '',
      description: ticket.description || '',
      skip_tools: !!ticket.skip_tools,
      skip_socials: !!ticket.skip_socials,
      skip_image: !!ticket.skip_image,
      tags: [...(ticket.tags || [])]
    };
    showEditTicketModal = true;
  }

  async function handleUpdateTicket() {
    if (!selectedTicket) return;
    
    await fetch('/api/tickets', {
      method: 'POST',
      body: JSON.stringify({ 
          action: 'update', 
          ticketId: selectedTicket.id, 
          payload: editedTicket 
      })
    });
    showEditTicketModal = false;
    selectedTicket = null;
    invalidateAll();
  }

  async function handleCreateTicket() {
    const res = await fetch('/api/tickets', {
      method: 'POST',
      body: JSON.stringify({
        action: 'create',
        payload: newTicket
      })
    });
    if (res.ok) {
      showCreateTicketModal = false;
      newTicket = { id: '', title: '', description: '', state: '0-backlog', skip_tools: false, skip_socials: false, skip_image: false };
      invalidateAll();
    } else {
      const err = await res.json();
      alert(`Error: ${err.error}`);
    }
  }

  async function handleCreateCron() {
    const res = await fetch('/api/crons', {
      method: 'POST',
      body: JSON.stringify(newCron)
    });
    if (res.ok) {
      showCronModal = false;
      newCron = { name: '', schedule: '* * * * *', command: '', enabled: true };
      alert('Cron created successfully!');
    } else {
      const err = await res.json();
      alert(`Error: ${err.error}`);
    }
  }

  async function triggerBarista() {
    isOrchestrating = true;
    try {
      await fetch('/api/tickets', {
        method: 'POST',
        body: JSON.stringify({ action: 'orchestrate' })
      });
      invalidateAll();
    } finally {
      setTimeout(() => {
        isOrchestrating = false;
      }, 1000);
    }
  }

  function handleDragStart(e: DragEvent, ticketId: string) {
    if (e.dataTransfer) {
      e.dataTransfer.setData('ticketId', ticketId);
    }
  }

  async function handleDrop(e: DragEvent, newState: string) {
    e.preventDefault();
    if (e.dataTransfer) {
      const ticketId = e.dataTransfer.getData('ticketId');
      await fetch('/api/tickets', {
        method: 'POST',
        body: JSON.stringify({ 
          action: 'move', 
          ticketId, 
          payload: { newState } 
        })
      });
      invalidateAll();
    }
  }

  onMount(() => {
    const interval = setInterval(() => {
       invalidateAll();
    }, 5000);
    return () => clearInterval(interval);
  });

  const getDinoClass = (name: string, role: string) => {
    const n = name.toLowerCase();
    const r = role.toLowerCase();
    if (n.includes('barista')) return 'dino-trex';
    if (r.includes('manager') || r.includes('lead')) return 'dino-bronto';
    return 'dino-stego';
  };

  const getRoleColor = (role: string) => {
    const r = role.toLowerCase();
    if (r.includes('researcher')) return '#81c784';
    if (r.includes('graphics') || r.includes('image')) return '#90a4ae';
    if (r.includes('market')) return '#e57373';
    if (r.includes('social') || r.includes('content') || r.includes('strategist')) return '#ba68c8';
    if (r.includes('tool') || r.includes('builder') || r.includes('developer')) return '#ffb74d';
    if (r.includes('video') || r.includes('editor')) return '#4db6ac';
    if (r.includes('orchestrator') || r.includes('lead')) return '#ffeb3b';
    if (r.includes('qa') || r.includes('test')) return '#f06292';
    return '#0ff';
  };

  const getEmployeesForLane = (lane: string) => {
    const l = lane.toLowerCase();
    return employees.filter(e => {
      const r = e.role.toLowerCase();
      const n = e.name.toLowerCase();
      
      if (l.includes('research')) return r.includes('research');
      if (l.includes('market')) return r.includes('market');
      if (l.includes('social')) return r.includes('social') || r.includes('content') || n.includes('sam') || n.includes('riley') || n.includes('taylor') || n.includes('skye') || n.includes('jules') || n.includes('morgan');
      if (l.includes('tool') || l.includes('workshop')) return r.includes('tool') || r.includes('web') || r.includes('lead') || r.includes('qa') || n.includes('charlie') || n.includes('skyler') || n.includes('grace') || n.includes('quinn');
      if (l.includes('video') || l.includes('edit')) return r.includes('video') || r.includes('editor') || r.includes('graphics') || n.includes('rumi') || n.includes('jordan') || n.includes('casey') || n.includes('devin');
      if (l.includes('image') || l.includes('darkroom')) return r.includes('graphics') || r.includes('image') || n.includes('casey') || n.includes('devin');
      if (l.includes('done') || l.includes('shipping')) return n.includes('barista');
      
      return false;
    });
  };

  const getEmployeesForRoom = (room: any) => {
    if (!room || !room.lanes) return [];
    if (room.id === 'lobby') return employees;
    const allEmps = room.lanes.flatMap(l => getEmployeesForLane(l));
    const unique = [];
    const ids = new Set();
    for (const e of allEmps) {
      if (!ids.has(e.id)) {
        ids.add(e.id);
        unique.push(e);
      }
    }
    return unique;
  };
</script>

<style>
  :global(body) {
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    background-color: #0c0c0e;
    color: #e2e2e2;
    margin: 0;
    padding: 0;
    height: 100vh;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  header {
    background: #141417;
    border-bottom: 1px solid #2d2d33;
    padding: 12px 24px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    z-index: 1001; /* Above almost everything */
  }

  h1 {
    font-size: 1.1rem;
    margin: 0;
    font-weight: 600;
    color: #fff;
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .nav-crumb {
    color: #666;
    font-size: 0.9rem;
  }

  main {
    flex: 1;
    display: flex;
    overflow: hidden;
    position: relative;
  }

  .sidebar {
    width: 280px;
    background: #141417;
    border-right: 1px solid #2d2d33;
    display: flex;
    flex-direction: column;
    z-index: 200;
  }

  .sidebar-content {
    flex: 1;
    overflow-y: auto;
    padding: 12px;
  }

  .content-area {
    flex: 1;
    overflow-y: auto;
    background: #0c0c0e;
    padding: 24px;
  }

  /* METRICS GRID */
  .metrics-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
    gap: 20px;
    margin-bottom: 32px;
  }

  .metric-card {
    background: #1a1a1e;
    border: 1px solid #2d2d33;
    border-radius: 12px;
    padding: 20px;
    display: flex;
    flex-direction: column;
  }

  .metric-label {
    font-size: 0.8rem;
    color: #888;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    margin-bottom: 8px;
  }

  .metric-value {
    font-size: 1.8rem;
    font-weight: 700;
    color: #fff;
  }

  .metric-trend {
    font-size: 0.75rem;
    margin-top: 8px;
    display: flex;
    align-items: center;
    gap: 4px;
  }

  /* ZONE OVERVIEW */
  .zones-overview {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(320px, 1fr));
    gap: 20px;
    margin-bottom: 32px;
  }

  .zone-summary {
    background: #1a1a1e;
    border: 1px solid #2d2d33;
    border-radius: 12px;
    padding: 20px;
    transition: transform 0.2s, border-color 0.2s;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    gap: 15px;
    position: relative;
    overflow: hidden;
  }

  .zone-summary:hover {
    border-color: var(--zone-color);
    transform: translateY(-2px);
  }

  .zone-summary::after {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    width: 4px;
    height: 100%;
    background: var(--zone-color);
    opacity: 0.6;
  }

  .zone-summary-header {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
  }

  .zone-info h3 {
    margin: 0;
    font-size: 1rem;
    color: #fff;
  }

  .zone-stats {
    display: flex;
    gap: 15px;
  }

  .zone-stat {
    display: flex;
    flex-direction: column;
  }

  .stat-val { font-size: 1.1rem; font-weight: 600; color: #fff; }
  .stat-lbl { font-size: 0.7rem; color: #666; text-transform: uppercase; }

  .enter-room-btn {
    align-self: flex-start;
    padding: 6px 12px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid #333;
    border-radius: 6px;
    color: #aaa;
    font-size: 0.75rem;
    text-transform: uppercase;
    transition: all 0.2s;
  }

  .zone-summary:hover .enter-room-btn {
    background: var(--zone-color);
    color: #000;
    border-color: var(--zone-color);
  }

  /* ROOM VIEW (8-BIT) */
  .room-view {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .room-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #1a1a1e;
    padding: 15px 20px;
    border-radius: 12px;
    border: 1px solid #2d2d33;
  }

  .room-8bit-container {
    flex: 1;
    background: #000;
    border-radius: 16px;
    border: 4px solid #333;
    position: relative;
    overflow: hidden;
    padding: 40px;
    image-rendering: pixelated;
    min-height: 600px;
  }

  .btn-theme {
    font-size: 0.75rem;
    padding: 6px 12px;
    background: #1a1a1e;
    border-color: #333;
  }

  .btn-theme.active {
    background: #3b82f6;
    border-color: #3b82f6;
    color: #fff;
  }

  /* 8-BIT SPRITE ANIMATIONS */
  .walking {
    animation: bob 0.6s infinite steps(4);
  }

  @keyframes bob {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-8px); }
  }

  .pulse-active {
    animation: bob 0.3s infinite steps(2);
    filter: brightness(1.2) drop-shadow(0 0 15px var(--agent-color));
  }

  /* ROOM VIEW (8-BIT) */
  .room-view {
    height: 100%;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .room-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    background: #1a1a1e;
    padding: 15px 20px;
    border-radius: 12px;
    border: 1px solid #2d2d33;
  }

  .room-8bit-container {
    flex: 1;
    background: #000;
    border-radius: 16px;
    border: 4px solid #333;
    position: relative;
    overflow: hidden;
    padding: 40px;
    image-rendering: pixelated;
  }

  /* 8-BIT CSS COMPONENTS */
  .pixel-char {
    display: inline-flex;
    flex-direction: column-reverse; /* Tag on top of sprite */
    align-items: center;
    cursor: pointer;
    z-index: 50;
    image-rendering: pixelated;
    text-decoration: none;
    transition: all 5s linear; 
    transform: translateX(-50%);
  }

  .pixel-char.sitting, .pixel-char.picking-up {
    transition: none; /* Stay still while working or picking up */
  }

  /* Carrying package style (Visible in picking-up and processing) */
  .pixel-char.carrying::before {
    content: "📦";
    position: absolute;
    top: -55px; /* Further up relative to the tag now */
    left: 50%;
    transform: translateX(-50%);
    font-size: 24px; 
    animation: bounce 0.5s infinite alternate;
    z-index: 60;
  }

  @keyframes bounce {
    from { margin-top: 0; }
    to { margin-top: -5px; }
  }

  .sprite {
    width: 8px;
    height: 8px;
    position: relative;
    margin: 5px 0 15px 0; /* Tightened gap, room for feet */
    transform: scale(1.5); /* Back to original scale */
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

  /* JURASSIC PIXEL ART (50% larger than base) */
  .theme-jurassic .sprite {
    background: transparent;
    box-shadow: none;
    width: 8px;
    height: 8px;
    margin: 5px 0 20px 0;
    transform: scale(2.25); /* 1.5 * 1.5 */
  }

  /* T-REX (Lead) - Green, Huge Head, Small Arms */
  .theme-jurassic .sprite.dino-trex {
    background: #388e3c;
    box-shadow: 
      8px -8px 0 #388e3c, 16px -8px 0 #388e3c, 24px -8px 0 #388e3c, /* Head top */
      24px 0 0 #000, 32px 0 0 #388e3c, /* Eye area */
      16px 0 0 #388e3c, 8px 0 0 #388e3c, 0 0 0 #388e3c, /* Body middle */
      -8px 8px 0 #388e3c, -16px 16px 0 #388e3c, /* Tail */
      8px 16px 0 #1b5e20, 16px 16px 0 #1b5e20, /* Legs base */
      8px 24px 0 #000, 16px 24px 0 #000; /* Feet */
  }

  /* BRONTO (Management) - Blue, Long Neck, Big Body */
  .theme-jurassic .sprite.dino-bronto {
    background: #1976d2;
    box-shadow: 
      -16px -24px 0 #1976d2, -8px -24px 0 #1976d2, /* Head */
      -16px -16px 0 #1976d2, -16px -8px 0 #1976d2, -16px 0 0 #1976d2, /* Long Neck */
      -8px 0 0 #1976d2, 0 0 0 #1976d2, 8px 0 0 #1976d2, 16px 0 0 #1976d2, /* Body */
      24px 8px 0 #1976d2, 32px 16px 0 #1976d2, /* Tail */
      0 16px 0 #0d47a1, 16px 16px 0 #0d47a1, /* Heavy Legs */
      0 24px 0 #000, 16px 24px 0 #000; /* Feet */
  }

  /* STEGO (General) - Orange, Back Plates, Low Body */
  .theme-jurassic .sprite.dino-stego {
    background: #ef6c00;
    box-shadow: 
      -8px -8px 0 #e65100, 0 -8px 0 #e65100, 8px -8px 0 #e65100, /* Plates */
      -16px 0 0 #ef6c00, -8px 0 0 #ef6c00, 0 0 0 #ef6c00, 8px 0 0 #ef6c00, 16px 0 0 #ef6c00, /* Body */
      24px -8px 0 #ef6c00, 32px 0 0 #000, /* Tail/Spike */
      -8px 8px 0 #bf360c, 8px 8px 0 #bf360c, /* Legs */
      -8px 16px 0 #000, 8px 16px 0 #000; /* Feet */
  }

  .theme-jurassic .sprite::after {
    display: none;
  }

  /* COFFEE HOUSE THEME PIXEL ART */
  .theme-coffeehouse .sprite {
    background: transparent;
    box-shadow: none;
    width: 8px;
    height: 8px;
    margin: 5px 0 20px 0;
    transform: scale(2.25);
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

  .theme-coffeehouse.room-8bit-container {
    background: #2b1e16; /* Deep Roasted Coffee */
    box-shadow: inset 0 0 100px rgba(0,0,0,0.8);
    border-color: #5d4037;
  }

  .theme-coffeehouse .desk-back {
    background: #5d4037;
    border-color: #3e2723;
  }

  .theme-coffeehouse .desk-front {
    background: #8d6e63;
    border-color: #5d4037;
  }

  .theme-coffeehouse .lane-8bit {
    background: #3e2723 !important;
    border: 1px dashed #5d4037 !important;
  }

  .theme-coffeehouse .ticket-item {
    background: #4e342e !important;
    border-color: #5d4037 !important;
  }

  .theme-coffeehouse .package-box {
    background: #faedcd;
    border-color: #d4a373;
    color: #3e2723;
  }

  .theme-coffeehouse .nametag-bubble {
    color: #faedcd;
  }

  .theme-coffeehouse .conveyor-belt {
    background: #3e2723;
    border-top: 4px solid #d4a373;
    border-bottom: 4px solid #d4a373;
  }

  .theme-coffeehouse .belt-roller {
    background: #5d4037;
  }

  .theme-coffeehouse .personnel-section {
    background: rgba(43, 30, 22, 0.8) !important;
    border-color: #3e2723 !important;
  }

  .agent-name-tag {
    position: relative; /* Standard flow within column-reverse */
    font-size: 16px; /* Human readable */
    background: rgba(0, 0, 0, 0.9);
    padding: 2px 8px;
    border-radius: 4px;
    border: 1px solid var(--agent-color);
    color: #fff;
    white-space: nowrap;
    pointer-events: none;
    z-index: 65;
    box-shadow: 0 2px 4px rgba(0,0,0,0.5);
    font-family: 'Courier New', Courier, monospace;
    font-weight: bold;
    margin-bottom: 35px; /* Increased gap to move name further up */
  }

  .desk-back {
    width: 140px;
    height: 10px;
    position: absolute;
    bottom: 44px;
    z-index: 5; /* Behind employee */
    image-rendering: pixelated;
    box-shadow: 
      /* Modern Computer Tower */
      110px -25px 0 #eceff1, 110px -10px 0 #cfd8dc,
      /* Wide Monitor Frame */
      30px -50px 0 #37474f, 40px -50px 0 #37474f, 50px -50px 0 #37474f, 60px -50px 0 #37474f, 70px -50px 0 #37474f, 80px -50px 0 #37474f, 90px -50px 0 #37474f,
      30px -40px 0 #37474f, 90px -40px 0 #37474f,
      30px -30px 0 #37474f, 40px -30px 0 #37474f, 50px -30px 0 #37474f, 60px -30px 0 #37474f, 70px -30px 0 #37474f, 80px -30px 0 #37474f, 90px -30px 0 #37474f,
      /* Bright High-Res Screen */
      40px -40px 0 #18ffff, 50px -40px 0 #18ffff, 60px -40px 0 #18ffff, 70px -40px 0 #18ffff, 80px -40px 0 #18ffff;
  }

  .desk-back::after {
    content: "";
    position: absolute;
    width: 50px;
    height: 12px;
    background: rgba(24, 255, 255, 0.4);
    top: -40px;
    left: 40px;
    filter: blur(8px);
    animation: monitor-glow 2s infinite ease-in-out;
  }

  .desk-front {
    width: 140px;
    height: 44px; /* Industrial front panel */
    background: #8d6e63;
    position: absolute;
    bottom: 0;
    border: 4px solid #4e342e;
    border-bottom-width: 8px;
    z-index: 20; /* In front of employee */
    image-rendering: pixelated;
    box-shadow: 
      /* Table Top Surface */
      0 -8px 0 #d7ccc8,
      /* Keyboard on surface */
      45px -8px 0 #ffffff;
  }

  @keyframes monitor-glow {
    0%, 100% { opacity: 0.3; }
    50% { opacity: 1; }
  }

  /* ASSEMBLY LINE COMPONENTS */
  .conveyor-belt {
    position: absolute;
    top: 50%;
    left: 4%;
    width: 92%;
    height: 48px; /* Even bigger */
    background: repeating-linear-gradient(
      90deg,
      #333 0px,
      #333 10px,
      #222 10px,
      #222 20px
    );
    border: 8px solid #1a1a1e;
    border-radius: 4px;
    z-index: 100;
    display: flex;
    align-items: center;
    image-rendering: pixelated;
    box-shadow: 
      0 12px 0 #000,
      inset 0 4px 8px rgba(0,0,0,0.5);
    overflow: hidden;
  }

  /* Animated belt treads */
  .conveyor-belt::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    width: 200%;
    height: 100%;
    background: repeating-linear-gradient(
      45deg,
      transparent 0,
      transparent 15px,
      rgba(255,255,255,0.05) 15px,
      rgba(255,255,255,0.05) 30px
    );
    animation: belt-move 1s infinite linear;
  }

  @keyframes belt-move {
    from { transform: translateX(0); }
    to { transform: translateX(-60px); }
  }

  .belt-roller {
    width: 40px;
    height: 40px;
    background: radial-gradient(circle at center, #444 0%, #111 70%);
    border-radius: 50%;
    border: 4px solid #333;
    margin: 0 20px;
    animation: roll 0.6s infinite linear;
    flex-shrink: 0;
    z-index: 2;
    box-shadow: inset 0 0 10px #000;
  }

  @keyframes roll {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }

  .package-dropper {
    position: absolute;
    top: -20px;
    left: 10%; /* Matches new startX exactly */
    width: 100px;
    height: 38%; 
    background: linear-gradient(90deg, #145000 0%, #38b000 30%, #70e000 45%, #38b000 60%, #145000 100%);
    border: 6px solid #000;
    z-index: 130; 
    transform: translateX(-50%);
    box-shadow: inset -10px 0 20px rgba(0,0,0,0.5);
  }

  /* Mario Pipe Lip */
  .package-dropper::after {
    content: "";
    position: absolute;
    bottom: -10px;
    left: -10px;
    width: 120px;
    height: 40px;
    background: linear-gradient(90deg, #145000 0%, #38b000 30%, #70e000 45%, #38b000 60%, #145000 100%);
    border: 6px solid #000;
    border-radius: 4px;
    z-index: 140;
    box-shadow: 0 10px 20px rgba(0,0,0,0.4);
  }
  .package-wrapper {
    position: absolute;
    top: 48%;
    left: 0;
    width: 100%;
    z-index: 120;
    will-change: transform;
    pointer-events: none;
  }

  .package {
    width: 48px; 
    height: 48px;
    background: #8d6e63;
    border: 4px solid #4e342e;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    color: #fff;
    font-weight: bold;
    box-shadow: 4px 4px 0 rgba(0,0,0,0.3);
    /* Correct centering relative to wrapper */
    transform: translateX(-50%);
  }

  .package.new-drop {
    animation: package-drop 0.8s cubic-bezier(0.175, 0.885, 0.32, 1.275) forwards;
  }

  @keyframes package-drop {
    0% { transform: translateX(-50%) translate3d(0, -120px, 0) scale(0.8, 1.2); opacity: 0; }
    20% { opacity: 1; }
    60% { transform: translateX(-50%) translate3d(0, 15px, 0) scale(1.2, 0.8); }
    80% { transform: translateX(-50%) translate3d(0, -5px, 0) scale(0.9, 1.1); }
    100% { transform: translateX(-50%) translate3d(0, 0, 0) scale(1); opacity: 1; }
  }

  /* AGENT REFINEMENTS */
  .package::after {
    content: "";
    position: absolute;
    width: 100%;
    height: 8px;
    background: rgba(255,255,255,0.15);
    top: 8px;
    left: 0;
  }

  /* BUTTONS & UI */
  .btn, .theme-btn {
    padding: 10px 20px;
    background: #1a1a1e;
    border: 1px solid #2d2d33;
    color: #fff;
    border-radius: 8px;
    font-size: 0.9rem;
    cursor: pointer;
    font-weight: 600;
    transition: all 0.2s;
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }

  .btn:hover, .theme-btn:hover { background: #252529; border-color: #444; }
  .btn-primary { background: #3b82f6; border-color: #3b82f6; color: #fff; }
  .btn-primary:hover { background: #2563eb; }

  .theme-btn.active {
    background: #3b82f6;
    border-color: #3b82f6;
    box-shadow: 0 0 12px rgba(59, 130, 246, 0.3);
  }

  /* GLOBAL COFFEE HOUSE UI THEME */
  :global(.site-theme-coffeehouse) {
    background-color: #3e2723 !important; /* Deep roasted bean */
    color: #ede0d4 !important; /* Soft cream text */
  }

  :global(.site-theme-coffeehouse) header {
    background: #4e342e !important;
    border-bottom: 1px solid #7f5539 !important;
  }

  :global(.site-theme-coffeehouse) h1, 
  :global(.site-theme-coffeehouse) h2, 
  :global(.site-theme-coffeehouse) h3 {
    color: #e6ccb2 !important;
  }

  :global(.site-theme-coffeehouse) .metric-card,
  :global(.site-theme-coffeehouse) .zone-summary,
  :global(.site-theme-coffeehouse) .kanban-col,
  :global(.site-theme-coffeehouse) .ticket-item,
  :global(.site-theme-coffeehouse) .sidebar-content,
  :global(.site-theme-coffeehouse) .modal-card {
    background: #4e342e !important;
    border-color: #7f5539 !important;
    box-shadow: 0 4px 12px rgba(0,0,0,0.3) !important;
  }

  :global(.site-theme-coffeehouse) .ticket-item:hover {
    background: #5d4037 !important;
    border-color: #b08968 !important;
  }

  :global(.site-theme-coffeehouse) .metric-label { color: #b08968 !important; }
  :global(.site-theme-coffeehouse) .metric-value { color: #ede0d4 !important; }
  
  :global(.site-theme-coffeehouse) .btn:not(.btn-primary), 
  :global(.site-theme-coffeehouse) .theme-btn:not(.active) {
    background: #5d4037 !important;
    border-color: #7f5539 !important;
    color: #ede0d4 !important;
  }

  :global(.site-theme-coffeehouse) .theme-btn.active {
    background: #b08968 !important;
    border-color: #b08968 !important;
    color: #3e2723 !important;
    font-weight: bold;
  }

  :global(.site-theme-coffeehouse) .ticket-title { color: #ede0d4 !important; }
  :global(.site-theme-coffeehouse) .ticket-id { color: #b08968 !important; }

  :global(.site-theme-coffeehouse) input,
  :global(.site-theme-coffeehouse) textarea,
  :global(.site-theme-coffeehouse) select {
    background: #3e2723 !important;
    border-color: #7f5539 !important;
    color: #ede0d4 !important;
  }

  .kanban-view {
    display: flex;
    gap: 20px;
    overflow-x: auto;
    padding-bottom: 20px;
  }

  .kanban-col {
    flex: 0 0 320px;
    background: #141417;
    border-radius: 12px;
    padding: 16px;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  .ticket-item {
    background: #1a1a1e;
    border: 1px solid #2d2d33;
    border-radius: 10px;
    padding: 16px;
    cursor: pointer;
    transition: all 0.2s;
  }

  .ticket-item:hover { border-color: #3b82f6; background: #202025; }

  .ticket-id { font-size: 0.7rem; color: #3b82f6; font-weight: 600; margin-bottom: 4px; }
  .ticket-title { font-size: 0.9rem; font-weight: 500; color: #fff; margin-bottom: 8px; }
  .ticket-meta { font-size: 0.75rem; color: #666; }

  /* MODALS */
  .modal-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.7);
    backdrop-filter: blur(4px);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
  }

  .modal-card {
    background: #141417;
    border: 1px solid #2d2d33;
    border-radius: 16px;
    width: 90%;
    max-width: 600px;
    padding: 32px;
    box-shadow: 0 20px 40px rgba(0,0,0,0.5);
  }
</style>

<header>
  <h1>
    Grounds Control
    <span class="nav-crumb">/ {currentView === 'dashboard' ? 'Overview' : activeRoom?.name}</span>
  </h1>
  <div style="display: flex; gap: 12px;">
    {#if currentView === 'room'}
      <button class="btn" onclick={exitRoom}>Back to Dashboard</button>
    {/if}
    <button class="btn" onclick={() => showSkillRegistry = !showSkillRegistry}>Personnel Registry</button>
    <button class="btn btn-primary" onclick={triggerBarista} disabled={isOrchestrating}>
      {isOrchestrating ? 'Orchestrating...' : 'Trigger Barista'}
    </button>
    <button class="btn" onclick={() => showCreateTicketModal = true}>New Ticket</button>
    <button class="btn" onclick={() => showCronModal = true}>New Cron</button>
  </div>
</header>

<main>
  {#if showSkillRegistry}
    <div class="sidebar">
      <div class="sidebar-content">
        <h2 style="font-size: 0.9rem; color: #666; text-transform: uppercase; margin-bottom: 15px;">Active Personnel</h2>
        {#each employees as employee}
          <div class="agent-list-item" 
               role="button"
               tabindex="0"
               style="display: flex; align-items: center; gap: 10px; padding: 10px; border-radius: 8px; cursor: pointer; background: {selectedEmployee?.id === employee.id ? '#1a1a1e' : 'transparent'}"
               onclick={() => selectedEmployee = employee}
               onkeydown={(e) => e.key === 'Enter' && (selectedEmployee = employee)}>
            <div style="width: 8px; height: 8px; border-radius: 50%; background: {employee.status === 'busy' ? '#fbbf24' : '#10b981'}"></div>
            <div style="flex: 1;">
              <div style="font-size: 0.85rem; font-weight: 500;">{employee.name}</div>
              <div style="font-size: 0.7rem; color: #666;">{employee.role}</div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}

  <div class="content-area site-theme-{themeState.site}">
    {#if currentView === 'dashboard'}
      <div class="metrics-grid">
        <div class="metric-card" style="grid-column: span 2; display: flex; justify-content: space-between; align-items: center;">
          <div style="display: flex; gap: 40px;">
            <div>
              <span class="metric-label">Site Appearance</span>
              <div style="display: flex; gap: 8px; margin-top: 8px;">
                <button class="theme-btn {themeState.site === 'classic' ? 'active' : ''}" onclick={() => themeState.setSiteTheme('classic')}>Classic UI</button>
                <button class="theme-btn {themeState.site === 'coffeehouse' ? 'active' : ''}" onclick={() => themeState.setSiteTheme('coffeehouse')}>Coffee UI ☕</button>
              </div>
            </div>
            <div>
              <span class="metric-label">Employee Models</span>
              <div style="display: flex; gap: 8px; margin-top: 8px;">
                <button class="theme-btn {themeState.employee === 'classic' ? 'active' : ''}" onclick={() => themeState.setEmployeeTheme('classic')}>Classic</button>
                <button class="theme-btn {themeState.employee === 'minion' ? 'active' : ''}" onclick={() => themeState.setEmployeeTheme('minion')}>Minions</button>
                <button class="theme-btn {themeState.employee === 'jurassic' ? 'active' : ''}" onclick={() => themeState.setEmployeeTheme('jurassic')}>Jurassic</button>
                <button class="theme-btn {themeState.employee === 'coffeehouse' ? 'active' : ''}" onclick={() => themeState.setEmployeeTheme('coffeehouse')}>Baristas</button>
              </div>
            </div>
          </div>
          <div style="text-align: right;">
            <div class="metric-trend" style="color: #3b82f6;">Session Visuals</div>
            <div style="font-size: 0.7rem; color: #555; margin-top: 4px;">Independent Environment Controls</div>
          </div>
        </div>

        <div class="metric-card">
          <span class="metric-label">Active Agents</span>
          <span class="metric-value">{activeAgents} / {totalAgents}</span>
          <div class="metric-trend" style="color: #10b981;">● System Operational</div>
        </div>
        <div class="metric-card">
          <span class="metric-label">Efficiency Rate</span>
          <span class="metric-value">{efficiencyScore}%</span>
          <div class="metric-trend" style="color: #3b82f6;">↗ {completedTickets} Total Completions</div>
        </div>
        <div class="metric-card">
          <span class="metric-label">Backlog Load</span>
          <span class="metric-value">{columns['0-backlog']?.length || 0}</span>
          <div class="metric-trend" style="color: #f87171;">Waiting for Handoff</div>
        </div>
        <div class="metric-card">
          <span class="metric-label">Active Tickets</span>
          <span class="metric-value">{totalTickets - completedTickets}</span>
          <div class="metric-trend" style="color: #a78bfa;">Processing Flow</div>
        </div>
      </div>

      <h2 style="font-size: 1rem; color: #fff; margin-bottom: 20px; font-weight: 600;">Office Complexes</h2>
      <div class="zones-overview">
        {#each zones as zone}
          <div class="zone-summary" 
               role="button"
               tabindex="0"
               style="--zone-color: {zone.color};"
               onclick={() => enterRoom(zone.id)}
               onkeydown={(e) => e.key === 'Enter' && enterRoom(zone.id)}>
            <div class="zone-summary-header">
              <div class="zone-info">
                <h3 style="display: flex; align-items: center; gap: 8px;"><span>{zone.icon}</span> {zone.name}</h3>
                <p style="font-size: 0.75rem; color: #666; margin: 4px 0 0 0;">Monitoring {zone.lanes.length} Lanes</p>
              </div>
              <div class="zone-stats">
                <div class="zone-stat">
                  <span class="stat-val">{zone.lanes.reduce((acc, l) => acc + (columns[l]?.length || 0), 0)}</span>
                  <span class="stat-lbl">Tasks</span>
                </div>
                <div class="zone-stat">
                  <span class="stat-val">{getEmployeesForRoom(zone).length}</span>
                  <span class="stat-lbl">Staff</span>
                </div>              </div>
            </div>
            <div class="enter-room-btn">Enter Room</div>
          </div>
        {/each}
      </div>

      <h2 style="font-size: 1rem; color: #fff; margin-bottom: 20px; font-weight: 600;">Factory Flow</h2>
      <div class="kanban-view">
        {#each Object.entries(columns || {}) as [state, tickets]}
          <div class="kanban-col" role="list" ondragover={(e) => e.preventDefault()} ondrop={(e) => handleDrop(e, state)}>
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
              <span style="font-size: 0.75rem; font-weight: 600; color: #888; text-transform: uppercase;">{state.replace(/^\d+-/, '').replace(/-/g, ' ')}</span>
              <span style="background: #252529; color: #fff; font-size: 0.7rem; padding: 2px 8px; border-radius: 10px;">{tickets.length}</span>
            </div>
            {#each tickets as ticket}
              <div class="ticket-item" 
                   role="button"
                   tabindex="0"
                   draggable="true" 
                   ondragstart={(e) => handleDragStart(e, ticket.id)}
                   onclick={() => selectedTicket = ticket}
                   onkeydown={(e) => e.key === 'Enter' && (selectedTicket = ticket)}>
                <div class="ticket-id">{ticket.id}</div>
                <div class="ticket-title">{ticket.title}</div>
                <div class="ticket-meta">
                   {ticket.assigned_to ? `Assigned to ${ticket.assigned_to}` : 'Unassigned'}
                </div>
              </div>
            {/each}
          </div>
        {/each}
      </div>
    {:else if activeRoom}
      <div class="room-view main-theme-{themeState.employee}">
        <div class="room-header">
          <div style="display: flex; align-items: center; gap: 15px;">
            <span style="font-size: 2rem;">{activeRoom.icon}</span>
            <div>
              <h2 style="margin: 0; font-size: 1.2rem;">{activeRoom.name}</h2>
              <p style="margin: 0; font-size: 0.8rem; color: #666;">8-Bit Environmental Visualization</p>
            </div>
          </div>
        </div>

        <div class="room-8bit-container theme-{themeState.employee}">
          {#if activeRoom.id === 'lobby'}
            <!-- ASSEMBLY LINE: Package Dropper and Conveyor Belt -->
            <div style="width: 100%; height: 100%; position: relative; overflow: hidden;">
              <!-- Ceiling Dropper Chute -->
              <div class="package-dropper">
                <div class="dropper-nozzle"></div>
              </div>

              <!-- Agents BEHIND the belt -->
              {#each employees as agent, i}
                {@const activity = agentActivities[agent.name] || 'working'}
                {@const pos = agentPositions[agent.name] || getStationPos(i + 1)}
                {@const isMoving = activity !== 'working'}

                <div class="pixel-char {isMoving ? 'walking' : 'sitting pulse-active'} {activity === 'picking-up' || activity === 'processing' ? 'carrying' : ''}" 
                     role="button"
                     tabindex="0"
                     style="--agent-color: {getRoleColor(agent.role)}; position: absolute; left: {pos.x}%; top: {pos.y}%; z-index: 50;"
                     onclick={() => selectedEmployee = agent}
                     onkeydown={(e) => e.key === 'Enter' && (selectedEmployee = agent)}>
                  <div class="sprite {getDinoClass(agent.name, agent.role)}"></div>
                  <div class="agent-name-tag">{agent.name}</div>
                </div>
              {/each}

              <!-- Conveyor Belt -->
              <div class="conveyor-belt" style="top: 50%;">
                {#each Array(12) as _}
                  <div class="belt-roller"></div>
                {/each}
              </div>

              <!-- Packages on Belt (Keyed by ID for animation) -->
              {#each beltSlots as ticketId, i (ticketId || `slot-${i}`)}
                {#if ticketId}
                  {@const spacing = employees.length > 0 ? (94 - 10) / employees.length : 0}
                  {@const pos = 10 + (i * spacing) + beltVisualOffset}
                  <div class="package-wrapper" style="transform: translate3d({pos}%, 0, 0);">
                    <div class="package {beltNewDrops[i] ? 'new-drop' : ''}" 
                         title={ticketId}>
                      📦
                    </div>
                  </div>
                {/if}
              {/each}
            </div>
          {:else}
            <!-- OTHER ROOMS: Employee Section on Top, Lanes Section on Bottom -->
            <div style="width: 100%; height: 100%; position: relative; display: flex; flex-direction: column; gap: 40px;">
              
              <!-- TOP SECTION: Personnel Management (Desks = Employees) -->
              <div class="personnel-section" style="display: flex; flex-wrap: wrap; gap: 100px; justify-content: center; padding: 60px; background: rgba(0,0,0,0.6); border-radius: 12px; border: 4px solid #1a1a1e; box-shadow: inset 0 0 50px #000;">
                {#each getEmployeesForRoom(activeRoom) as agent}
                   <div class="desk-item" style="width: 140px; height: 160px; position: relative; display: flex; justify-content: center; align-items: flex-end;">
                     <!-- BACK LAYER: Monitor & Tower (z-index 5) -->
                     <div class="desk-back"></div>

                     <!-- MIDDLE LAYER: Employee (z-index 10) -->
                     <div class="pixel-char sitting pulse-active" 
                          role="button"
                          tabindex="0"
                          style="--agent-color: {getRoleColor(agent.role)}; position: absolute; bottom: 69px; left: 50%; z-index: 10;"
                          onclick={() => selectedEmployee = agent}
                          onkeydown={(e) => e.key === 'Enter' && (selectedEmployee = agent)}>
                       <div class="sprite {getDinoClass(agent.name, agent.role)}"></div>
                       <div class="agent-name-tag">{agent.name}</div>
                     </div>

                     <!-- FRONT LAYER: Table Surface & Panel (z-index 20) -->
                     <div class="desk-front"></div>
                   </div>
                {/each}
                {#if getEmployeesForRoom(activeRoom).length === 0}
                  <div style="font-size: 0.9rem; color: #555; text-transform: uppercase; font-style: italic; letter-spacing: 2px;">No specialist assigned to this sector</div>
                {/if}
              </div>

              <!-- BOTTOM SECTION: Operational Lanes (Tickets) -->
              <div class="lanes-section" style="display: flex; flex-wrap: wrap; gap: 30px; justify-content: center;">
                {#each activeRoom.lanes as lane}
                  <div class="lane-8bit" 
                       style="background: #1a1a1e; border: 1px solid #2d2d33; padding: 25px; border-radius: 16px; min-width: 350px; flex: 1; box-shadow: 0 4px 20px rgba(0,0,0,0.3); display: flex; flex-direction: column; gap: 15px;">
                    <div style="font-size: 0.75rem; color: #666; text-transform: uppercase; font-weight: bold; letter-spacing: 1.5px; text-align: center; border-bottom: 1px solid #333; padding-bottom: 8px;">
                      {lane.replace(/^\d+-/, '').replace(/-/g, ' ')}
                    </div>
                    
                    <div class="ticket-list" style="display: flex; flex-direction: column; gap: 10px; max-height: 400px; overflow-y: auto;">
                       {#each (columns[lane] || []) as ticket}
                         <div class="ticket-item" 
                              role="button"
                              tabindex="0"
                              style="padding: 12px; font-size: 0.85rem; background: #252529; border: 1px solid #333; border-radius: 6px;"
                              onclick={() => selectedTicket = ticket}
                              onkeydown={(e) => e.key === 'Enter' && (selectedTicket = ticket)}>
                           <div class="ticket-id" style="font-size: 0.65rem; color: #3b82f6; margin-bottom: 4px;">{ticket.id}</div>
                           <div class="ticket-title" style="color: #fff; font-weight: 500;">{ticket.title}</div>
                         </div>
                       {/each}
                       {#if (columns[lane] || []).length === 0}
                         <div style="font-size: 0.8rem; color: #444; text-align: center; padding: 30px; border: 1px dashed #2d2d33; border-radius: 6px;">Idle Flow</div>
                       {/if}
                    </div>
                  </div>
                {/each}
              </div>
            </div>
          {/if}
        </div>
      </div>
    {/if}
  </div>

  {#if selectedEmployee}
    <div class="sidebar" style="width: 380px; border-left: 1px solid #2d2d33; border-right: none;">
      <div class="sidebar-content" style="padding: 24px;">
        <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px;">
          <h2 style="font-size: 1.1rem; color: #fff; margin: 0;">Personnel Profile</h2>
          <button class="btn" style="padding: 4px 8px;" onclick={() => selectedEmployee = null}>×</button>
        </div>

        <div style="display: flex; align-items: center; gap: 16px; margin-bottom: 24px;">
          <div style="width: 48px; height: 48px; border-radius: 12px; background: {getRoleColor(selectedEmployee.role)}; display: flex; align-items: center; justify-content: center; font-size: 1.5rem;">
            👤
          </div>
          <div>
            <div style="font-size: 1.1rem; font-weight: 600; color: #fff;">{selectedEmployee.name}</div>
            <div style="font-size: 0.8rem; color: #888;">{selectedEmployee.role}</div>
          </div>
        </div>

        <div style="background: #1a1a1e; border: 1px solid #2d2d33; border-radius: 12px; padding: 16px; margin-bottom: 24px;">
           <div style="font-size: 0.75rem; color: #666; text-transform: uppercase; margin-bottom: 4px;">Current Status</div>
           <div style="display: flex; align-items: center; gap: 8px; font-weight: 500;">
              <div style="width: 8px; height: 8px; border-radius: 50%; background: {selectedEmployee.status === 'busy' ? '#fbbf24' : '#10b981'}"></div>
              {selectedEmployee.status === 'busy' ? 'Active Processing' : 'Available'}
           </div>
        </div>

        <div style="margin-bottom: 24px;">
           <div style="font-size: 0.75rem; color: #666; text-transform: uppercase; margin-bottom: 8px;">Capabilities</div>
           <div style="display: flex; flex-wrap: wrap; gap: 6px;">
              {#each selectedEmployee.skills as skill}
                <span style="font-size: 0.7rem; padding: 4px 10px; background: #252529; border: 1px solid #333; border-radius: 6px;">{skill}</span>
              {/each}
           </div>
        </div>

        <div style="margin-bottom: 24px;">
           <div style="font-size: 0.75rem; color: #666; text-transform: uppercase; margin-bottom: 8px;">Description</div>
           <p style="font-size: 0.85rem; color: #aaa; line-height: 1.5; margin: 0;">{selectedEmployee.description}</p>
        </div>

        <a href={`/employees/${selectedEmployee.name}`} class="btn btn-primary" style="display: block; text-align: center; text-decoration: none;">View Full Dossier</a>
      </div>
    </div>
  {/if}
</main>

{#if selectedTicket && !showEditTicketModal}
  <div class="modal-overlay" role="presentation" onclick={() => selectedTicket = null}>
    <div class="modal-card" role="dialog" aria-modal="true" tabindex="-1" onclick={(e) => e.stopPropagation()} onkeydown={(e) => e.stopPropagation()} style="max-width: 700px; max-height: 90vh; overflow-y: auto;">
      <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; border-bottom: 1px solid #2d2d33; padding-bottom: 16px;">
        <div>
          <div style="display: flex; align-items: center; gap: 8px; margin-bottom: 4px; flex-wrap: wrap;">
            <span style="font-size: 0.8rem; color: #3b82f6; font-weight: 600;">{selectedTicket.id}</span>
            <span style="font-size: 0.7rem; background: #252529; color: #aaa; padding: 2px 8px; border-radius: 4px; text-transform: uppercase;">{selectedTicket.state.replace(/^\d+-/, '').replace(/-/g, ' ')}</span>
            <span style="font-size: 0.7rem; background: {selectedTicket.status === 'COMPLETED' ? '#065f46' : '#1e3a8a'}; color: #fff; padding: 2px 8px; border-radius: 4px; text-transform: uppercase;">{selectedTicket.status}</span>
            <span style="font-size: 0.7rem; background: {selectedTicket.human_approved ? '#065f46' : '#7f1d1d'}; color: #fff; padding: 2px 8px; border-radius: 4px; text-transform: uppercase;">{selectedTicket.human_approved ? 'APPROVED' : 'UNAPPROVED'}</span>
            {#if selectedTicket.skip_tools}
              <span style="font-size: 0.7rem; background: #333; color: #666; padding: 2px 8px; border-radius: 4px; text-transform: uppercase; border: 1px solid #444;">No Tools</span>
            {/if}
            {#if selectedTicket.skip_socials}
              <span style="font-size: 0.7rem; background: #333; color: #666; padding: 2px 8px; border-radius: 4px; text-transform: uppercase; border: 1px solid #444;">No Socials</span>
            {/if}
            {#if selectedTicket.skip_image}
              <span style="font-size: 0.7rem; background: #333; color: #666; padding: 2px 8px; border-radius: 4px; text-transform: uppercase; border: 1px solid #444;">No Images</span>
            {/if}
          </div>
          <h2 style="margin: 0; font-size: 1.4rem; color: #fff;">{selectedTicket.title}</h2>
        </div>
        <button class="btn" onclick={() => selectedTicket = null}>×</button>
      </div>

      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px;">
        <div>
          <div style="font-size: 0.75rem; color: #666; text-transform: uppercase; margin-bottom: 8px;">Assignee</div>
          <div style="font-size: 0.9rem; color: #eee;">{selectedTicket.assigned_to || 'Unassigned'}</div>
        </div>
        <div>
          <div style="font-size: 0.75rem; color: #666; text-transform: uppercase; margin-bottom: 8px;">Human Approved</div>
          <div style="font-size: 0.9rem; color: {selectedTicket.human_approved ? '#10b981' : '#f87171'};">
            {selectedTicket.human_approved ? '✓ Yes' : '✗ No'}
          </div>
        </div>
      </div>

      {#if selectedTicket.tags && selectedTicket.tags.length > 0}
        <div style="margin-bottom: 24px;">
          <div style="font-size: 0.75rem; color: #666; text-transform: uppercase; margin-bottom: 8px;">Tags</div>
          <div style="display: flex; flex-wrap: wrap; gap: 6px;">
            {#each selectedTicket.tags as tag}
              <span style="font-size: 0.7rem; padding: 2px 10px; background: #252529; border: 1px solid #333; border-radius: 12px; color: #3b82f6;">{tag}</span>
            {/each}
          </div>
        </div>
      {/if}

      <div style="margin-bottom: 24px;">
        <div style="font-size: 0.75rem; color: #666; text-transform: uppercase; margin-bottom: 8px;">Instructions</div>
        <p style="font-size: 0.95rem; color: #ccc; line-height: 1.6; white-space: pre-wrap; margin: 0; background: #0c0c0e; padding: 12px; border-radius: 8px; border: 1px solid #2d2d33;">{selectedTicket.description}</p>
      </div>

      {#if selectedTicket.data && Object.keys(selectedTicket.data).length > 0}
        <div style="margin-bottom: 24px;">
          <div style="font-size: 0.75rem; color: #666; text-transform: uppercase; margin-bottom: 8px;">Processing Output</div>
          <pre style="background: #0c0c0e; border: 1px solid #2d2d33; padding: 16px; border-radius: 8px; font-size: 0.8rem; color: #10b981; overflow-x: auto; margin: 0;">{JSON.stringify(selectedTicket.data, null, 2)}</pre>
        </div>
      {/if}

      {#if selectedTicket.history && selectedTicket.history.length > 0}
        <div style="margin-bottom: 24px;">
          <div style="font-size: 0.75rem; color: #666; text-transform: uppercase; margin-bottom: 8px;">Audit History</div>
          <div style="background: #141417; border: 1px solid #2d2d33; border-radius: 8px; max-height: 200px; overflow-y: auto;">
            {#each [...selectedTicket.history].reverse() as entry}
              <div style="padding: 10px; border-bottom: 1px solid #2d2d33; font-size: 0.8rem;">
                <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
                  <span style="color: #3b82f6; font-weight: 500;">{entry.event}</span>
                  <span style="color: #555;">{new Date(entry.timestamp).toLocaleString()}</span>
                </div>
              </div>
            {/each}
          </div>
        </div>
      {/if}

      <div style="display: flex; gap: 12px; margin-top: 32px; border-top: 1px solid #2d2d33; padding-top: 24px;">
        {#if !selectedTicket.human_approved && selectedTicket.status !== 'DENIED'}
          <button class="btn btn-primary" style="flex: 1;" onclick={() => { handleAction(selectedTicket.id, 'approve'); selectedTicket = null; }}>Approve Flow</button>
          <button class="btn" style="flex: 1; border-color: #f87171; color: #f87171;" onclick={() => { handleAction(selectedTicket.id, 'deny'); selectedTicket = null; }}>Reject Ticket</button>
        {/if}
        <button class="btn" style="flex: 1;" onclick={() => { openEditModal(selectedTicket); }}>Modify Details</button>
      </div>
    </div>
  </div>
{/if}

{#if showCreateTicketModal}
  <div class="modal-overlay" role="presentation" onclick={() => showCreateTicketModal = false}>
    <div class="modal-card" role="dialog" aria-modal="true" tabindex="-1" onclick={(e) => e.stopPropagation()} onkeydown={(e) => e.stopPropagation()} style="max-width: 500px;">
      <h2 style="margin: 0 0 24px 0; font-size: 1.2rem; color: #fff;">Initialize New Process</h2>
      
      <div style="display: flex; flex-direction: column; gap: 20px;">
        <div>
          <label for="ref-id" style="display: block; font-size: 0.75rem; color: #666; margin-bottom: 8px; text-transform: uppercase;">Reference ID (Optional)</label>
          <input id="ref-id" type="text" bind:value={newTicket.id} placeholder="e.g. T-001" style="width: 100%; background: #0c0c0e; border: 1px solid #2d2d33; color: #fff; padding: 12px; box-sizing: border-box; border-radius: 8px;" />
        </div>
        <div>
          <label for="ticket-title" style="display: block; font-size: 0.75rem; color: #666; margin-bottom: 8px; text-transform: uppercase;">Title</label>
          <input id="ticket-title" type="text" bind:value={newTicket.title} placeholder="Process Summary" style="width: 100%; background: #0c0c0e; border: 1px solid #2d2d33; color: #fff; padding: 12px; box-sizing: border-box; border-radius: 8px;" />
        </div>
        <div>
          <label for="ticket-desc" style="display: block; font-size: 0.75rem; color: #666; margin-bottom: 8px; text-transform: uppercase;">Full Description</label>
          <textarea id="ticket-desc" bind:value={newTicket.description} placeholder="Operational parameters..." style="width: 100%; background: #0c0c0e; border: 1px solid #2d2d33; color: #fff; padding: 12px; box-sizing: border-box; border-radius: 8px; min-height: 120px; font-family: inherit;"></textarea>
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 20px;">
          <label style="display: flex; align-items: center; gap: 10px; font-size: 0.85rem; color: #aaa; cursor: pointer;">
            <input type="checkbox" bind:checked={newTicket.skip_tools} /> Bypass Tool Dev
          </label>
          <label style="display: flex; align-items: center; gap: 10px; font-size: 0.85rem; color: #aaa; cursor: pointer;">
            <input type="checkbox" bind:checked={newTicket.skip_socials} /> Bypass Socials
          </label>
          <label style="display: flex; align-items: center; gap: 10px; font-size: 0.85rem; color: #aaa; cursor: pointer;">
            <input type="checkbox" bind:checked={newTicket.skip_image} /> Bypass Images
          </label>
        </div>
        <div style="display: flex; gap: 12px; margin-top: 12px;">
          <button class="btn btn-primary" style="flex: 1;" onclick={handleCreateTicket}>Initialize Ticket</button>
          <button class="btn" style="flex: 1;" onclick={() => showCreateTicketModal = false}>Cancel</button>
        </div>
      </div>
    </div>
  </div>
{/if}

{#if showCronModal}
  <div class="modal-overlay" role="presentation" onclick={() => showCronModal = false}>
    <div class="modal-card" role="dialog" aria-modal="true" tabindex="-1" onclick={(e) => e.stopPropagation()} onkeydown={(e) => e.stopPropagation()} style="max-width: 500px;">
      <h2 style="margin: 0 0 24px 0; font-size: 1.2rem; color: #fff;">Automated Task Configuration</h2>
      
      <div style="display: flex; flex-direction: column; gap: 20px;">
        <div>
          <label for="cron-name" style="display: block; font-size: 0.75rem; color: #666; margin-bottom: 8px; text-transform: uppercase;">Task Name</label>
          <input id="cron-name" type="text" bind:value={newCron.name} placeholder="e.g. Daily Cleanup" style="width: 100%; background: #0c0c0e; border: 1px solid #2d2d33; color: #fff; padding: 12px; box-sizing: border-box; border-radius: 8px;" />
        </div>
        <div>
          <label for="cron-schedule" style="display: block; font-size: 0.75rem; color: #666; margin-bottom: 8px; text-transform: uppercase;">Schedule (Cron)</label>
          <input id="cron-schedule" type="text" bind:value={newCron.schedule} placeholder="* * * * *" style="width: 100%; background: #0c0c0e; border: 1px solid #2d2d33; color: #fff; padding: 12px; box-sizing: border-box; border-radius: 8px;" />
        </div>
        <div>
          <label for="cron-command" style="display: block; font-size: 0.75rem; color: #666; margin-bottom: 8px; text-transform: uppercase;">Command</label>
          <input id="cron-command" type="text" bind:value={newCron.command} placeholder="e.g. echo 'hello'" style="width: 100%; background: #0c0c0e; border: 1px solid #2d2d33; color: #fff; padding: 12px; box-sizing: border-box; border-radius: 8px;" />
        </div>
        <div style="display: flex; gap: 12px; margin-top: 12px;">
          <button class="btn btn-primary" style="flex: 1;" onclick={handleCreateCron}>Configure Cron</button>
          <button class="btn" style="flex: 1;" onclick={() => showCronModal = false}>Cancel</button>
        </div>
      </div>
    </div>
  </div>
{/if}

{#if showEditTicketModal}
  <div class="modal-overlay" role="presentation" onclick={() => showEditTicketModal = false}>
    <div class="modal-card" role="dialog" aria-modal="true" tabindex="-1" onclick={(e) => e.stopPropagation()} onkeydown={(e) => e.stopPropagation()} style="max-width: 500px;">
      <h2 style="margin: 0 0 24px 0; font-size: 1.2rem; color: #fff;">Modify Ticket Details</h2>
      
      <div style="display: flex; flex-direction: column; gap: 20px;">
        <div>
          <label for="edit-title" style="display: block; font-size: 0.75rem; color: #666; margin-bottom: 8px; text-transform: uppercase;">Title</label>
          <input id="edit-title" type="text" bind:value={editedTicket.title} style="width: 100%; background: #0c0c0e; border: 1px solid #2d2d33; color: #fff; padding: 12px; box-sizing: border-box; border-radius: 8px;" />
        </div>
        <div>
          <label for="edit-desc" style="display: block; font-size: 0.75rem; color: #666; margin-bottom: 8px; text-transform: uppercase;">Full Description</label>
          <textarea id="edit-desc" bind:value={editedTicket.description} style="width: 100%; background: #0c0c0e; border: 1px solid #2d2d33; color: #fff; padding: 12px; box-sizing: border-box; border-radius: 8px; min-height: 120px; font-family: inherit;"></textarea>
        </div>
        <div>
          <label for="edit-tags" style="display: block; font-size: 0.75rem; color: #666; margin-bottom: 8px; text-transform: uppercase;">Tags (comma separated)</label>
          <input id="edit-tags" type="text" value={editedTicket.tags.join(', ')} oninput={(e: any) => editedTicket.tags = e.target.value.split(',').map((s: string) => s.trim()).filter((s: string) => s)} style="width: 100%; background: #0c0c0e; border: 1px solid #2d2d33; color: #fff; padding: 12px; box-sizing: border-box; border-radius: 8px;" />
        </div>
        <div style="display: flex; flex-wrap: wrap; gap: 20px;">
          <label style="display: flex; align-items: center; gap: 10px; font-size: 0.85rem; color: #aaa; cursor: pointer;">
            <input type="checkbox" bind:checked={editedTicket.skip_tools} /> Bypass Tool Dev
          </label>
          <label style="display: flex; align-items: center; gap: 10px; font-size: 0.85rem; color: #aaa; cursor: pointer;">
            <input type="checkbox" bind:checked={editedTicket.skip_socials} /> Bypass Socials
          </label>
          <label style="display: flex; align-items: center; gap: 10px; font-size: 0.85rem; color: #aaa; cursor: pointer;">
            <input type="checkbox" bind:checked={editedTicket.skip_image} /> Bypass Images
          </label>
        </div>
        <div style="display: flex; gap: 12px; margin-top: 12px;">
          <button class="btn btn-primary" style="flex: 1;" onclick={handleUpdateTicket}>Update Ticket</button>
          <button class="btn" style="flex: 1;" onclick={() => showEditTicketModal = false}>Cancel</button>
        </div>
      </div>
    </div>
  </div>
{/if}
