

export const index = 0;
let component_cache;
export const component = async () => component_cache ??= (await import('../entries/pages/_layout.svelte.js')).default;
export const imports = ["_app/immutable/nodes/0.BYXwBnQ5.js","_app/immutable/chunks/0BXU6g0O.js","_app/immutable/chunks/B-csDKf3.js","_app/immutable/chunks/BNr83QDj.js"];
export const stylesheets = [];
export const fonts = [];
