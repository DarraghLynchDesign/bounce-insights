// Short ids that are unique within a build, for SVG defs (filters, gradients) on components that can
// appear several times on one page.
let n = 0;
export const uid = (prefix: string) => `${prefix}-${(++n).toString(36)}`;
