import { useSyncExternalStore } from "react";
import { getSession, subscribe } from "../utils/session";

/** Re-renders the component whenever the user logs in/out or the stored user changes. */
export default function useSession() {
  const session = useSyncExternalStore(subscribe, getSession);
  return {
    token: session?.token ?? null,
    user: session?.user ?? null,
    isLoggedIn: Boolean(session?.token),
    isAdmin: Boolean(session?.user?.adminAccess),
  };
}
