import { Mp3Encoder } from "@breezystack/lamejs";
import { execFile } from "node:child_process";
import { resolve } from "node:path";
import type { Locale } from "@/i18n/messages";
import voices from "../../scripts/piper-voices.json";

export type Narrator = keyof (typeof voices)["es"];

function synthesize(text: string, locale: Locale, narrator: Narrator) {
  const voice = voices[locale][narrator];
  const python = process.env.PIPER_PYTHON || resolve(".piper/venv/bin/python");
  const model = resolve(
    process.env.PIPER_MODELS_DIRECTORY || ".piper/models",
    `${voice.model}.onnx`,
  );
  const args = [resolve("scripts/piper-narrate.py"), model];
  if ("speaker" in voice) args.push(String(voice.speaker));

  return new Promise<Buffer>((resolve, reject) => {
    const child = execFile(
      python,
      args,
      { encoding: "buffer", maxBuffer: 32 * 1024 * 1024, timeout: 30_000 },
      (error, stdout) => {
        if (error) reject(error);
        else resolve(stdout);
      },
    );
    child.stdin?.on("error", reject);
    child.stdin?.end(text, "utf8");
  });
}

export async function narrate(
  text: string,
  locale: Locale,
  narrator: Narrator,
) {
  const wav = await synthesize(text, locale, narrator);

  // Piper writes mono 16-bit PCM using Python's canonical WAV header.
  const sampleRate = wav.readUInt32LE(24);
  const sampleCount = wav.readUInt32LE(40) / 2;
  const encoder = new Mp3Encoder(1, sampleRate, 48);
  const samples = new Int16Array(1152);
  const frames: Buffer[] = [];
  for (let offset = 0; offset < sampleCount; offset += samples.length) {
    const count = Math.min(samples.length, sampleCount - offset);
    for (let i = 0; i < count; i++) {
      samples[i] = wav.readInt16LE(44 + (offset + i) * 2);
    }
    frames.push(Buffer.from(encoder.encodeBuffer(samples.subarray(0, count))));
  }
  frames.push(Buffer.from(encoder.flush()));
  return new Uint8Array(Buffer.concat(frames));
}
