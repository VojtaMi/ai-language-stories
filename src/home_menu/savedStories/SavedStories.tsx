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
	const finishedCount = savedStories.filter(
		(story) => story.phase === "finished",
	).length;
	return (
		<section className="saved-stories" aria-labelledby="saved-stories-title">
			<div className="saved-stories__heading">
				<h2 id="saved-stories-title">Saved stories</h2>
				{finishedCount > 0 && (
					<p>
						{finishedCount} {finishedCount === 1 ? "story" : "stories"} finished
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
