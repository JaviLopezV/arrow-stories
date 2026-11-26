import io
import sys
import wave

from piper import PiperVoice, SynthesisConfig

model_path = sys.argv[1]
speaker = int(sys.argv[2]) if len(sys.argv) > 2 else None
text = sys.stdin.buffer.read().decode("utf-8").strip()
voice = PiperVoice.load(model_path)

audio = io.BytesIO()
with wave.open(audio, "wb") as wav:
    voice.synthesize_wav(text, wav, syn_config=SynthesisConfig(speaker_id=speaker))

sys.stdout.buffer.write(audio.getbuffer())
