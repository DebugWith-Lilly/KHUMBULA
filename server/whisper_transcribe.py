
import sys
import json
import traceback
from faster_whisper import WhisperModel


def transcribe_audio(audio_path):
    print("Loading Whisper model...", file=sys.stderr, flush=True)

    model = WhisperModel(
        "small",
        device="cpu",
        compute_type="int8"
    )

    print("Transcribing audio...", file=sys.stderr, flush=True)

    segments, info = model.transcribe(
        audio_path,
        beam_size=5,
        vad_filter=True
    )

    transcript = " ".join(
        segment.text.strip()
        for segment in segments
    ).strip()

    if not transcript:
        raise ValueError(
            "No speech was detected. Please record a longer, clearer audio clip."
        )

    return transcript


if __name__ == "__main__":
    try:
        if len(sys.argv) < 2:
            raise ValueError("No audio file was provided.")

        audio_path = sys.argv[1]

        transcript = transcribe_audio(audio_path)

        print(json.dumps({
            "success": True,
            "transcript": transcript
        }), flush=True)

    except Exception as error:
        traceback.print_exc(file=sys.stderr)

        print(json.dumps({
            "success": False,
            "error": str(error)
        }), flush=True)

        sys.exit(1)

