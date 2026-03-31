import { e as escape_html, a0 as ensure_array_like } from "../../../../chunks/index.js";
function _page($$renderer, $$props) {
  $$renderer.component(($$renderer2) => {
    let { data } = $$props;
    let employee = data.employee;
    $$renderer2.push(`<a href="/" class="back svelte-1twwlea">&lt; Back to Office</a> <h1>Employee File: ${escape_html(employee.name)}</h1> <div class="profile svelte-1twwlea"><div class="field svelte-1twwlea"><span class="label svelte-1twwlea">ID</span> <div class="value svelte-1twwlea">${escape_html(employee.id)}</div></div> <div class="field svelte-1twwlea"><span class="label svelte-1twwlea">Role</span> <div class="value svelte-1twwlea">${escape_html(employee.role)}</div></div> <div class="field svelte-1twwlea"><span class="label svelte-1twwlea">Status</span> <div class="value svelte-1twwlea">${escape_html(employee.status)}</div></div> <div class="field svelte-1twwlea"><span class="label svelte-1twwlea">Current Ticket</span> <div class="value svelte-1twwlea">${escape_html(employee.current_ticket || "None")}</div></div> <div class="field svelte-1twwlea"><span class="label svelte-1twwlea">Skills</span> <div class="skills svelte-1twwlea"><!--[-->`);
    const each_array = ensure_array_like(employee.skills);
    for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
      let skill = each_array[$$index];
      $$renderer2.push(`<span class="skill svelte-1twwlea">${escape_html(skill)}</span>`);
    }
    $$renderer2.push(`<!--]--></div></div></div>`);
  });
}
export {
  _page as default
};
