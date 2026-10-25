# Fretwork Handbook

Oct 25, 2026 · Shaun

## What Fretwork is and the ground rules

Fretwork is Shaun's guitar-learning app: a web app (PWA) plus an Android APK, for him and a handful of friends. It finds Guitar Pro tabs, plays them as a 3D highway (Song Master), teaches lessons and music theory, and can make new tabs from recordings with a private "tab lab" on GitHub.

Ground rules every chat should keep:

- **Free to Shaun.** No paid services. Each user links their own free Gemini key for AI features and their own free YouTube Data API key (100 searches a day) for playing songs in Song Master. Soundslice was considered and declined: its API and embedding are paid-only.
- **Phone only.** Shaun has no computer. He uses a Galaxy S24 Ultra on Android 16. Every step he takes must be doable on a phone.
- **Keys never go in a chat.** GitHub tokens, Gemini keys, YouTube keys and Cloudflare secrets stay on the phone or in Cloudflare. Never ask him to paste one to Claude.
- **The lab repo stays private.** Recordings and copyrighted audio never go in the public Fretwork repo.
- **Premium feel.** The app is designed to feel polished. New features should match it: no clunky workarounds on screen if they can be avoided.
- **Plain words.** Explain things simply; Shaun is learning as he goes.

## Where everything lives

All the real work lives in two GitHub repos under **antisaint65-droid**; a new chat can clone them and pick up from there.

| Piece | Where | What it holds |
| --- | --- | --- |
| App (public) | [antisaint65-droid/Fretwork](https://github.com/antisaint65-droid/Fretwork) | The built app (`index.html`, `sw.js`, fonts, voices), the source in `src/`, `android.zip` for the APK, and the GitHub Actions that build the APK and voice samples |
| Live website | [antisaint65-droid.github.io/Fretwork](https://antisaint65-droid.github.io/Fretwork) | GitHub Pages copy of the app; the PWA and the APK both load from it |
| APK download | [Fretwork.apk](https://github.com/antisaint65-droid/Fretwork/releases/download/app/Fretwork.apk) | Release tagged `app`, rebuilt on every push to `main` |
| Tab lab (private) | antisaint65-droid/fretwork-lab | `tools/run.sh`, `tools/transcribe.py`, `tools/beats.py`, the `lab.yml` workflow, `jobs/<id>/` folders, and `reports/` (crash and recording reports) |
| Friends' relay | A Cloudflare Worker (not set up yet) | Holds Shaun's GitHub token as a secret so friends can use the lab with an invite code. Code is `src/relay/worker.js`; setup page: [Fretwork Lab Relay Setup](https://claude.ai/artifact/VypyRj5FBR3mdUw9B3e8s7) |

**How updates reach the phone.** The APK's pages come from the live website: on each launch it fetches the newest `index.html` and keeps a copy for offline use. So most changes only need a push to the Fretwork repo. A new APK is needed only when the Android code itself changes (`MainActivity`, `RecService`, `BrowseActivity`, the manifest). Shaun installs it over the old one; no uninstall.

## Building and shipping the app

The app is one HTML page assembled from four source parts, then pushed to the Fretwork repo.

1. **Source parts:** `shell.html` (markup and CSS), `app.part.js` (the app), `theory.part.js` (music theory), `gp.part.js` (Guitar Pro reader). They live in the Fretwork repo under `src/`, with the relay worker in `src/relay/`. The Android project is inside `android.zip`.
2. **Build:** run `python3 src/build.py` from the repo root. It joins the parts into `index.html`, keeping the current page's head.
3. **Cache version:** bump `CACHE` in `sw.js` (currently `fretwork-v72`) on every release, or phones may keep the old copy.
4. **Test it** in a phone-sized browser (Playwright, 390 px wide) with fakes for anything external. The test page needs a charset and viewport meta.
5. **Push** `index.html`, `sw.js` and the changed `src/` files to `main`. Commit messages end with the Claude co-author and session lines.

**Android changes** (anything in `android/`): zip `android/` into `android.zip` and push to the **`apk-test`** branch first. That builds the APK without releasing it, so a compile error never replaces Shaun's app. When it passes, merge to `main`; the `Build APK` workflow publishes the `app` release. The Android project has no third-party libraries; custom tabs are launched with plain intents.

## The tab lab

The lab turns a recording into a draft Guitar Pro tab in about 3 to 5 minutes, on GitHub's free machines (2 cores, 7 GB, about 2,000 free minutes a month for a private repo).

**How a job flows.** The app uploads `jobs/<id>/job.json` (title, artist, and tuning and capo when known), the audio as `input.<ext>`, and optionally `tab.txt` (a text tab). The push starts `lab.yml`, which runs `tools/run.sh`:

1. Decode the audio with ffmpeg (the lab keeps its own cached copy).
2. Beats and downbeats with **Beat This** (`tools/beats.py`), falling back to librosa.
3. Separate the guitar with **Demucs** `htdemucs_6s`. The backing track is the full mix minus the guitar, so vocals stay in.
4. `tools/transcribe.py`: notes with **Basic Pitch**, overtone cleanup, tuning, frets, chords for strummed bars, techniques, then a `.gp5` file.

Outputs in `jobs/<id>/out/`: `tab.gp5`, `meta.json` (sync points, tuning, bpm, beats per bar, a `made` timestamp), `guitar.mp3`, `backing.mp3`, `raw_notes.json`, or `error.txt`. The app checks `status.json` for progress.

**Tuning.** Taken from, in order: a text tab's `Tuning:` line or string labels, the job's tuning (from Gemini's song facts), or the lab's own guess (it tries common tunings and keeps standard unless another is clearly easier to play).

**Text tabs.** With `tab.txt`, the lab uses the tab's fingering for each pitch and drops notes the tab never plays. The rhythm still comes from the recording.

**Redo.** Pushing `jobs/<id>/redo` re-runs a job from the saved guitar part, skipping separation (about 1 to 2 minutes). Used by Change tuning and by sending a text tab.

**Strummed bars** (3+ notes starting within 40 ms) become named chord shapes. **Techniques:** hammer-ons and pull-offs, slides and bends come from note timing and pitch bends.

**Reports.** The app uploads crash and recording reports to `reports/` in the lab repo. That's how problems on Shaun's phone get diagnosed.

**Limits.** Two guitars end up in one part. Distortion and piano bleed hurt accuracy. Vocal removal (RoFormer, MDX) is built in but off: on the free machine RoFormer took 22 minutes per minute of audio. Install uses `uv`; the tools cache is keyed on the Python version.

## Main features

The home screen is a swipeable deck of cards: Today, Find a tab, Song Master, Tuner, Tools. Profile opens from the avatar at the top right.

| Feature | How it works |
| --- | --- |
| Find a tab | One search box. Songs come from Apple's iTunes Search (Deezer as backup) with art and length, then 3 free Guitar Pro sites (GProTab, GtpTabs, GuitarProTabs.org) are searched. No exact match → a "Can't find it? Make it!" card |
| Make a tab from YouTube (APK) | Gemini finds the official audio video (checked with YouTube oEmbed). It plays in a Chrome custom tab while `RecService` records only the playback sound (MediaProjection + AudioPlaybackCapture; Android shows a "Share screen" prompt every time). It rewinds if the video started muted, trims to the song, sends to the lab, and resumes Spotify |
| Ultimate Guitar | Opens inside the app (`BrowseActivity`). "Send to Fretwork" reads the tab on the page; it's imported, saved for the lab, and lines up an existing lab tab via a redo. Fretwork never pulls UG content on its own |
| Lab jobs | "Tabs being made" on the Find card: Check, Get, and "Wrong tuning? Change it" (redo in another tuning) |
| YouTube in Song Master | Search bar (YouTube Data API: search.list + videos.list, embeddable only, "Artist - Topic" official audio ranked first). The video plays in YouTube's own embedded player as a stage screen: inside the highway box in portrait, top-left in full-screen landscape, always uncovered and at least 200 x 200 (YouTube rules). The tab follows the player's exact time (interpolated between its updates); the video is saved per tab (`t.yt`). In the APK the video plays in the YouTube app instead (native `ytApp(id)`: the user's own account, so Premium means no ads and background play; Fretwork comes back once it plays) and the tab follows the YouTube app's media session; play, pause and skips go through `transport`. Spotify was removed in v69 (code paths switched off, Listening now card hidden) |
| Song Master | Rocksmith-style 3D highway (angled camera on smooth springs, narrow lane, metal fret posts that glow around the next note, tilting glass gems, haze that builds with song progress and moves at its tempo) and tab view, play-along scoring, lab playback (full, guitar only, without guitar), chord names, techniques, TV mode (Smart View with delay compensation) |
| AI teacher | Each user's own Gemini key (keys start with `AQ.` or `AIza`). Features with daily limits: tips, ask, weekly check-in, song facts, hand check, listen, photo of a tab, lab check, chord chart, find on YouTube, and Sync with Gemini (15 s mic clip while following Spotify; Gemini places it by lyrics, then riff and section; the chroma matcher fine-tunes within 2.5 s). Optional Kokoro voice |
| Learning | 40 lessons in modules (Music Theory first), Jam Mode, lefty mode, a first-run tour. Rhythm Trainer has Basics plus "Break the rut" strumming (off-beat only, muted chuck, sixteenth funk, gallop, shuffle, waltz 3/4, odd 5/4, Mix it up), with any grid (`sub` 2/3/4 slots per beat, `beats` per bar), click on 2 and 4 only, and a speed ladder (+5 BPM per clean run) |
| Friends | An invite code joins the shared lab through the relay (hidden until the relay is set up) |

## Decisions and lessons learned

**Declined, and why:**

- **Downloading from Songsterr, Ultimate Guitar or MuseScore automatically.** Their terms forbid it. Ultimate Guitar is offered only as "you browse, you tap Send."
- **Downloading YouTube audio**, in the app or in the lab. Against YouTube's terms. Recording playback while the user watches is the accepted path.
- **Recording from a YouTube player inside the app.** YouTube's embed terms forbid recording its audio, so lab recordings still open the video in a Chrome custom tab. Playing a video inside the app for play-along is fine (official embedded player, never covered or hidden).
- **Hiding the YouTube player behind the highway.** Not allowed: nothing may cover the player and it must stay at least 200 x 200.
- **Soundslice.** API and embedding are paid-only, and its YouTube syncing is manual.
- **Paid AI (Claude, GPT) inside the app.** Not free. Gemini with each user's own key is the choice.
- **RoFormer or MDX vocal removal.** Too slow on the free lab machine.

**Lessons from bugs:**

- A denied permission must never be re-requested in a loop. Notifications are asked once and optional. This crashed the app on Android 16.
- Chrome often autoplays YouTube muted. The recorder rewinds when sound first appears and trims leading silence.
- GitHub Actions: `set -e` is ignored in subshells, so the pipeline lives in `run.sh`. Use `uv` for installs, add `setuptools<70` for the note reader, and key caches on the exact Python version. Ubuntu's apt mirrors can stall, so ffmpeg is cached.
- PyGuitarPro pre-fills bars; clear `track.measures` first. Subtract stems only from uncompressed audio.
- Test pages need a charset and viewport meta. The workspace can't reach PyPI, so heavy libraries are tested on GitHub's machines.
- Long chats lose track. Use one chat per feature, starting from this handbook.

## Handoff: where things stand (Oct 25, 2026)

Read this first if you're picking up Fretwork in a new chat, or if you're another assistant (Gemini, for example) filling in while Claude is unavailable until about Wednesday, Oct 28.

### For a new assistant: how to work with Shaun

- Follow the ground rules at the top of this file, every time: free, phone-only, keys never in chat, the lab repo stays private, premium feel, plain words.
- Shaun has no computer. Every step you ask him to do must work on an Android phone (Galaxy S24 Ultra, Android 16). Give short numbered steps.
- Work in small steps. Test each one before shipping. Tell him plainly what changed and what to try.
- **Before any visual redesign** (the highway, new screens), make a stand-alone preview first and get his okay. He likes to see it before it goes in the app.
- When you finish something, **add a dated note under "Change log for the next assistant" below**: what changed, where in the code, and anything left unfinished. That's how the next assistant (or Claude on Wednesday) knows what happened.
- Shaun may switch between assistants. Never have two working on the repo at the same time. Pull the latest `main` before starting.

### How to build and ship (summary)

1. Edit `src/shell.html` (markup and CSS) or `src/app.part.js` (the app), then run `python3 src/build.py` to rebuild `index.html`.
2. Bump `CACHE` in `sw.js` (now `fretwork-v72`), or phones keep the old version.
3. Check the built page's scripts parse, and test at 390 px wide (Playwright works well).
4. Push `index.html`, `sw.js` and the changed `src/` files to `main`. GitHub Pages updates in about a minute, and the APK picks it up on its next launch.
5. Android code changes (`android.zip`) go to the `apk-test` branch first. Merge to `main` only after that build passes; `main` publishes the APK release.

Code tips: `app.part.js` is about 430 KB of compact JavaScript, so search it with grep rather than reading it top to bottom. Useful names:
- **Highway:** `hwDraw`, `h3*`, `P3`, `spring3`
- **Recording sync:** `REC`, `recPoll`, `recToBeat`, `recSavePts`, `recAutoMap`, `recSanity`
- **YouTube:** `YT2`, `ytSearch`, `ytShow`, `ytAppMode`, `ytAppPoll`
- **Gemini:** `gem`, `AIF`, `gemSync`
- **Learn the timing:** `lrToggle`, `lrSolve`, `lrFinish`
- **Rhythm Trainer:** `STRUMS`, `RT`, `rt*`

Note that `YTR` is the old YouTube-recording object for the lab. It was renamed from `YT` so YouTube's own player script can load; don't reintroduce a global `YT`.

### What's live now (v72, APK rebuilt Oct 25)

- **Tidier app:** lab tabs are de-duplicated (one per song name, the last one fetched wins). Song settings are grouped into Play, Sound, Teacher and More.
- **Rocksmith-style 3D highway** in Song Master: an angled camera on smooth springs, a narrow lane, metal fret posts that glow around the next note and crackle on a hit, tilting glass gems, and haze that builds over the song and moves at its tempo. The design preview is the "Fretwork 3D Highway" artifact.
- **YouTube replaced Spotify.** Each user links a free YouTube Data API key in Profile > YouTube. Shaun has done this. The Search button on the song bar finds videos, with "Artist - Topic" album audio listed first.
  - **APK:** the video plays in the YouTube app (Shaun has Premium, so no ads), Fretwork comes back to the front, and the tab follows YouTube's media session.
  - **Web:** YouTube's embedded player is shown as an uncovered "stage screen". YouTube's rules say it must never be covered or hidden and must be at least 200 x 200.
  - Spotify code is switched off, not deleted.
- **Sync tools while following:** tap the start, Auto-align, Sync with Gemini (gold sparkle), Sooner and Later, double-tap the highway, and **Learn the timing**.
- **Rhythm Trainer "Break the rut":** off-beat only, muted chuck, sixteenth funk, gallop, shuffle, waltz 3/4, odd 5/4 and Mix it up. Plus "click on 2 and 4 only" and a speed ladder.

### Open problems and what to do next, in order

1. **Test "Learn the timing" on Iron Man with Shaun.** It's the whole-song DTW alignment. The setup: the Black Sabbath - Topic "Iron Man (2012 - Remaster)" video, played out loud, following from the start, then tap "Learn the timing" in the Following the recording panel and let the song play to the end. It passed a synthetic test (right repeat, within 0.1 s) but hasn't been tried on a real song. If it fails:
   - Ask him for a screen recording with media sound.
   - Check whether `lrSolve`'s score is above 0.55; if so, it's rejecting the match.
   - Try a finer `LRSTEP`, a lower `pen`, or multiscale DTW, following the MIT-licensed Sync Toolbox from AudioLabs Erlangen.
2. **Confirm the YouTube-app flow on his phone:** search, pick, YouTube opens, Fretwork comes back, the tab follows, and the bar's play, pause and skip buttons control YouTube.
3. **Ideas he liked but not built yet:** Rhythm Trainer exercises could become lessons in the lesson modules. The to-do list below still applies (relay for friends, USB guitar interface, pedals and so on). He said to hold those for now.

### Change log for the next assistant
- Oct 25 (Claude): added `.github/workflows/gemini.yml`. Shaun can run Gemini from an issue comment containing `@gemini-cli` (owner only) or from Actions > Gemini > Run workflow. Gemini edits and checks the files. The workflow rebuilds, bumps the cache if needed, commits, pushes to `main`, starts the Pages and APK builds, and replies on the issue. It needs the repo secret `GEMINI_API_KEY`.
- Oct 25 (Claude): wrote this handoff. Nothing is half-finished. Everything above is pushed and live.

## To-do and ideas for later

- [ ] **Cloudflare relay for friends.** Shaun regenerates his fine-grained GitHub token (fretwork-lab only: Contents read and write, Actions read), follows the setup page, and sends the `.workers.dev` link. Then set `LAB_RELAY` in `app.part.js` and ship.
- [ ] **USB-C guitar interface.** Shaun is leaning toward the cheapest (a JOYO, about $18); the iRig USB (about $70 to $80) is the value pick. When it arrives: an input picker, a level setup check, a 60 Hz hum filter, a noise gate, a cleanup EQ, a live meter and a delay test.
- [ ] **Pedalboard.** Overdrive, distortion, delay, reverb, chorus, tremolo, compressor and amp sim, built in native Android code for low delay. Wired headphones through the interface only.
- [ ] **Pedals with TV mode.** Picture to the TV over Smart View; guitar and backing sound sent to the USB interface so they stay in time.
- [ ] **Two-guitar split** (lead and rhythm). Saved for last; the least reliable.
- [ ] **Nicer "Listening" screen** for YouTube recording, and one Share screen approval per session for several songs.
- [ ] **Web-wide tab search** with Gemini's Google Search, for Guitar Pro files and text tabs beyond the 3 sites.
- [ ] **MusicXML import**, for sheet music Shaun downloads himself.
- [ ] **Confirm on real songs** that strummed-chord detection and techniques hold up; so far tested on "In Dreams" (DADGAD, fingerpicked) and built test songs.
