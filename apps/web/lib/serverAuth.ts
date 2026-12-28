import { cookies } from "next/headers";
import { AUTH_TOKEN_COOKIE } from "./auth";

export async function getServerAuthToken(): Promise<string | null> {
  const cookieStore = await cookies();
  return cookieStore.get(AUTH_TOKEN_COOKIE)?.value ?? null;
}
