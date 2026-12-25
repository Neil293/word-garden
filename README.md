# Word Garden

**[Play Word Garden](https://neil293.github.io/word-garden/)**

A calm sight word game for children up to Year 2, made with remedial and neurodivergent learners in mind. Each word learnt grows a plant.

It's a web app in plain HTML, CSS and JavaScript. There's nothing to build, no accounts and no tracking. It installs on tablets, phones and Chromebooks, and works offline after the first visit.

## How a word is taught

| Step | What the child does |
|---|---|
| Meet | Hears the word, then taps each sound piece. The tricky part is marked. |
| Trace | Traces the word with a finger, or asks the game to trace it. |
| Build | Taps or drags the pieces into order. |
| Find | Hears the word and finds it among three. |
| Use | Puts the word into a sentence. |

There's also a three-step round (Meet, Build, Find), and optional extras: say it, beat it on a drum, move it, and print a card to make it.

A wrong tap gets "Let's look again", the word is repeated and the task gets easier. There are no timers, scores or lost lives. Missed words come back straight away, and known words return after 1, 2, 4, 7 and 14 days.

Ollie the pup does one short trick after each finished word. He never appears while the child is reading, building or tracing, and can be turned off in **My settings**.

New words show faint letter shadows in the building slots. A wrong tile slides back. Lifting a finger while tracing keeps the progress.

## For parents, teachers and therapists

**Grown-ups** shows which words are going well, which need "extra paws" (a wrong tap or skipped step last time) and why each is tricky. **Copy summary** makes a short text to send on. It isn't a reading assessment. Each child has a separate garden on the device.

## Words

This version has Level 1 only: 25 words. The planned 100-word list combines the high-frequency words in Victoria's Phonics Plus Foundation table with the list published by Berri Primary School, South Australia. It isn't an official list, and the order is our own. Have a teacher check it before relying on it.

To change or add words, edit `words.js`. The notes at the top explain each field.

## Sound

The game has its own friendly built-in voice, so it sounds the same on every device and works offline. It gives short instructions, reads the words and sentences, and praises what the child did. **Cheering on** can be turned off in **My settings**, and there's a slow speed.

The voice is computer-made with [Kokoro](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0 licence), using British pronunciation. It says "like in the word sun" rather than single sounds. In **Grown-ups > Record sounds** and **Record words**, an adult can record their own voice and the game will use that instead.

`voice/voice.mp3` holds every clip and `voice/voice.js` says where each one starts. If you change words, sentences or phrases, the matching clips need to be made again. A word with no clip is read by the device's voice.

## Privacy

Nicknames, progress and adult recordings stay in the browser on that device. Student recordings are never saved.

## Run it

Serve the folder with any web server, such as `python3 -m http.server`, then open the address it prints. On GitHub, turn on Pages for the `main` branch, root folder.

When you change any file, also change `VERSION` in `sw.js`. Otherwise devices keep showing their saved copy.

## Fonts

Andika, Lexend and OpenDyslexic are included under the SIL Open Font License. The licence texts are in `fonts/`.
