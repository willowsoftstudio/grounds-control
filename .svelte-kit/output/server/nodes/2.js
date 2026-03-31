import * as server from '../entries/pages/_page.server.ts.js';

export const index = 2;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_page.svelte.js')).default;
export { server };
export const server_id = "src/routes/+page.server.ts";
export const imports = ["_app/immutable/nodes/2.CjIWSgfN.js","_app/immutable/chunks/0BXU6g0O.js","_app/immutable/chunks/B-csDKf3.js","_app/immutable/chunks/BIRuGNwx.js","_app/immutable/chunks/cHIQuFCI.js","_app/immutable/chunks/BNr83QDj.js","_app/immutable/chunks/En4Uf7Ep.js"];
export const stylesheets = ["_app/immutable/assets/2.BCql8KcI.css"];
export const fonts = [];
