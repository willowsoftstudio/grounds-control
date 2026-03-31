import { getEmployeeByName, saveEmployee, getEmployees } from '$lib/server/db';
import { error, redirect } from '@sveltejs/kit';

export async function load({ params }) {
  const employee = await getEmployeeByName(params.id);
  
  if (!employee) {
    throw error(404, 'Employee not found');
  }

  const allEmployees = await getEmployees();

  return {
    employee,
    allEmployees: allEmployees.filter(e => e.id !== employee.id)
  };
}

export const actions = {
  save: async ({ request, params }) => {
    const data = await request.formData();
    const isAgent = data.get('isAgent') === 'true';
    const id = data.get('id') as string;
    
    const employee: any = {
      id: id || params.id,
      name: id || params.id,
      employee_name: data.get('employee_name'),
      role: data.get('role'),
      description: data.get('description'),
      status: data.get('status'),
      body: data.get('body'),
    };

    const output_format = data.get('output_format');
    if (output_format) {
      try {
        employee.output_format = JSON.parse(output_format as string);
      } catch (e) {
        // Fallback to raw string if not valid JSON
        employee.output_format = output_format;
      }
    }

    const delegatesRaw = data.get('delegates');
    if (delegatesRaw) {
      try {
        employee.delegates = JSON.parse(delegatesRaw as string);
      } catch (e) {
        console.error('Failed to parse delegates', e);
      }
    }

    await saveEmployee(employee);
    
    const redirectId = employee.employee_name || employee.name || employee.id;
    throw redirect(303, `/employees/${redirectId}`);
  }
};
