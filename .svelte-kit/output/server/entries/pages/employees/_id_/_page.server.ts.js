import { b as getEmployee } from "../../../../chunks/db.js";
import { error } from "@sveltejs/kit";
async function load({ params }) {
  const employee = await getEmployee(params.id);
  if (!employee) {
    throw error(404, "Employee not found");
  }
  return {
    employee
  };
}
export {
  load
};
