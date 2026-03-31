import { getTickets, getEmployees, getNetworks } from '$lib/server/db';

export async function load() {
  const tickets = await getTickets();
  const employees = await getEmployees();
  const networks = await getNetworks();
  
  const columns: Record<string, any[]> = {
    '0-backlog': [],
    '1-todo': [],
    '2-researching': [],
    '3-market-analysis': [],
    '4-building-social-media': [],
    '5-tool-development': [],
    '6-video-editing': [],
    '7-generating-images': [],
    '8-done': [],
    '9-rejected': []
  };

  for (const t of tickets) {
    if (columns[t.state]) {
      columns[t.state].push(t);
    } else {
      columns[t.state] = [t];
    }
  }

  return {
    columns,
    employees,
    networks
  };
}
