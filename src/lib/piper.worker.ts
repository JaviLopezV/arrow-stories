import { TtsSession, WASM_BASE } from "@mintplex-labs/piper-tts-web";

self.onmessage = async (
  event: MessageEvent<{ text: string; voiceId: string }>,
) => {
  const { text, voiceId } = event.data;
  try {
    const session = await TtsSession.create({
      voiceId,
      wasmPaths: {
        onnxWasm: new URL("/piper/", self.location.href).href,
        piperData: `${WASM_BASE}.data`,
        piperWasm: `${WASM_BASE}.wasm`,
      },
    });
    self.postMessage(await session.predict(text));
  } catch {
    self.postMessage(null);
  }
};
