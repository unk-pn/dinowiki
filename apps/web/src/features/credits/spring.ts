export function spring(position = 0) {
  return { position, goal: position, velocity: 0 };
}
type Spring = ReturnType<typeof spring>;
export function settle(field: Spring) {
  field.position = field.goal;
  field.velocity = 0;
}

// Exact underdamped solution. A new goal leaves both initial conditions intact.
export function advance(field: Spring, seconds: number, frequency = 20) {
  const damping = 0.89;
  const rate = frequency * damping;
  const oscillation = frequency * Math.sqrt(1 - damping * damping);
  const offset = field.position - field.goal;
  const decay = Math.exp(-rate * seconds);
  const coefficient = (field.velocity + rate * offset) / oscillation;
  const cosine = Math.cos(oscillation * seconds);
  const sine = Math.sin(oscillation * seconds);
  const next = offset * cosine + coefficient * sine;
  field.position = field.goal + decay * next;
  field.velocity = decay * ((-offset * sine + coefficient * cosine) * oscillation - rate * next);
  if (Math.abs(field.velocity) > 0.009 || Math.abs(field.position - field.goal) > 0.0007)
    return true;
  settle(field);
  return false;
}
