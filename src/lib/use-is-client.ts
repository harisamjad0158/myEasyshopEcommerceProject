import { useSyncExternalStore } from "react";

const subscribe = () => () => {};

/**
 * True only after hydration on the client. Used to render values that come
 * from localStorage-backed Redux state without hydration mismatches.
 */
export const useIsClient = () =>
  useSyncExternalStore(
    subscribe,
    () => true,
    () => false
  );
