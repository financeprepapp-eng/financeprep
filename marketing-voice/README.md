# TikTok voice handoff

Cloud renders the silent videos; the Mac voices them with Voicebox.

1. `lines.json` lists one line per WAV (`file`, `text`), voice profile "Explainer Michael".
2. On the Mac: for every line whose `wav/<file>` is missing, generate it in Voicebox, save as `wav/<file>` (mono WAV, no trimming of words).
3. Commit `marketing-voice/wav/*.wav` and push to this branch. The cloud thread mixes voice + music onto the videos.

Not app code. Remove this folder before merging anything to main.
