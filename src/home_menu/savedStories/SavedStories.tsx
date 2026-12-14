import type { Language } from "../../languages";
import type { SavedStorySummary } from "../../saves";
import { SavedStoryPreview } from "./SavedStoryPreview";

interface SavedStoriesProps {
	savedStories: SavedStorySummary[];
	language: Language;
	savesError: string | null;
	onResume: (id: string) => void;
	onDelete: (id: string) => void;
}

export function SavedStories({
	savedStories,
	language,
	savesError,
	onResume,
	onDelete,
}: SavedStoriesProps) {
	const finished = savedStories.filter(
		(story) => story.wordCount !== undefined,
	);
	const words = finished.reduce(
		(sum, story) => sum + (story.wordCount ?? 0),
		0,
	);
	return (
		<section className="saved-stories" aria-labelledby="saved-stories-title">
			<div className="saved-stories__heading">
				<h2 id="saved-stories-title">Saved stories</h2>
				{finished.length > 0 && (
					<p>
						{finished.length} {finished.length === 1 ? "story" : "stories"}{" "}
						finished · {words.toLocaleString()} {words === 1 ? "word" : "words"}{" "}
						in total
					</p>
				)}
			</div>
			{savesError && <p className="story__error">{savesError}</p>}
			{savedStories.length === 0 ? (
				<p className="saved-stories__empty">
					Your {language.label} stories will appear here.
				</p>
			) : (
				<div className="saved-stories__list">
					{savedStories.map((story) => (
						<SavedStoryPreview
							key={story.id}
							story={story}
							onResume={onResume}
							onDelete={onDelete}
						/>
					))}
				</div>
			)}
		</section>
	);
}
