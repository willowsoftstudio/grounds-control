import { g as getTickets, a as getEmployees } from "../../chunks/db.js";
async function load() {
  const tickets = await getTickets();
  const employees = await getEmployees();
  const columns = {
    "1-getting-research": [],
    "2-building-social-media": [],
    "3-building-website": [],
    "4-writing-scripts": [],
    "5-generating-images": [],
    "6-done": [],
    "7-approved": [],
    "8-rejected": []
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
    employees
  };
}
export {
  load
};
