// Tracks unsaved attendance so links and the browser can warn before leaving.
let dirty = false;
export const setDirty = (v) => { dirty = v; };
export const confirmLeave = () => !dirty || (typeof window !== "undefined" && window.confirm("You have unsaved attendance changes. Leave without saving?"));
