import { localizeStory } from "@/content/stories";
import { narrate } from "@/lib/book-audio";
import { getStoredStory } from "@/lib/content-store";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { searchParams } = new URL(request.url);
  const locale = searchParams.get("lang");
  const voice = searchParams.get("voice");
  const page = Number(searchParams.get("page"));
  if (
    (locale !== "es" && locale !== "ca" && locale !== "en") ||
    (voice !== "male" && voice !== "female") ||
    !Number.isSafeInteger(page) ||
    page < 1
  ) {
    return new Response(null, { status: 400 });
  }

  const { slug } = await params;
  const source = await getStoredStory(slug);
  if (!source) return new Response(null, { status: 404 });

  const book = localizeStory(source, locale);
  const current = book.pages[page - 1];
  if (!current) return new Response(null, { status: 404 });

  const previous = book.pages[page - 2];
  const headings = page === 1 ? [book.title] : [];
  if (
    current.chapter !== (previous?.chapter ?? book.title) ||
    (page > 1 && searchParams.get("start") === "1")
  ) {
    headings.push(current.chapter);
  }

  const audio = await narrate(
    [...headings, ...current.paragraphs].join("\n\n"),
    book.contentLocale,
    voice,
  );
  return new Response(audio, {
    headers: {
      "Content-Type": "audio/mpeg",
      "Content-Length": String(audio.byteLength),
      "Content-Language": book.contentLocale,
      "Cache-Control": "no-store",
    },
  });
}
