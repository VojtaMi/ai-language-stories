# Language Stories

Learn a language by reading and listening to short, illustrated stories. Tap a
word for help, ask the tutor about a sentence, then tell the app what you want
to practise next. Your feedback helps shape the next story.

[Try the app](https://stories.vmikel.eu) · [Project overview](https://vmikel.eu/stories) · [Run locally](#run-locally) · [Story evaluations](#evaluating-story-quality)

![An Esperanto story about missing a bus, with narration controls and a tutor in the corner](./docs/images/flow-story.png)

The interface is in English. Start with [Esperanto](https://stories.vmikel.eu/esperanto),
[German](https://stories.vmikel.eu/german), [Spanish](https://stories.vmikel.eu/spanish),
[Dutch](https://stories.vmikel.eu/dutch), [Finnish](https://stories.vmikel.eu/finnish),
or Latin with [Classical](https://stories.vmikel.eu/latin) or
[Ecclesiastical](https://stories.vmikel.eu/latin-ecclesiastical) pronunciation.
No account is required.

## Read or listen

Each story unfolds in short passages. Follow the narration at 1×, 0.9× or 0.8×
speed, or hide the text and try to understand the scene by ear. Reveal the
text when you're ready. Tap a word to hear it or see its meaning in context.
The tutor can explain a grammar point using the passage you're reading.

<p align="center">
  <img src="./docs/images/flow-mobile.png" width="38%" alt="Mobile reading view with the meaning of pluvi and a shortcut to ask the tutor">
  <img src="./docs/images/flow-listen.png" width="38%" alt="The same passage in listening mode with the illustration visible and the text hidden">
</p>

<details>
<summary>Explore the saved story library</summary>

Resume an unfinished story or reopen a favourite and select a passage to
reread. Each language has its own library on this browser.

![Esperanto home screen with three illustrated stories in the library](./docs/images/flow-menu.png)

</details>

## How the next story adapts

A short recap checks vocabulary and comprehension. You can review words you
looked up, rate the difficulty, request a topic and suggest something to practise.

<p align="center">
  <img src="./docs/images/flow-recap.png" width="49%" alt="Vocabulary matching, a missing word and a question about the bus story">
  <img src="./docs/images/flow-feedback.png" width="49%" alt="Gallery, word review, difficulty rating, practice request and theme">
</p>

For example, in a [five-story experiment](./docs/story-quality.md), a learner
asked to practise the past tense with a story about a missed train. The next
story followed Dario trying to get to his first day at work. After a **Too hard**
rating, the following story used simpler language and a shorter plot.

The rating sets the direction for difficulty. Repeated exercise attempts,
word lookups and tutor questions give the app additional context. The app
can introduce richer language before making the plot longer. It also keeps a
short memory of recent stories to help vary characters, settings and events.

## How generation works

The React client talks to a Node.js API. The server keeps provider keys private
and prepares a complete manuscript before the learner starts reading. Moving
to the next passage reveals more of that story.

```mermaid
flowchart TD
    A[Language, preferences and recent stories] --> B[Draft and review the plot]
    B --> C[Write the manuscript and assign speakers]
    C --> D[Check story logic and proofread]
    D --> E[Split the text into passages]
    E --> F[Design recurring characters and plan scenes]
    F --> G[Illustrations]
    E --> H[Narration and word help]
    G --> I[Read, listen and ask the tutor]
    H --> I
    I --> J[Recap and learner feedback]
    J --> K[Choose the next language focus and difficulty]
    K --> B
```

The [story generator](./src/story.ts) coordinates the writing and editing
passes. The [visual planner](./src/reading_story/visualPlan.ts) defines recurring
characters and objects once, then plans each illustration against the full
story. The [feedback service](./src/server/nextStoryBriefService.ts) turns
learner evidence into a short brief for the next story.

See [architecture](./docs/architecture.md), [AI workflows](./docs/ai-workflows.md)
and [dialogue narration](./docs/dialogue-narration.md) for implementation details.

## Evaluating story quality

The [evaluation suite](./docs/story-evaluations.md) includes ten fixed writing
cases in Esperanto and German and three scenarios that exercise the full text
pipeline. It checks feedback, progression and illustration plans, and produces
side-by-side HTML reports. An optional AI reviewer compares anonymous outputs
in randomized order and can call a tie.

One test caught a small continuity error. Ana thanked Lina by name even though
the two had just met. An extra writing instruction helped on the first run,
then failed on both repeats. Replaying the existing logic editor on the same
four faulty drafts fixed all four. The original writing prompt stayed in place.
[Read the comparison and its limitations](./docs/story-quality.md).

```sh
# List cases without contacting a provider
npm run eval:stories -- --list

# Generate a baseline, then repeat after a change
npm run eval:stories -- --name before --case tea,bags
npm run eval:stories -- --name after --case tea,bags --compare before
```

Live generation and judging use paid text APIs. The evaluation commands
skip image and audio generation. The regular checks run offline tests.

## Run locally

Install dependencies with a recent Node.js release and npm.

```sh
npm install
```

Create or update `.env.local` in the project root. Add your own key for the
default setup.

```dotenv
OPENAI_API_KEY=your-key-here
```

`GEMINI_API_KEY` enables Gemini text models, narration and word pronunciation.
Without it, the app uses OpenAI for speech. `ANTHROPIC_API_KEY` enables Claude
models. Options without a configured provider key are disabled in Settings.

```sh
npm run dev
```

Open the URL Vite prints in the terminal. The API runs on port 3001.
Preparing a story can incur provider charges.

| Command | Purpose |
| --- | --- |
| `npm run check` | Build, lint and run deterministic tests, including evaluation checks. |
| `npm run build` | Type-check and build the client and server. |
| `npm run verify:page -- <url>` | Check a page in Chromium for runtime errors. |
| `npm run story:generate -- --language dutch` | Generate a story with the configured provider. |
| `npm run story:chain -- --default-learner` | Simulate successive stories and feedback without media. |
| `npm run eval:report -- --name after --compare before` | Rebuild a local comparison from saved results. |

### Storage and language settings

Saved stories and reading progress live in the browser's IndexedDB. An anonymous
cookie identifies the learner to the server, which stores preferences, prepared
stories, feedback and generated media. See [local data](./docs/local-data.md).

Each tab can use a different language. The home page remembers the last one
selected. Story preferences are shared across languages, while story history
and progression are separate. The two Latin variants share a starting
curriculum and use different pronunciation guidance for new recordings.
Existing recordings are reused.

### Adding a language with Codex

The [language registry](./src/languages.ts) supplies grammar guidance,
pronunciation, starter examples and asset paths. The
[`language-addition` skill](./.codex/skills/language-addition/SKILL.md) guides
the registry update, artwork preparation and validation.
See [Adding a language](./docs/adding-a-language.md) for the full workflow.

```sh
npm run images:optimize
npm run language:validate -- <language-id>
npm run check
```

### Deployment

[stories.vmikel.eu](https://stories.vmikel.eu) runs in the shared
`vmikel-platform` Roští stack. See the [container and deployment guide](./rosti/README.md)
for configuration, persistent storage and the boundary between the two repositories.
