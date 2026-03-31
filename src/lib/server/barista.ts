import 'dotenv/config';
import { getTickets, saveTicket, getEmployees, claimTicket } from './db';
import { exec } from 'child_process';
import { promisify } from 'util';

const execPromise = promisify(exec);

export async function runGeminiAgent() {
    console.log(`[Barista] Spawning Gemini.`);

    // Minimalist prompt - all logic is delegated to the SKILL.md
    const prompt = `Check the state of the kanban with /skill orchestration and examine the ticket board for work you are able to do.`;

    const command = `gemini --prompt "${prompt.replace(/"/g, '\\"')}" --yolo`;

    try {
        const { stdout } = await execPromise(command);
        console.log(`[Barista] Completed. ${stdout}`);
    } catch (error: any) {
        console.error(`[Barista] Error: ${error.message}`, error);
    }
}
