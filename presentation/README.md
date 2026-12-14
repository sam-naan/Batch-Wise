# BatchWise – presentation kit

| File | What it is |
|---|---|
| `BatchWise-Intro-Video.mp4` | Animated cartoon story with an original music score, no voice-over. 1920 × 1080, 30 fps, 1:58. Play it right before the deck. |
| `BatchWise-Final-Presentation.pptx` | 27-slide final deck in the team's royal-blue and gold theme, with entrance animations, slide transitions and speaker notes. Every app screenshot is real and shown in a phone or browser frame. |
| `BatchWise-Final-Phase-Report.docx` / `.pdf` | Final Phase report, A4, VTU style: cover, certificate, declaration, acknowledgement, abstract, contents, 8 chapters, references (37 pages). |
| `screens/` | Every screenshot used (iPhone-size, 3×), plus full-page versions (`*-full.jpg`). |
| `video/` | Source of the video: `story.html` (the animated story), `cast.js` (the characters), `sets.js` (the illustrated scenes), `score.py` (the music), `render.js`, and the app frames in `flow/`. `index.html`, `music.py` and `compose.sh` are the earlier text-only version. |
| `deck/` | Source of the deck: `build.js` (pptxgenjs), `animate.py` (adds the animations), `frame.js` (phone and browser frames), `logo.js` (the exact app logo, drawn from `apps/web`), `theme.js` (backgrounds and cover lockup). |
| `report/` | Source of the report: `build.js` (docx), `figures.js` (diagrams), `toc.py` (fills in the contents page numbers). |
| `capture/` | Scripts that seeded the demo data and captured the screens. |

## Where the screens come from

All screens come from the real BatchWise web app (`apps/web`), built and run against a **local** Supabase stack that has
this repo's migrations and seed. Nothing was written to the live project. The demo people (Aarav, Ananya, Rohan,
Priya, Sneha, Vikram, Karthik and a CSE professor) and their questions and answers were made up for the story. The
question routing you see (OS question → Priya, the professor and Sneha) is the app's own routing trigger at work, not
a mock-up.

## The video, scene by scene

A flat-vector cartoon. Five original characters are drawn in SVG and animated frame by frame: they walk, blink, talk
(the mouth moves while their speech bubble fills in), raise their eyebrows, nod and wave. The scenes are illustrated
sets, and the app screens on the phone are the real app.

| Time | Scene | What happens |
|---|---|---|
| 0:00 | Opening | Jain College of Engineering at dawn · **TWO WEEKS BEFORE EXAMS…** |
| 0:05 | 1 · Library, 11:40 PM | Aarav at his desk; five questions pop up in thought clouds, then **EVERY STUDENT HAS QUESTIONS. BUT WHO HAS THE ANSWERS?** |
| 0:17 | 2 · Classroom | Aarav walks in and tells Prof. Meera Rao that Data Structures is hard. She sends him to the senior, Rohan |
| 0:30 | 3 · Corridor | Rohan, headphones on, is about to present his project and has no time. **SENIORS ARE BUSY. JUNIORS HESITATE.** |
| 0:42 | 4 · Canteen | Ananya suggests Batch Wise; the logo builds itself |
| 0:55 | 5 · Hostel room | Aarav opens the real app on his phone: welcome, sign-in, home |
| 1:05 | 6 · Batch Wise in action | Ask → seniors notified → answer → accept, twice: Aarav's OS question reaches Priya, who answers from her room; his web-development internship question reaches Rohan, who answers once his review is done. The phone shows the real recorded screens |
| 1:30 | 7 · What changed | Three comic panels: doubts → clarity, confusion → confidence, questions → opportunities |
| 1:40 | 8 · Finale | Everyone on the campus lawn: **JUNIORS ASK. SENIORS ANSWER. EVERY ANSWER STAYS FOR THE NEXT BATCH.** Then the Batch Wise logo and **CONNECT. ASK. LEARN. GROW.** |

The music is an original score written note by note in `video/score.py` and played with the free FluidR3 General
MIDI soundfont. It follows the story: soft piano in the library, plucked strings in class, a ticking clock in the
corridor, a light guitar in the canteen with the main theme, harp and strings when the app appears, a full groove for
the app flow, and horns and strings for the finale. Every scene cut lands on a bar line. It has no vocals and no
samples, so there are no licensing questions.

Rebuild the video (needs Node with Playwright, ffmpeg, Python 3 with `pretty_midi` and `scipy`, and FluidSynth with
the FluidR3_GM soundfont, e.g. `apt install fluidsynth fluid-soundfont-gm`):

```bash
cd presentation/video
python3 score.py                                              # writes out/music.wav
node render.js --page story.html --out out/story-frames.mp4   # about 10 minutes
ffmpeg -i out/story-frames.mp4 -i out/music.wav -c:v copy -c:a aac -b:a 192k -shortest ../BatchWise-Intro-Video.mp4
```

To preview, open `video/story.html` in a browser (add `?t=60` to start at one minute). To check one moment, run
`node render.js --page story.html --stills 12,48,70`, which saves frames to `video/preview/`.

The words are plain text in `video/story.html`: change a name or a line there, then render again. The characters'
looks (skin, hair, clothes) are at the top of `video/cast.js`.

## The deck

27 slides, following the team's title slide (light background, royal blue and gold, Calibri): cover · contents ·
introduction · problem statement · existing vs proposed system · objectives · proposed system · how it works ·
system requirements · system design (architecture, technology stack, database design, routing algorithm) ·
implementation (ask, answers, career guidance, points and leaderboard, community, safety and moderation, onboarding
and admin) · security model · testing · results · conclusion and future enhancements · thank you.

The logo is the app's own: `deck/logo.js` draws it from `apps/web/components/brand-paths.ts`, the Bricolage font and
the colour tokens in `globals.css`, and the app icon is `apps/web/public/icons/icon-512.png`.

Animations play on their own when a slide opens: cards, phones and points come in one after another (fade, rise or
zoom), and slides change with fades, or a push for section breaks. Every slide has speaker notes.

Rebuild after editing `deck/build.js`:

```bash
cd presentation
npm install pptxgenjs react-icons react react-dom sharp   # once, anywhere on NODE_PATH
node deck/logo.js && node deck/theme.js                  # only after changing the logo or backgrounds
PPTX_SKILL=<path to the pptx skill> node deck/build.js && python3 deck/animate.py BatchWise-Final-Presentation.pptx
```

`build.js` uses `applyTheme` from the pptx skill to write the BatchWise colours into the theme. Without the skill,
remove that line and the colours stay as they are in the code.

## The report

`BatchWise-Final-Phase-Report.docx` is A4 with VTU-style front matter. Body text is Times New Roman 12 at 1.5 line
spacing, with margins of 1.25" left and 1" elsewhere. Headings use the deck's navy, blue and gold. Its test results are real: 22 Vitest
tests and 41 pgTAP assertions, all passing. Fill in the date and signatures, and the names of the Head of the
Department and the Principal on the certificate, before printing.

Rebuild after editing `report/build.js` (needs LibreOffice for the page numbers):

```bash
cd presentation
node report/figures.js            # only after changing a diagram
SOFFICE=<path to the docx skill>/scripts/office/soffice.py python3 report/toc.py
```

`toc.py` renders the document, reads the page of every heading, figure and table, and builds it again with those
numbers in the contents. It also writes the PDF.
