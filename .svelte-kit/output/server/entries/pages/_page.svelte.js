import { a0 as ensure_array_like, a1 as attr, e as escape_html } from "../../chunks/index.js";
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { data } = $$props;
    let columns = data.columns;
    let employees = data.employees;
    $$renderer2.push(`<h1>Grounds Control Command Center</h1> <h2>The Office</h2> <div class="office svelte-1uha8ag"><!--[-->`);
    const each_array = ensure_array_like(employees);
    for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
      let employee = each_array[$$index];
      $$renderer2.push(`<a class="agent svelte-1uha8ag"${attr("href", `/employees/${employee.id}`)}><div class="name svelte-1uha8ag">${escape_html(employee.name)}</div> <div class="status">${escape_html(employee.status)}</div> <div class="role">${escape_html(employee.role)}</div></a>`);
    }
    $$renderer2.push(`<!--]--></div> <h2>Factory Floor (Kanban)</h2> <div class="kanban svelte-1uha8ag"><!--[-->`);
    const each_array_1 = ensure_array_like(Object.entries(columns));
    for (let $$index_2 = 0, $$length = each_array_1.length; $$index_2 < $$length; $$index_2++) {
      let [state, tickets] = each_array_1[$$index_2];
      $$renderer2.push(`<div class="column svelte-1uha8ag"><div class="column-title svelte-1uha8ag">${escape_html(state.replace(/^\d+-/, "").replace(/-/g, " "))}</div> <!--[-->`);
      const each_array_2 = ensure_array_like(tickets);
      for (let $$index_1 = 0, $$length2 = each_array_2.length; $$index_1 < $$length2; $$index_1++) {
        let ticket = each_array_2[$$index_1];
        $$renderer2.push(`<div class="ticket svelte-1uha8ag"><h3 class="svelte-1uha8ag">${escape_html(ticket.title)}</h3> <p class="svelte-1uha8ag">${escape_html(ticket.description)}</p></div>`);
      }
      $$renderer2.push(`<!--]--> `);
      if (tickets.length === 0) {
        $$renderer2.push("<!--[0-->");
        $$renderer2.push(`<div class="ticket svelte-1uha8ag" style="opacity: 0.5; border-style: dashed;">No tasks</div>`);
      } else {
        $$renderer2.push("<!--[-1-->");
      }
      $$renderer2.push(`<!--]--></div>`);
    }
    $$renderer2.push(`<!--]--></div>`);
  });
}
export {
  _page as default
};
