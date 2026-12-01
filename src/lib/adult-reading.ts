import "server-only";
import { cookies } from "next/headers";

const cookieName = (slug: string) => `arrow-adult-${slug}`;

export async function hasAdultReadingConsent(slug: string) {
  return (await cookies()).get(cookieName(slug))?.value === "accepted";
}

export async function rememberAdultReadingConsent(slug: string) {
  (await cookies()).set(cookieName(slug), "accepted", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
  });
}
