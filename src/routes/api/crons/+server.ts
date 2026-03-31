import { json } from '@sveltejs/kit';
import fs from 'fs';
import path from 'path';

const CRONS_DIR = path.resolve('data/crons');

export async function POST({ request }) {
  try {
    const { name, schedule, command, enabled } = await request.json();

    if (!name || !schedule || !command) {
      return json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Ensure crons directory exists
    if (!fs.existsSync(CRONS_DIR)) {
      fs.mkdirSync(CRONS_DIR, { recursive: true });
    }

    const fileName = `${name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}.json`;
    const filePath = path.join(CRONS_DIR, fileName);

    const cronConfig = {
      name,
      schedule,
      command,
      enabled: enabled ?? true
    };

    fs.writeFileSync(filePath, JSON.stringify(cronConfig, null, 2));

    return json({ success: true, fileName });
  } catch (error) {
    console.error('Error creating cron:', error);
    return json({ error: 'Failed to create cron' }, { status: 500 });
  }
}
