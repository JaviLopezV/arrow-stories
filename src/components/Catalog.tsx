"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { genreCover, isGenre } from "@/content/genres";
import { languages, type Locale } from "@/i18n/messages";
import { useEffect, useState } from "react";
import {
  type CatalogStory,
  progressKey,
  lastReadKey,
  localizeStory,
} from "@/content/stories";
import { LanguageSwitcher, useLanguage } from "@/i18n/LanguageProvider";
function normalizeSearch(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

export default function Catalog({ books }: { books: CatalogStory[] }) {
  const { locale, t } = useLanguage();
  useEffect(() => {
    document.title = `Arrow Stories · ${t.waiting}`;
  }, [t.waiting]);
  const [lastReadSlug, setLastReadSlug] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);
  const [contentLanguage, setContentLanguage] = useState<Locale | "all">("all");
  const [author, setAuthor] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    function updateLastRead() {
      try {
        setLastReadSlug(localStorage.getItem(lastReadKey));
      } catch {
        setLastReadSlug(null);
      }
    }
    function onStorage(event: StorageEvent) {
      if (event.key === lastReadKey || event.key === null) updateLastRead();
    }
    updateLastRead();
    window.addEventListener("pageshow", updateLastRead);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("pageshow", updateLastRead);
      window.removeEventListener("storage", onStorage);
    };
  }, []);
  const lastRead = books.find((book) => book.slug === lastReadSlug);
  const featured = lastRead ?? books.find((book) => book.source) ?? books[0];
  const story = featured && localizeStory(featured, locale);
  useEffect(() => {
    if (!story) return;
    try {
      const n = Number(localStorage.getItem(progressKey(story.slug)));
      setProgress(
        Number.isInteger(n) && n >= 1 && n <= story.pageCount ? n : 0,
      );
    } catch {
      setProgress(0);
    }
  }, [story?.slug, story?.pageCount]);
  const searchParams = useSearchParams();
  const selectedGenre = searchParams.get("genre");
  const browseAll = searchParams.get("view") === "books";
  const booksByGenre = new Map<string, CatalogStory[]>();
  for (const book of books) {
    const category = booksByGenre.get(book.genre);
    if (category) category.push(book);
    else booksByGenre.set(book.genre, [book]);
  }

  const categoryBooks =
    selectedGenre === null ? undefined : booksByGenre.get(selectedGenre);
  const categories = Array.from(booksByGenre, ([genre, entries]) => ({
    genre,
    label: isGenre(genre) ? t[genre] : genre,
    count: entries.length,
  })).sort((a, b) => a.label.localeCompare(b.label, locale));
  const category = categories.find(({ genre }) => genre === selectedGenre);
  const scope = categoryBooks ?? books;
  const authors = [...new Set(scope.map((book) => book.author))].sort((a, b) =>
    a.localeCompare(b, locale),
  );
  const terms = normalizeSearch(query.trim()).split(/\s+/).filter(Boolean);
  const hasFilters = Boolean(
    author || contentLanguage !== "all" || terms.length,
  );
  const showBooks = Boolean(category || browseAll || hasFilters);
  const visibleBooks = showBooks
    ? scope.flatMap((book) => {
        if (author && book.author !== author) return [];
        const preferred = localizeStory(
          book,
          contentLanguage === "all" ? locale : contentLanguage,
        );
        const availableLocales =
          contentLanguage === "all"
            ? [preferred.contentLocale, ...(Object.keys(languages) as Locale[])]
            : [contentLanguage];
        const matchingLocale = availableLocales.find((language) => {
          const translation = book.translations[language];
          if (!translation) return false;
          const text = normalizeSearch(`${translation.title} ${book.author}`);
          return terms.every((term) => text.includes(term));
        });
        return matchingLocale ? [localizeStory(book, matchingLocale)] : [];
      })
    : [];

  function resetSearch() {
    setAuthor("");
    setContentLanguage("all");
    setQuery("");
  }

  return (
    <>
      <header className="header">
        <Link className="brand" href="/" aria-label={t.home}>
          <span>◒</span> Arrow Stories
        </Link>
        <nav aria-label={t.navigation}>
          <a className="active" href="#biblioteca">
            {t.explore}
          </a>
          <a href="#sobre">{t.project}</a>
        </nav>
        <LanguageSwitcher />
      </header>
      <main>
        {story && (
          <section className="hero">
            <div className="hero-art" />
            <div className="hero-shade" />
            <div className="hero-content">
              <p className="eyebrow">{lastRead ? t.lastRead : t.featured}</p>
              <h1 lang={story.contentLocale}>{story.title}</h1>
              <p className="hero-kicker">
                {story.author}
                {story.collection && ` · ${story.collection}`}
              </p>
              <div className="metadata">
                <span>
                  {isGenre(story.genre) ? t[story.genre] : story.genre}
                </span>
                <i />
                {story.pageCount} {t.pages}
                <i />
                {t.free}
                {story.adultOnly && (
                  <>
                    <i />
                    +18
                  </>
                )}
              </div>
              <div className="hero-actions">
                <Link className="button primary" href={`/leer/${story.slug}`}>
                  {lastRead || progress ? t.continue : t.start}
                </Link>
                <a className="text-button" href="#biblioteca">
                  {t.exploreLibrary}
                </a>
              </div>
            </div>
          </section>
        )}
        <section id="biblioteca" className="library">
          <div className="section-heading">
            <div>
              <p className="eyebrow">{t.library}</p>
              <h2>
                {t.waiting}
                <span>.</span>
              </h2>
            </div>
            <span className="catalog-total">
              {books.length.toLocaleString(locale)}{" "}
              {books.length === 1 ? t.book : t.books}
            </span>
          </div>
          <div className="library-toolbar">
            <label className="catalog-search">
              <span>{t.search}</span>
              <input
                type="search"
                placeholder={t.searchPlaceholder}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
            <div className="library-search-controls">
              <label className="library-language">
                {t.filterAuthor}
                <select
                  value={author}
                  onChange={(e) => setAuthor(e.target.value)}
                >
                  <option value="">{t.allAuthors}</option>
                  {authors.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="library-language">
                {t.filterLanguage}
                <select
                  value={contentLanguage}
                  onChange={(e) =>
                    setContentLanguage(e.target.value as Locale | "all")
                  }
                >
                  <option value="all">{t.allLanguages}</option>
                  {Object.entries(languages).map(([key, name]) => (
                    <option key={key} value={key}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="library-results">
            <nav aria-label={t.library}>
              <Link
                href="/#biblioteca"
                aria-current={!category && !browseAll ? "page" : undefined}
                onClick={resetSearch}
              >
                {t.allGenres}
              </Link>
              <Link
                href="/?view=books#biblioteca"
                aria-current={browseAll && !category ? "page" : undefined}
                onClick={resetSearch}
              >
                {t.allBooks}
              </Link>
            </nav>
            {category && <h3>{category.label}</h3>}
            {showBooks && (
              <span role="status" aria-atomic="true">
                {visibleBooks.length.toLocaleString(locale)}{" "}
                {visibleBooks.length === 1 ? t.book : t.books}
              </span>
            )}
            {hasFilters && (
              <button type="button" onClick={resetSearch}>
                {t.clearFilters}
              </button>
            )}
          </div>
          {showBooks ? (
            <div className="story-grid">
              {visibleBooks.map((book) => (
                <BookCard key={book.slug} book={book} />
              ))}
            </div>
          ) : (
            <ul className="story-grid genre-grid" aria-label={t.allGenres}>
              {categories.map(({ genre, label, count }) => (
                <li key={genre}>
                  <Link
                    className="genre-card"
                    href={`/?${new URLSearchParams({ genre })}#biblioteca`}
                  >
                    <span className="genre-card-copy">
                      <span className="genre-card-title">{label}</span>
                      <span>
                        {count.toLocaleString(locale)}{" "}
                        {count === 1 ? t.book : t.books}
                      </span>
                    </span>
                    <span
                      className={`genre-art ${isGenre(genre) ? genreCover[genre] : ""}`}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {(showBooks ? !visibleBooks.length : !categories.length) && (
            <p className="empty" role="status">
              {t.empty}
            </p>
          )}
          <div className="library-bottom">
            <a href="#">{t.top}</a>
          </div>
        </section>
        <section id="sobre" className="about">
          <span className="about-symbol">✳</span>
          <p>
            {t.forThose}
            <br />
            <em>{t.oneMore}</em>
          </p>
          <div>
            {t.about}
            <span>{t.open}</span>
          </div>
        </section>
      </main>
    </>
  );
}

function BookCard({
  book,
}: {
  book: ReturnType<typeof localizeStory<{ title: string; pageCount: number }>>;
}) {
  const { t } = useLanguage();
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    try {
      const value = Number(localStorage.getItem(progressKey(book.slug)));
      setProgress(
        Number.isInteger(value) && value >= 1
          ? Math.min(value, book.pageCount)
          : 0,
      );
    } catch {
      setProgress(0);
    }
  }, [book.slug, book.pageCount]);
  const genre = isGenre(book.genre) ? book.genre : undefined;
  const art = genre ? genreCover[genre] : "";
  const genreLabel = genre ? t[genre] : book.genre;
  return (
    <Link
      href={`/leer/${book.slug}/?lang=${book.contentLocale}`}
      className="story-card"
    >
      <div
        aria-hidden="true"
        className={`cover ${art} ${book.cover ? "uploaded-cover" : ""}`}
      >
        {book.cover && <img src={book.cover} alt="" loading="lazy" />}
        <div className="cover-type">
          <small>{book.author}</small>
          <span className="cover-title" lang={book.contentLocale}>
            {book.title}
          </span>
          <span className="cover-genre">{genreLabel}</span>
        </div>
        {progress > 0 && (
          <div
            className="cover-progress"
            style={{ width: `${(progress / book.pageCount) * 100}%` }}
          />
        )}
      </div>
      <div className="card-meta">
        <span>
          {genreLabel}
          {book.adultOnly && " · +18"}
        </span>
        <span>
          {book.pageCount} {t.pages}
        </span>
      </div>
      <h3 lang={book.contentLocale}>{book.title}</h3>
      <p>{progress ? `${t.resumePage} ${progress}` : book.author}</p>
    </Link>
  );
}
