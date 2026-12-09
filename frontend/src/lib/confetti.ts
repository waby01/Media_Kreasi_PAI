import confetti from "canvas-confetti";

const COLORS = ["#10B981", "#6366F1", "#F59E0B", "#38BDF8"];

/** Triple-burst celebration used when a game round completes. */
export function celebrate(): void {
  confetti({ particleCount: 170, spread: 80, origin: { y: 0.55 }, colors: COLORS });
  window.setTimeout(
    () =>
      confetti({
        particleCount: 90,
        angle: 60,
        spread: 70,
        origin: { x: 0, y: 0.7 },
        colors: COLORS,
      }),
    250,
  );
  window.setTimeout(
    () =>
      confetti({
        particleCount: 90,
        angle: 120,
        spread: 70,
        origin: { x: 1, y: 0.7 },
        colors: COLORS,
      }),
    420,
  );
}
