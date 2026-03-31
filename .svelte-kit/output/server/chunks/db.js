import fs from "fs/promises";
import path from "path";
const DATA_DIR = path.resolve("data");
async function getEmployees() {
  const dir = path.join(DATA_DIR, "agents");
  const files = await fs.readdir(dir);
  const employees = [];
  for (const file of files) {
    if (file.endsWith(".json")) {
      const data = await fs.readFile(path.join(dir, file), "utf-8");
      employees.push(JSON.parse(data));
    }
  }
  return employees;
}
async function getEmployee(id) {
  const file = path.join(DATA_DIR, "agents", `${id}.json`);
  try {
    const data = await fs.readFile(file, "utf-8");
    return JSON.parse(data);
  } catch (e) {
    return null;
  }
}
async function getTickets() {
  const ticketsDir = path.join(DATA_DIR, "tickets");
  const states = await fs.readdir(ticketsDir);
  const tickets = [];
  for (const state of states) {
    const statePath = path.join(ticketsDir, state);
    const stat = await fs.stat(statePath);
    if (stat.isDirectory()) {
      const files = await fs.readdir(statePath);
      for (const file of files) {
        if (file.endsWith(".json")) {
          const data = await fs.readFile(path.join(statePath, file), "utf-8");
          const ticket = JSON.parse(data);
          if (ticket.state !== state) {
            ticket.state = state;
          }
          tickets.push(ticket);
        }
      }
    }
  }
  return tickets;
}
export {
  getEmployees as a,
  getEmployee as b,
  getTickets as g
};
