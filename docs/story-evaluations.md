# Evaluating reading stories

Use a saved run to compare changes to the same learner scenario or the same manuscript. The offline checks in `npm run check` exercise the evaluator with synthetic data. Live generation and judging are opt-in and use the project's provider credentials from `.env.local`. They spend text tokens. They never request narration or images.

## A quick comparison

Run from the repository root. Start on the revision you want to measure, with the evaluation scripts available.

```sh
npm run eval:stories -- --list
npm run eval:stories -- --name before --case tea,bags
# Change one thing in the application, then run the same cases.
npm run eval:stories -- --name after --case tea,bags --compare before
```

Open the printed HTML path. Read both versions before opening the review. To add a blind AI opinion later, run the following command.

```sh
npm run eval:report -- --name after --compare before --judge
```

Run names identify local snapshots under `.artifacts/story-eval/`. For a baseline named `main`, generate it while on main. The runner never switches branches. Each generation needs a new name. The runner saves JSON after each complete case, including model, Git revision, working tree status, elapsed time and inputs. Commit the changes under test if you need to reproduce a precise revision. Keep snapshots intact because reviews are cached by run pair and case. A candidate may select a subset of a larger baseline. Missing or changed inputs stop comparison before a generation call.

Rebuild a report offline with `npm run eval:report -- --name before` or add `--compare before` to a candidate report. Existing reviews are included automatically. If a judge call fails, rerun the report command with `--judge` to finish the missing cases. A failed generation can leave an incomplete run. Inspect completed cases with the report command and use a new name for the remaining cases.

## Choose a test that isolates the change

| Selection | What stays fixed | What to inspect |
| --- | --- | --- |
| `--case manuscript` (default) | Ten plots, preferences and briefs in Esperanto and German | Raw writing, starter accessibility, natural dialogue, fidelity, reinforcement and progression |
| `--case lost,craft` | Two themes with fresh learners | A missing bag and a paper card. Check object visibility, identity, state changes and the ending |
| `--case feedback` | [Five learner interactions](story-feedback-scenario.json) | Repeated easy ratings, a past-tense request, one missed-train theme, a hard rating and conflicting evidence |
| `--case chain` | All three scenarios above | Seven stories through the text pipeline including editing, splitting, illustration plans and feedback |
| `--case visual` | Six fixed Esperanto texts, section boundaries and casts | Illustration prompts, visible element descriptions and continuity |
| `--case all` | All 19 cases | Broader regression review before a substantial change |

A manuscript case normally needs one generation call. Full stories use several model calls each, plus any repairs. Each blind review adds one call per uncached case. Start with the narrowest relevant cases. Use the existing [AI traces](ai-workflows.md) for provider usage and `npm run model:compare -- --help` for model-specific benchmarks.

To test the editors, reuse the exact saved words. This runs the production logic check and proofreader, with highlights for accepted edits.

```sh
npm run eval:stories -- --name drafts --case esperanto__station-key,german__station-key
npm run eval:stories -- --name edited --case esperanto__station-key,german__station-key --compare drafts --edit
```

For an editor change, run the second command again under a fresh name against the original drafts. Compare the two edited runs with `eval:report`. The manuscript model label names the original writer. Timing for an edited run measures the two editing passes.

## Visual planner regressions

Run the production planner on fixed inputs before and after a change. The planner receives only the language, parts and cast. Reviewers see the same expectations in both runs. The report pairs each scene prompt with the descriptions passed to the illustrator and identifies the parts it covers.

```sh
npm run eval:stories -- --case visual --name visual-before
# Change the planner, then compare the same inputs.
npm run eval:stories -- --case visual --name visual-after --compare visual-before
npm run eval:report -- --name visual-after --compare visual-before --judge
```

Use individual IDs to narrow the run. The [visual cases](../scripts/story-eval/visual.ts) cover an existing shortage (`visual-bakery`), a drink replacement (`visual-tea`), ownership (`visual-bags`), material changes (`visual-craft`), seat occupancy (`visual-bench`) and an ordinary reading scene (`visual-control`). The full suite normally makes 23 text calls per run, plus any repairs. A blind comparison adds six judge calls.

The offline tests check the structure and reviewer inputs. The judge evaluates whether the plans satisfy the expectations and may flag mistakes in both versions. Check the actual renders separately. For example, place a matching first image at `<run directory>/images/visual-bakery/1/section_1.webp` and rebuild the report.

## Reading the evidence

- Structural failures make a generation run exit nonzero. Chain checks cover brief continuity, feedback and explicit themes, rating and scale bounds, fallback handoffs, missing memory, editor errors, empty passages, scene counts and unknown visual elements. A provider or parser error can stop generation earlier.
- Manuscript length, name coverage and repetition notes are advisory. Sentence boundaries use the platform segmenter. A short story may simply have reached a good ending.
- Blind review randomizes A/B order and sends both outputs and the shared input to a separate GPT 6 Sol call. Model and revision labels are withheld. The reviewer can choose a tie. Some production stages also use Sol. Its judgment is advisory and one vote per case is a small sample.
- A chain fixes learner actions. Generated stories and their downstream briefs can diverge. Inspect the first difference before drawing conclusions about later stories. Repeat important cases with new run names and inspect tradeoffs yourself.
- The report shows scene plans. For an optional human check, place matching WebP files at `<run directory>/images/<case id>/<1-based story number>/section_<part>.webp` and rebuild the report. The judge reads text only. Use [the browser walkthrough](ai-workflows.md) for actual rendering, narration and recap interaction.

Add new cases in [cases.ts](../scripts/story-eval/cases.ts). Keep the input synthetic, give each case a stable ID and include a control where the proposed change should leave good behavior intact. Pin a deterministic failure with a focused unit test when possible. Keep private learner records and generated outputs out of Git.
