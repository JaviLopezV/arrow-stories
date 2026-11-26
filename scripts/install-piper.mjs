import { execFileSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  renameSync,
  rmSync,
} from "node:fs";
import { resolve } from "node:path";

const environment = resolve(".piper", "venv");
const python = resolve(environment, "bin", "python");
const models = resolve(process.env.PIPER_MODELS_DIRECTORY || ".piper/models");
const voices = JSON.parse(
  readFileSync(new URL("./piper-voices.json", import.meta.url), "utf8"),
);
const modelNames = new Set(
  Object.values(voices).flatMap((narrators) =>
    Object.values(narrators).map(({ model }) => model),
  ),
);

execFileSync(process.env.PYTHON || "python3", ["-m", "venv", environment], {
  stdio: "inherit",
});
execFileSync(python, ["-m", "pip", "install", "piper-tts==1.4.1"], {
  stdio: "inherit",
});
mkdirSync(models, { recursive: true });
for (const model of modelNames) {
  const files = [`${model}.onnx`, `${model}.onnx.json`];
  if (files.every((file) => existsSync(resolve(models, file)))) continue;

  const staging = mkdtempSync(resolve(models, ".download-"));
  try {
    execFileSync(
      python,
      ["-m", "piper.download_voices", "--data-dir", staging, model],
      { stdio: "inherit" },
    );
    for (const file of files) {
      renameSync(resolve(staging, file), resolve(models, file));
    }
  } finally {
    rmSync(staging, { recursive: true, force: true });
  }
}
