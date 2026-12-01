import { notFound, redirect } from "next/navigation";
import { getStoredStory } from "@/lib/content-store";
import AdultReadingGate from "@/components/AdultReadingGate";
import {
  hasAdultReadingConsent,
  rememberAdultReadingConsent,
} from "@/lib/adult-reading";
import Reader from "@/components/Reader";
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
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const story = await getStoredStory(slug);
  if (!story) notFound();
  if (story.adultOnly && !(await hasAdultReadingConsent(slug))) {
    async function confirm(formData: FormData) {
      "use server";
      if (formData.get("adultConsent") !== "accepted") return;
      if (!(await getStoredStory(slug))?.adultOnly) return;
      await rememberAdultReadingConsent(slug);
      redirect(`/leer/${slug}/`);
    }
    return <AdultReadingGate title={story.title} confirm={confirm} />;
  }
  return <Reader story={{ ...story, cover: undefined }} />;
}
