# A drawing you can hear

What does a cassette sound like if all you send is a drawing? Record a voice, save an SVG and press play in that file. The drawing holds the instructions for reconstructing the voice and the player that reads them.

**[Download the demo](https://github.com/vignesh-chaturvedi/voice-in-a-drawing/archive/refs/heads/main.zip)** · Made by [VG Ships](https://www.instagram.com/vgships/) for Paper to Demo 01

![Cassette player with controls for 1, 8 and 64 tones per frame](preview.jpg)

## Try it

1. Unzip the download and open **index.html** in desktop Chrome. Start with the built-in tune, or choose **Load audio**. The demo uses the first six seconds at most.
2. Press **1**, then **64**. Listen for the details that return as the player uses more tones per slice.
3. Choose **Save drawing as SVG**. Open the saved file directly in a new Chrome tab and press **Play drawing**. A thumbnail or a picture embedded with an image tag stays silent.
4. To record from the microphone, allow microphone access when prompted. If local file permissions prevent recording, run `python3 -m http.server 8000 --bind 127.0.0.1` from the project folder and open [the local demo](http://127.0.0.1:8000).

All audio processing happens in your browser. The SVG includes a script and enough information to reconstruct the recording. Only share audio you want recipients to hear. Only open scripted files from sources you trust.

## What the code does

This is an independent implementation of part of the audio method in [Qwen-SVG, section 3.3](https://arxiv.org/html/2612.15631v1#S3.SS3). It uses the main component of the sound representation. There is no trained model or model inference in this demo.

- The browser converts audio to 16 kHz mono. Each analysis window spans 1,024 samples, or 64 ms. A new window starts every 512 samples.
- A windowed cosine transform gives 512 coefficients per slice. The encoder uses a per-slice peak gain and keeps up to 64 of the strongest coefficients. It rounds the signed, square-root-scaled values to integers from −9 to 9 and drops zeros.
- The file stores per-slice gains and frequency indices with signed strengths in custom XML metadata. The player reads the numbers, adds the windowed waves back together and plays the result through Web Audio.
- The 1, 8 and 64 controls change how many terms the decoder uses. They all read the same saved data. This is a lossy reconstruction. The peak scaling, selection rule, XML format and player are choices made for this experiment.

## Edit the demo

The standalone page includes all the code it needs. The source is split into four scripts and an HTML template.

| File | Purpose |
| --- | --- |
| `src/codec.js` | Analysis, reconstruction, metadata and test tune |
| `src/player.js` | Cassette drawing, controls and standalone SVG export |
| `src/app.js` | Recording, file input, preview and download |
| `src/audio-out.js` | Optional WAV comparison |
| `src/frame.html` | Layout and styling |

After editing the source, run `python3 build.py` to refresh **index.html**. There are no packages to install.
