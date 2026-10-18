"use client";

import { useReducedMotion } from "motion/react";
import { useSyncExternalStore } from "react";

const subscribeNever = () => () => {};
const isClient = () => true;
const isServer = () => false;

/**
 * `prefers-reduced-motion`, but only once hydrated: `false` on the server and
 * during hydration, the real preference on the render straight after.
 *
 * Use this, not motion's `useReducedMotion`, whenever the answer changes
 * markup: a class, a branch, an attribute. The server cannot know the
 * preference and renders as if motion is allowed, while on a reduced-motion
 * machine the bare hook already reports `true` during hydration. React does not
 * patch attributes on a hydration mismatch, so the server's classes stuck. In
 * the road route that left every sign unlit, which was exactly the case meant
 * to show them all lit.
 *
 * `useSyncExternalStore` with a server snapshot of `false` is what makes the
 * switch an ordinary re-render after hydration rather than a mismatch.
 */
export function useSafeReducedMotion(): boolean {
  const prefersReducedMotion = useReducedMotion();
  const hydrated = useSyncExternalStore(subscribeNever, isClient, isServer);
  return hydrated && (prefersReducedMotion ?? false);
}
