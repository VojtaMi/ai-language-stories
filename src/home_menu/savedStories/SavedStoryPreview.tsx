import { getLanguage } from "../../languages";
import type { SavedStorySummary } from "../../saves";

interface SavedStoryPreviewProps {
	story: SavedStorySummary;
	onResume: (id: string) => void;
	onDelete: (id: string) => void;
}

export function SavedStoryPreview({
	story,
	onResume,
	onDelete,
}: SavedStoryPreviewProps) {
	const { locale } = getLanguage(story.genreId);
	return (
		<article className="saved-story">
			{story.coverUrl && (
				<img
					loading="lazy"
					className="saved-story__cover"
					src={story.coverUrl}
					alt=""
					onError={(event) => {
						event.currentTarget.hidden = true;
					}}
				/>
			)}
			<div className="saved-story__body">
				<p className="saved-story__status">{storyStatus(story)}</p>
				<h3 lang={locale}>
					<button
						type="button"
						className="saved-story__open"
						onClick={() => onResume(story.id)}
						disabled={story.isOutdatedReadingStory}
					>
						{story.title}
					</button>
				</h3>
				{story.preview && (
					<p className="saved-story__preview" lang={locale}>
						{story.preview}
					</p>
				)}
			</div>
			<div className="saved-story__footer">
				<time dateTime={story.createdAt}>{formatDate(story.createdAt)}</time>
				<button
					type="button"
					className="saved-story__delete"
					aria-label={`Delete ${story.title}`}
					onClick={() => {
						if (
							window.confirm(
								`Delete “${story.title}” and its reading progress from this browser?`,
							)
						)
							onDelete(story.id);
					}}
				>
					Delete
				</button>
			</div>
		</article>
	);
}

function storyStatus(story: SavedStorySummary) {
	if (story.isOutdatedReadingStory) return "Older format · unavailable";
	if (story.phase === "finished") return "Finished";
	if (story.phase === "recap" || story.phase === "recap-loading")
		return "Continue recap";
	if (story.readingPartIndex && story.totalParts)
		return `Continue · Part ${story.readingPartIndex} of ${story.totalParts}`;
	return "Continue";
}

function formatDate(value: string) {
	return new Intl.DateTimeFormat(undefined, {
		dateStyle: "medium",
	}).format(new Date(value));
}
