import type { StoryTranslation } from "@/content/stories";

export type Narrator = "male" | "female";

export const voices = {
  es: { male: "es_ES-sharvard-medium", female: "es_ES-mls_9972-low" },
  ca: { male: "ca_ES-upc_pau-x_low", female: "ca_ES-upc_ona-medium" },
  en: { male: "en_US-hfc_male-medium", female: "en_US-hfc_female-medium" },
};

export function narrationText(
  book: StoryTranslation,
  page: number,
  start: boolean,
) {
  const current = book.pages[page - 1];
  const previous = book.pages[page - 2];
  const headings = page === 1 ? [book.title] : [];
  if (
    current.chapter !== (previous?.chapter ?? book.title) ||
    (page > 1 && start)
  ) {
    headings.push(current.chapter);
  }
  return [...headings, ...current.paragraphs].join("\n\n");
}
