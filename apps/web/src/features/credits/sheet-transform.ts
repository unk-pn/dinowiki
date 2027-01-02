export const initialTopic = 0;
export function sheetTransform(lift: number, space: number, hover = 0, pressure = 0) {
  const x = -9.4 * lift - 3.1 * hover + 2.1 * pressure;
  const y = -3.3 * lift + 2.2 * space - 2.3 * hover + 3.3 * pressure;
  const angle = -1.6 * lift - 0.58 * hover + 0.6 * pressure;
  return `translate(${x.toFixed(3)} ${y.toFixed(3)}) rotate(${angle.toFixed(3)} 179 28)`;
}
