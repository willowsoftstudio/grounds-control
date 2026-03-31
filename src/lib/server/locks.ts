import fs from 'fs/promises';

const LOCK_EXPIRATION_MS = 10000; // 10 seconds
const RETRY_INTERVAL_MS = 100;

export async function acquireLock(filePath: string, timeoutMs: number = 5000): Promise<boolean> {
  const lockPath = `${filePath}.lock`;
  const startTime = Date.now();

  while (Date.now() - startTime < timeoutMs) {
    try {
      // Try to create the lock file. 'wx' means fail if it exists.
      await fs.writeFile(lockPath, Date.now().toString(), { flag: 'wx' });
      return true;
    } catch (e: any) {
      if (e.code === 'EEXIST') {
        // Check if the lock is expired
        try {
          const lockContent = await fs.readFile(lockPath, 'utf-8');
          const lockTime = parseInt(lockContent, 10);
          if (Date.now() - lockTime > LOCK_EXPIRATION_MS) {
            console.warn(`[Lock] Found expired lock for ${filePath}, breaking it.`);
            await fs.unlink(lockPath);
            continue; // Try again immediately after breaking
          }
        } catch (readErr) {
          // Lock might have been deleted by the owner while we were reading
        }
      }
      // Wait before retrying
      await new Promise(r => setTimeout(r, RETRY_INTERVAL_MS));
    }
  }

  console.error(`[Lock] Failed to acquire lock for ${filePath} after ${timeoutMs}ms`);
  return false;
}

export async function releaseLock(filePath: string): Promise<void> {
  const lockPath = `${filePath}.lock`;
  try {
    await fs.unlink(lockPath);
  } catch (e: any) {
    if (e.code !== 'ENOENT') {
      console.error(`[Lock] Failed to release lock for ${filePath}:`, e);
    }
  }
}
