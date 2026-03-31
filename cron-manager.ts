import cron from 'node-cron';
import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';
import 'dotenv/config';

const CRONS_DIR = path.resolve('data/crons');
const PID_FILE = path.resolve('.cron-manager.pid');

interface CronJobConfig {
  name: string;
  schedule: string;
  command: string;
  enabled: boolean;
}

const scheduledJobs = new Map<string, cron.ScheduledTask>();

function loadCrons() {
  console.log('[CronManager] Loading crons from', CRONS_DIR);
  const files = fs.readdirSync(CRONS_DIR).filter(f => f.endsWith('.json'));
  
  // Stop existing jobs that are no longer in the directory or updated
  for (const [name, job] of scheduledJobs.entries()) {
    if (!files.includes(`${name}.json`)) {
      console.log(`[CronManager] Stopping removed job: ${name}`);
      job.stop();
      scheduledJobs.delete(name);
    }
  }

  for (const file of files) {
    const filePath = path.join(CRONS_DIR, file);
    const jobName = path.basename(file, '.json');
    
    try {
      const config: CronJobConfig = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
      
      if (!config.enabled) {
        if (scheduledJobs.has(jobName)) {
          console.log(`[CronManager] Stopping disabled job: ${jobName}`);
          scheduledJobs.get(jobName)?.stop();
          scheduledJobs.delete(jobName);
        }
        continue;
      }

      // If job already exists, stop it and reschedule (in case schedule changed)
      if (scheduledJobs.has(jobName)) {
        scheduledJobs.get(jobName)?.stop();
      }

      console.log(`[CronManager] Scheduling job: ${jobName} (${config.schedule})`);
      const task = cron.schedule(config.schedule, () => {
        console.log(`[CronManager] Executing ${jobName}: ${config.command}`);
        exec(config.command, (error, stdout, stderr) => {
          if (error) {
            console.error(`[CronManager] Error executing ${jobName}:`, error);
          }
          if (stdout) console.log(`[${jobName} stdout]: ${stdout.trim()}`);
          if (stderr) console.error(`[${jobName} stderr]: ${stderr.trim()}`);
        });
      });
      
      scheduledJobs.set(jobName, task);
    } catch (e) {
      console.error(`[CronManager] Failed to load cron ${file}:`, e);
    }
  }
}

function main() {
  // Save PID
  fs.writeFileSync(PID_FILE, process.pid.toString());
  
  loadCrons();

  // Watch for changes in the crons directory
  fs.watch(CRONS_DIR, (eventType, filename) => {
    if (filename && filename.endsWith('.json')) {
      console.log(`[CronManager] Detected ${eventType} on ${filename}, reloading...`);
      loadCrons();
    }
  });

  console.log('[CronManager] Background process active');
  
  // Keep process alive
  process.on('SIGINT', () => {
    console.log('[CronManager] Shutting down...');
    for (const job of scheduledJobs.values()) {
      job.stop();
    }
    if (fs.existsSync(PID_FILE)) fs.unlinkSync(PID_FILE);
    process.exit();
  });
}

main();
