# Story generation review

December 2026. These are small, qualitative experiments. The 38 saved stories span multiple revisions. Counts describe the sample and do not estimate how often future stories will have a particular problem.

## Feedback

Run the five-story text experiment from the project root using the [AI workflow setup](ai-workflows.md).

```sh
npm run story:chain -- --language esperanto --default-learner --scenario docs/story-feedback-scenario.json
```

The original run resumed from cached responses for identical inputs after an interruption. The table shows the original stories and the outgoing language complexity when the same five recorded handoffs were replayed through the updated service. Replaying a handoff isolates the decision. Generating new prose from those decisions will produce different stories.

| Story | Words | Feedback | Original decision | Replay |
| --- | ---: | --- | --- | --- |
| La Bruna Makulo | 61 | Too easy | Harder | Harder |
| Sub Unu Ombrelo | 101 | Too easy, practice past tense, missed train theme | Similar | Harder |
| La Vespera Kurso | 187 | Too hard | Simpler | Simpler |
| La pentraĵo | 79 | Just right, repeated recap errors and a question about comprehension | Simpler | Simpler |
| Ema serĉas sunon | 94 | Just right | Fallback | Similar, memory retained |

The third story used past tense and the missed train. The fourth moved to a museum. Word counts are whitespace estimates. Length and language complexity are separate controls.

In the second handoff the model softened the rating without any lookups, questions or errors. The service now requires at least one such signal before accepting a one-step reduction. In the fifth, the model nested recentStory inside language. The service now separates those fields before validating both. A separate synthetic test caught an out-of-range downgrade to absolute beginner.

Of 21 saved finish records, 20 had an outgoing brief matching a later story. That establishes continuity of the data. A learner study would still be needed to measure whether the adjusted difficulty felt right.

## Prose

For each of six fixed starter plots, generate one manuscript per prompt version with the same model and starter brief. The Esperanto plots covered a spotted apple, the wrong drink and a wet bench. The German plots covered buying half a loaf, mixed-up bags and a cracked cup.

All six baseline introductions stated age or gender. All six revised introductions led with a goal, action or setting. For example, “Mira estas virino” became “Mira iras al kafejo.” Character design still has access to the cast.

The saved manuscripts received 12 applied logic edits from 13 proposals and three proofreading edits. Useful repairs included explaining how a vendor knew a name and removing a duplicate bag pickup. Physical causality still needs review. In La Verda Floro, two torn pieces turn into several leaves without a cutting step. In Der wackelige Tisch, glue inexplicably stabilizes an already wedged table.

## Illustration and browser check

I reviewed 28 saved images across ten stories. People and clothing generally stayed recognizable. Small props, object state and the choice of moment were less reliable.

For four saved endings I held the prose and visual elements fixed, omitted the original cast metadata in both runs and compared scene plans. Preferring a visible outcome moved the bus scene from crossing the street to boarding and the table scene from gluing to eating. The chair and flower-card scenes kept their original resolutions. These four comparisons evaluated plans only.

A fresh browser run of La pomo por la tagmanĝo produced four narration files and three images. The shop, seller and Mira stayed recognizable. The last image showed the seller removing the blemish. The recap recorded two attempts per exercise, and Too hard produced a simpler brief at minimal scale. The browser run checked media generation and display. Pronunciation was outside this check.

## Next experiment

Two independent fresh Esperanto learners got a spotted-apple lunch plot. Several saved German starters also involved buying bread. Sample fresh starts across languages and compare the variety of goals, obstacles and solutions. Check whether the solution follows from the actions in the text before spending image quota. Keep the existing recent-story memory for returning learners.

## First regression suite run

The [evaluation suite](story-evaluations.md) ran ten fixed manuscripts plus the lost bag, paper card and five-story feedback scenarios. In the feedback run the outgoing language levels were harder, harder, simpler, simpler and similar. The third story used past tense and the missed train. All seven finished stories passed the structural checks.

Both raw station manuscripts had Ana thank a stranger by name. A proposed instruction to omit unfamiliar names helped in one pair and failed in both repeats. A blind comparison preferred the baseline in three of four cases across the station and garden plots. The existing logic editor removed the unsupported name from all four faulty drafts. I kept the original author prompt. An editor replay with both production passes removed just the name from each reference draft.

A synthetic variant of that correction swapped the opening and closing quotation marks. The old guard accepted the same number of marks in any order, which could break narration. The guard now preserves their sequence. The malformed example was injected to test the boundary.

### Theme repetition

The fourth and fifth stories both began with an unexplained sound. The outgoing suggestion after the fourth was “an unusual sound in nature”. The story memory captured the trapped bird and its escape, omitting the event that prompted the search.

I held each completed story, its brief, feedback and previous memory fixed and called the handoff service three times per story. The two sound stories were the target cases. The train and card stories were controls.

| Guidance | Explicit sound themes after sound stories | Distinct suggestions across 12 samples, ignoring case |
| --- | ---: | ---: |
| Original | 2 of 6 | 8 |
| Exclude the setting, trigger and solution | 0 of 6 | 7 |
| Include what sets the action in motion when checking variety | 0 of 6 | 11 |

All 36 responses retained the expected complexity without a fallback. The stronger exclusion yielded five community or neighborhood celebrations. The shorter change still suggested variations on weather and quiet discoveries. I kept it as the smaller intervention. These are counts of suggestions, not independent measurements of finished-story variety.
