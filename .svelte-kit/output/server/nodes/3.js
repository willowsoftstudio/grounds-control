import * as server from '../entries/pages/employees/_id_/_page.server.ts.js';

export const index = 3;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/employees/_id_/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/employees/[id]/+page.server.ts";
export const imports = ["_app/immutable/nodes/3.D-BPjL63.js","_app/immutable/chunks/0BXU6g0O.js","_app/immutable/chunks/B-csDKf3.js","_app/immutable/chunks/BIRuGNwx.js","_app/immutable/chunks/En4Uf7Ep.js"];
export const stylesheets = ["_app/immutable/assets/3.D-kxM_lJ.css"];
export const fonts = [];
