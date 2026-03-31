import 'dotenv/config';
import { runGeminiAgent } from './src/lib/server/barista.js';
import { getTickets } from './src/lib/server/db.js';

const SLEEP_MS = 5000;

async function main() {
  console.log('[Barista] Grounds Control Orchestrator Active (Batch Mode)');
  
  const tickets = await getTickets();
  const approvedTickets = tickets.filter(t => t.state === '1-todo' && t.human_approved === true);
  const count = approvedTickets.length;
  
  console.log(`[Barista] Found ${count} approved tickets in 1-todo.`);
  
  const iterations = Math.max(1, count);
  console.log(`[Barista] Executing ${iterations} tick(s).`);

  for (let i = 0; i < iterations; i++) {
    console.log(`[Barista] Tick ${i + 1} of ${iterations}...`);
    try {
      await runGeminiAgent();
    } catch (e) {
      console.error('[Barista] Error during tick:', e);
    }
    
    // Only sleep if we have more ticks to do
    if (i < iterations - 1) {
      await new Promise(r => setTimeout(r, SLEEP_MS));
    }
  }
  
  console.log('[Barista] Batch processing complete. Shutting down.');
  process.exit(0);
}

main();
