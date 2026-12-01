import { notFound, redirect } from "next/navigation";
import { getStoredStory } from "@/lib/content-store";
import AdultReadingGate from "@/components/AdultReadingGate";
import {
  hasAdultReadingConsent,
  rememberAdultReadingConsent,
} from "@/lib/adult-reading";
import Reader from "@/components/Reader";
import { languages } from "@/i18n/messages";
export const dynamic = "force-dynamic";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return {
    title: (await getStoredStory(slug))?.title ?? "Historia no encontrada",
  };
}
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ lang?: string | string[] }>;
}) {
  const { slug } = await params;
  const story = await getStoredStory(slug);
  if (!story) notFound();
  if (story.adultOnly && !(await hasAdultReadingConsent(slug))) {
    const { lang } = await searchParams;
    const readerUrl =
      typeof lang === "string" && Object.hasOwn(languages, lang)
        ? `/leer/${slug}/?lang=${lang}`
        : `/leer/${slug}/`;
    async function confirm(formData: FormData) {
      "use server";
      if (formData.get("adultConsent") !== "accepted") return;
      if (!(await getStoredStory(slug))?.adultOnly) return;
      await rememberAdultReadingConsent(slug);
      redirect(readerUrl);
    }
    return <AdultReadingGate title={story.title} confirm={confirm} />;
  }
  return <Reader story={{ ...story, cover: undefined }} />;
}
