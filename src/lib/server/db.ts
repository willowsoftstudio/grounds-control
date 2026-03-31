import fs from 'fs/promises';
import path from 'path';
import yaml from 'js-yaml';
import { acquireLock, releaseLock } from './locks';

const DATA_DIR = path.resolve('data');
const GEMINI_DIR = path.resolve('.gemini');

function parseMarkdown(content: string, filePath?: string) {
  // More robust regex for frontmatter that handles varying newlines and trailing content
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (match) {
    try {
      const frontmatter = yaml.load(match[1]) as any;
      const body = match[2];
      return { ...frontmatter, body };
    } catch (e) {
      console.warn(`Failed to parse YAML frontmatter in ${filePath || 'unknown file'}`);
    }
  }
  return { body: content };
}

export async function getEmployees() {
  const employees = [];

  // 1. Load specialists from .gemini/skills
  const skillsDir = path.join(GEMINI_DIR, 'skills');
  try {
    const skillFolders = await fs.readdir(skillsDir);
    for (const folder of skillFolders) {
      const skillPath = path.join(skillsDir, folder);
      const stat = await fs.stat(skillPath);
      if (stat.isDirectory()) {
        const skill = await getEmployee(folder);
        if (skill) {
          employees.push({
            id: skill.id || skill.name || folder, // Use ID from frontmatter, name from frontmatter, or folder name
            name: skill.employee_name || skill.name || folder,
            role: skill.role || 'Specialist',
            description: skill.description || '',
            status: skill.status || 'idle',
            current_ticket: skill.current_ticket || null,
            skills: skill.skills || [skill.role || 'Specialist'],
            delegates: skill.delegates || [],
            isAgent: false
          });
        }
      }
    }
  } catch (e) {
    console.warn('Could not read skills directory');
  }

  return employees;
}

export async function getEmployeeByName(name: string) {
  const employees = await getEmployees();
  // Try exact name match first, then case-insensitive, then ID match
  const found = employees.find(e => e.name === name)
             || employees.find(e => e.name.toLowerCase() === name.toLowerCase())
             || employees.find(e => e.id === name);

  if (found) {
    return getEmployee(found.id);
  }
  return null;
}

async function findEmployeeFilePath(id: string) {
    const skillsDir = path.join(GEMINI_DIR, 'skills');
    const folders = await fs.readdir(skillsDir);

    for (const folder of folders) {
        const potentialPath = path.join(skillsDir, folder, 'SKILL.md');
        try {
            await fs.access(potentialPath);
            const data = await fs.readFile(potentialPath, 'utf-8');
            const parsed = parseMarkdown(data, potentialPath);
            if (parsed.id === id || parsed.name === id || folder === id) {
                return potentialPath;
            }
        } catch(e) {}
    }
    return null;
}

export async function getEmployee(id: string) {
  const filePath = await findEmployeeFilePath(id);
  if (!filePath) return null;

  if (!await acquireLock(filePath)) return null;

  try {
    const data = await fs.readFile(filePath, 'utf-8');
    const parsed = parseMarkdown(data, filePath);
    const effectiveId = parsed.id || parsed.name || id;
    return { ...parsed, id: effectiveId, isAgent: false };
  } catch (e) {
    return null;
  } finally {
    await releaseLock(filePath);
  }
}

export async function saveEmployee(employee: any) {
  let filePath = await findEmployeeFilePath(employee.id);

  if (!filePath) {
      // Fallback to skill name folder
      filePath = path.join(GEMINI_DIR, 'skills', employee.id, 'SKILL.md');
  }

  if (!await acquireLock(filePath)) throw new Error(`Could not lock employee file for saving: ${employee.id}`);

  try {
    // If the employee object has a body, use it. Otherwise preserve existing body.
    let body = employee.body;
    if (body === undefined) {
      const existing = await getEmployee(employee.id);
      body = existing?.body || '';
    }

    // Remove body and ID from employee object to generate clean frontmatter
    // ID is implicitly derived from folder name or 'name' key
    const { body: _, isAgent: __, id: ___, ...meta } = employee;
    const frontmatter = yaml.dump(meta);
    const content = `---\n${frontmatter}---\n\n${body.trim()}`;

    await fs.writeFile(filePath, content, 'utf-8');
  } finally {
    await releaseLock(filePath);
  }
}

export async function getTickets() {
  const ticketsDir = path.join(DATA_DIR, 'tickets');
  const states = await fs.readdir(ticketsDir);
  const tickets = [];
  for (const state of states) {
    const statePath = path.join(ticketsDir, state);
    const stat = await fs.stat(statePath);
    if (stat.isDirectory()) {
      const files = await fs.readdir(statePath);
      for (const file of files) {
        if (file.endsWith('.json')) {
          const filePath = path.join(statePath, file);
          if (!await acquireLock(filePath)) continue;

          try {
            const data = await fs.readFile(filePath, 'utf-8');
            try {
              const ticket = JSON.parse(data);
              if (ticket.state !== state) {
                ticket.state = state;
              }
              tickets.push(ticket);
            } catch (parseErr) {
              console.error(`[DB] Failed to parse ticket JSON at ${filePath}:`, parseErr);
              // Optionally move the corrupt file to a 'corrupt' or 'rejected' folder
            }
          } finally {
            await releaseLock(filePath);
          }
        }
      }
    }
  }
  return tickets;
}

export async function getNetworks() {
  const networksPath = path.join(DATA_DIR, 'networks.json');
  try {
    const data = await fs.readFile(networksPath, 'utf-8');
    return JSON.parse(data);
  } catch (e) {
    return {};
  }
}

export async function claimTicket(ticketId: string, employeeId: string) {
  const tickets = await getTickets();
  const ticket = tickets.find(t => t.id === ticketId);
  if (!ticket) return null;
  if (ticket.assigned_to) return null; // Already claimed

  const employees = await getEmployees();
  const employee = employees.find(e => e.id === employeeId || e.name === employeeId);
  
  ticket.assigned_to = employee ? employee.name : employeeId;
  ticket.status = 'CLAIMED';
  ticket.claimed_at = Date.now();
  await saveTicket(ticket);
  return ticket;
}

export async function saveTicket(ticket: any) {
  const ticketsDir = path.join(DATA_DIR, 'tickets');
  const states = await fs.readdir(ticketsDir);
  const baseFileName = `${ticket.id}.json`;

  // Find where it currently lives and remove it if the state changed
  for (const state of states) {
    const statePath = path.join(ticketsDir, state);
    const stat = await fs.stat(statePath);
    if (stat.isDirectory()) {
      const filePath = path.join(statePath, baseFileName);
      try {
        await fs.access(filePath);
        if (!await acquireLock(filePath)) throw new Error(`Could not lock ticket for moving: ${ticket.id}`);
        try {
          if (state !== ticket.state) {
            await fs.unlink(filePath);
          }
        } finally {
          await releaseLock(filePath);
        }
      } catch (e) {}
    }
  }

  const newFilePath = path.join(ticketsDir, ticket.state, baseFileName);
  if (!await acquireLock(newFilePath)) throw new Error(`Could not lock ticket for writing: ${ticket.id}`);
  try {
    await fs.writeFile(newFilePath, JSON.stringify(ticket, null, 2), 'utf-8');
  } finally {
    await releaseLock(newFilePath);
  }
}
