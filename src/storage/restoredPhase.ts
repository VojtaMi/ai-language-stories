import type { StoryPhase } from "../exercise_screen/types";
import type { SavedStory } from "../saves";

/** Use the same resume point for the library and the reading session. */
export function restoredStoryPhase(save: SavedStory): StoryPhase {
	const readingTotalParts = save.readingStory?.parts?.length;
	return save.phase === "reading" &&
		save.currentTarget === null &&
		readingTotalParts !== undefined &&
		save.segments.filter((segment) => segment.author === "ai").length >=
			readingTotalParts
		? save.storyRecapLesson
			? "recap"
			: "recap-loading"
		: save.phase === "recap-loading" && save.storyRecapLesson
			? "recap"
			: save.phase;
}
