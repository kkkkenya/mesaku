/**
 * Outline of a spur gear centred on 0,0. Gears that share a `module` mesh:
 * pitch radius = teeth * module / 2, so centre distance is the sum of two radii.
 */
export const pitchRadius = (teeth: number, module: number) => (teeth * module) / 2;

export function gearPath(teeth: number, module: number): string {
  const r = pitchRadius(teeth, module);
  const tip = r + module * 0.92;
  const root = r - module * 1.15;
  const step = (Math.PI * 2) / teeth;
  const at = (radius: number, angle: number) =>
    `${(radius * Math.cos(angle)).toFixed(2)} ${(radius * Math.sin(angle)).toFixed(2)}`;
  let d = "";
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    d += `${i === 0 ? "M" : "L"}${at(root, a - step * 0.32)}`;
    d += `L${at(r, a - step * 0.235)}`;
    d += `L${at(tip, a - step * 0.12)}`;
    d += `A${tip.toFixed(2)} ${tip.toFixed(2)} 0 0 1 ${at(tip, a + step * 0.12)}`;
    d += `L${at(r, a + step * 0.235)}`;
    d += `L${at(root, a + step * 0.32)}`;
    d += `A${root.toFixed(2)} ${root.toFixed(2)} 0 0 1 ${at(root, a + step * 0.68)}`;
  }
  return `${d}Z`;
}
