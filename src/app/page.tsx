import type { CatalogStory } from "@/content/stories";
import Catalog from "@/components/Catalog";
import { listStories } from "@/lib/content-store";
export const dynamic = "force-dynamic";
export default async function Home() {
  return (
    <Catalog
      books={(await listStories()).map(
        ({ translations, ...book }): CatalogStory => ({
          ...book,
          translations: Object.fromEntries(
            Object.entries(translations).map(([locale, { title, pages }]) => [
              locale,
              { title, pageCount: pages.length },
            ]),
          ),
          cover: book.cover ? `/api/covers/${book.slug}/` : undefined,
        }),
      )}
    />
  );
}
