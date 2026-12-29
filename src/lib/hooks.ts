"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};
/** False during SSR/hydration, true afterwards — gates UI that depends on localStorage. */
export const useHydrated = () => useSyncExternalStore(noop, () => true, () => false);

export const cx = (...parts: (string | false | null | undefined)[]) => parts.filter(Boolean).join(" ");
