"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLanguage } from "@/i18n/LanguageProvider";
import type { Locale } from "@/i18n/messages";
import type { StoryTranslation } from "@/content/stories";
import { narrationText, voices, type Narrator } from "@/lib/book-audio";

type Playback = "idle" | "loading" | "playing" | "paused" | "error";

export default function BookAudio({
  book,
  contentLocale,
  page,
}: {
  book: StoryTranslation;
  contentLocale: Locale;
  page: number;
}) {
  const { t } = useLanguage();
  const [voice, setVoice] = useState<Narrator>("male");
  const [playback, setPlayback] = useState<Playback>("idle");
  const audio = useRef<HTMLAudioElement>(null);
  const playingPage = useRef<number | null>(null);
  const playAttempt = useRef(0);
  const audioUrl = useRef<string | null>(null);
  const engine = useRef<{ worker: Worker; voiceId: string } | null>(null);
  const timeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  const closeEngine = useCallback(() => {
    if (timeout.current !== null) clearTimeout(timeout.current);
    timeout.current = null;
    engine.current?.worker.terminate();
    engine.current = null;
  }, []);

  const unload = useCallback(
    (player: HTMLAudioElement) => {
      playingPage.current = null;
      playAttempt.current++;
      player.removeAttribute("src");
      player.load();
      if (audioUrl.current) URL.revokeObjectURL(audioUrl.current);
      audioUrl.current = null;
      if (timeout.current !== null) closeEngine();
    },
    [closeEngine],
  );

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
      closeEngine();
    };
  }, [closeEngine, unload]);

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
      (error: DOMException) => {
        if (attempt === playAttempt.current) {
          setPlayback(error.name === "NotAllowedError" ? "paused" : "error");
        }
      },
    );
  }

  function playPage(number: number, start = false) {
    const player = audio.current;
    if (!player) return;
    unload(player);
    const voiceId = voices[contentLocale][voice];
    if (engine.current?.voiceId !== voiceId) closeEngine();
    playingPage.current = number;
    setPlayback("loading");
    const attempt = playAttempt.current;

    function fail() {
      if (attempt !== playAttempt.current) return;
      closeEngine();
      setPlayback("error");
    }

    try {
      const worker =
        engine.current?.worker ??
        new Worker(new URL("../lib/piper.worker.ts", import.meta.url));
      engine.current = { worker, voiceId };
      worker.onerror = fail;
      worker.onmessageerror = fail;
      worker.onmessage = (event: MessageEvent<Blob | null>) => {
        if (attempt !== playAttempt.current) return;
        if (timeout.current !== null) clearTimeout(timeout.current);
        timeout.current = null;
        if (!event.data?.size) {
          fail();
          return;
        }
        audioUrl.current = URL.createObjectURL(event.data);
        player.src = audioUrl.current;
        play(player);
      };
      timeout.current = setTimeout(fail, 180_000);
      worker.postMessage({ text: narrationText(book, number, start), voiceId });
    } catch {
      fail();
    }
  }

  function playNextPage() {
    const number = playingPage.current;
    if (number === null) return;
    if (number < book.pages.length) playPage(number + 1);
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
            <button
              type="button"
              onClick={togglePause}
              disabled={playback === "loading"}
            >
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
