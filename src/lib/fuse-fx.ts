/**
 * Fusion animation: the chosen cards fly from where they are to the slot of the result,
 * shrink into it, and the result appears with a short flash. Pure DOM (Web Animations API),
 * so it never touches the board state.
 */
const FLY = 300;
const POP = 280;

const tile = (uid: string) => document.querySelector<HTMLElement>('[data-uid="' + uid + '"]');

/** Call before the board changes: remembers the look and place of every material. */
export function captureMaterials(uids: string[]) {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return [];
  return uids.flatMap((uid) => {
    const node = tile(uid);
    if (!node) return [];
    const rect = node.getBoundingClientRect();
    const ghost = node.cloneNode(true) as HTMLElement;
    ghost.removeAttribute("data-uid");
    ghost.querySelectorAll("button").forEach((b) => b.remove());
    Object.assign(ghost.style, {
      position: "fixed", left: rect.left + "px", top: rect.top + "px", width: rect.width + "px", height: rect.height + "px",
      margin: "0", zIndex: "60", pointerEvents: "none", opacity: "1", animation: "none", transition: "none",
    });
    return [{ ghost, rect }];
  });
}

/** Call right after the board changed: flies the captured cards into the result tile. */
export function playFusion(materials: ReturnType<typeof captureMaterials>, resultUid: string) {
  if (!materials.length) return;
  requestAnimationFrame(() => {
    const target = tile(resultUid);
    if (!target) return;
    const to = target.getBoundingClientRect();
    const cx = to.left + to.width / 2, cy = to.top + to.height / 2;

    // The result stays hidden until the materials arrive, then pops in.
    target.animate(
      [
        { opacity: 0, transform: "scale(0.6)", offset: 0 },
        { opacity: 0, transform: "scale(0.6)", offset: FLY / (FLY + POP) },
        { opacity: 1, transform: "scale(1.1)", filter: "brightness(1.9)", offset: (FLY + POP * 0.45) / (FLY + POP) },
        { opacity: 1, transform: "scale(1)", filter: "brightness(1)", offset: 1 },
      ],
      { duration: FLY + POP, easing: "ease-out" },
    );

    const flash = document.createElement("div");
    Object.assign(flash.style, {
      position: "fixed", left: cx - to.width + "px", top: cy - to.width + "px", width: to.width * 2 + "px", height: to.width * 2 + "px",
      borderRadius: "9999px", pointerEvents: "none", zIndex: "59",
      background: "radial-gradient(circle, rgb(240 200 105 / 0.75), rgb(240 200 105 / 0.25) 40%, transparent 70%)",
    });
    document.body.appendChild(flash);
    flash.animate(
      [{ opacity: 0, transform: "scale(0.2)" }, { opacity: 1, transform: "scale(0.9)", offset: 0.55 }, { opacity: 0, transform: "scale(1.5)" }],
      { duration: POP + 140, delay: FLY - 80, easing: "ease-out", fill: "backwards" },
    ).onfinish = () => flash.remove();

    materials.forEach(({ ghost, rect }, i) => {
      document.body.appendChild(ghost);
      const dx = cx - (rect.left + rect.width / 2), dy = cy - (rect.top + rect.height / 2);
      ghost.animate(
        [
          { transform: "translate(0,0) scale(1) rotate(0deg)", opacity: 1 },
          { transform: "translate(" + dx * 0.55 + "px," + (dy * 0.55 - 14) + "px) scale(1.08) rotate(" + (i % 2 ? 5 : -5) + "deg)", opacity: 1, offset: 0.45 },
          { transform: "translate(" + dx + "px," + dy + "px) scale(0.25) rotate(0deg)", opacity: 0.2 },
        ],
        { duration: FLY, delay: i * 35, easing: "cubic-bezier(0.5, 0, 0.3, 1)", fill: "both" },
      ).onfinish = () => ghost.remove();
    });
  });
}
