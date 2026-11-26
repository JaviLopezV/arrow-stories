"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { Locale } from "@/i18n/messages";
import type { Narrator } from "@/lib/book-audio";

type Playback = "idle" | "loading" | "playing" | "paused" | "error";

export default function BookAudio({
  slug,
  contentLocale,
  page,
  pageCount,
}: {
  slug: string;
  contentLocale: Locale;
  page: number;
  pageCount: number;
}) {
  const { t } = useLanguage();
  const [voice, setVoice] = useState<Narrator>("male");
  const [playback, setPlayback] = useState<Playback>("idle");
  const audio = useRef<HTMLAudioElement>(null);
  const playingPage = useRef<number | null>(null);
  const playAttempt = useRef(0);

  const unload = useCallback((player: HTMLAudioElement) => {
    playingPage.current = null;
    playAttempt.current++;
    player.removeAttribute("src");
    player.load();
  }, []);

  useEffect(() => {
    const player = audio.current;
    if (!player) return;

    const stopOnPageHide = () => {
      unload(player);
      setPlayback("idle");
    };

    window.addEventListener("pagehide", stopOnPageHide);
    return () => {
      window.removeEventListener("pagehide", stopOnPageHide);
      unload(player);
    };
  }, [unload]);

  function stop() {
    const player = audio.current;
    if (!player) return;
    unload(player);
    setPlayback("idle");
  }

  function play(player: HTMLAudioElement) {
    const attempt = ++playAttempt.current;
    setPlayback("loading");
    void player.play().then(
      () => {
        if (attempt === playAttempt.current) setPlayback("playing");
      },
      () => {
        if (attempt === playAttempt.current) setPlayback("error");
      },
    );
  }

  function playPage(number: number, start = false) {
    const player = audio.current;
    if (!player) return;
    const params = new URLSearchParams({
      lang: contentLocale,
      voice,
      page: String(number),
    });
    if (start) params.set("start", "1");
    playingPage.current = number;
    player.src = `/api/books/${encodeURIComponent(slug)}/audio/?${params}`;
    play(player);
  }

  function playNextPage() {
    const number = playingPage.current;
    if (number === null) return;
    if (number < pageCount) playPage(number + 1);
    else stop();
  }

  function togglePause() {
    const player = audio.current;
    if (!player) return;
    if (playback === "paused") {
      play(player);
    } else {
      playAttempt.current++;
      player.pause();
      setPlayback("paused");
    }
  }

  const active = ["loading", "playing", "paused"].includes(playback);
  return (
    <div className="book-audio">
      <audio
        ref={audio}
        preload="none"
        onEnded={playNextPage}
        onError={(event) => {
          if (playingPage.current !== null && event.currentTarget.error) {
            setPlayback("error");
          }
        }}
      />
      <div className="reader-settings">
        <button type="button" onClick={() => playPage(1)}>
          {t.audioPlay}
        </button>
        <button type="button" onClick={() => playPage(page, true)}>
          {t.audioFromPage} {page}
        </button>
        <label>
          {t.audioVoice}
          <select
            value={voice}
            disabled={active}
            onChange={(event) =>
              setVoice(event.target.value === "female" ? "female" : "male")
            }
          >
            <option value="male">{t.audioMale}</option>
            <option value="female">{t.audioFemale}</option>
          </select>
        </label>
        {active && (
          <>
            <button type="button" onClick={togglePause}>
              {playback === "paused" ? t.audioResume : t.audioPause}
            </button>
            <button type="button" onClick={stop}>
              {t.audioStop}
            </button>
          </>
        )}
      </div>
      <div role="status">
        {playback === "loading" && t.audioLoading}
        {playback === "error" && t.audioError}
      </div>
    </div>
  );
}
