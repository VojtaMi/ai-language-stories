import { useEffect, useState } from "react";
import { GalleryIcon } from "../../gallery/GalleryIcon";
import { GalleryModal } from "../../gallery/GalleryModal";
import { listStoryImages } from "../../gallery/galleryApi";
import type { StoryFeedbackRecord } from "../../storyFeedback";
import { StoryFeedbackForm } from "./StoryFeedbackForm";

import { WordReview, type WordReviewProps } from "./WordReview";

interface StoryCompletionViewProps extends WordReviewProps {
	storyId: string | null;
	currentImageUrl: string | null;
	readingTotalParts: number | null;
	storyFeedbackSubmittedAt: string | null;
	/** True only for a story just finished in this live session. */
	feedbackEditable: boolean;
	/** The prior feedback shown read-only when a finished save is reopened. */
	priorFeedback: string | null;
	canShowGallery: boolean;

	onSubmitStoryFeedback: (record: StoryFeedbackRecord) => void;
	onStoryFeedbackDraftChange: (record: StoryFeedbackRecord) => void;
}

export function StoryCompletionView({
	reviewCards,
	lang,
	storyId,
	currentImageUrl,
	readingTotalParts,
	storyFeedbackSubmittedAt,
	feedbackEditable,
	priorFeedback,
	canShowGallery,

	onSubmitStoryFeedback,
	onStoryFeedbackDraftChange,
}: StoryCompletionViewProps) {
	const [galleryOpen, setGalleryOpen] = useState(false);
	const [images, setImages] = useState<string[]>([]);
	useEffect(() => {
		let cancelled = false;
		setImages([]);
		if (!canShowGallery || !storyId) return;
		listStoryImages(storyId)
			.then((urls) => {
				if (!cancelled) setImages(urls);
			})
			.catch(() => {
				/* The current scene still opens the gallery. */
			});
		return () => {
			cancelled = true;
		};
	}, [canShowGallery, storyId]);
	const firstImageUrl = images[0] ?? currentImageUrl;
	const imageCount = images.length
		? images.length === 1
			? "1 image"
			: `${images.length} images`
		: "Gallery";
	return (
		<div className="story-completion">
			<p className="story-practice__eyebrow">Story complete</p>
			<h2 className="story-practice__heading">Congratulations</h2>
			<p className="story-practice__lede">
				{readingTotalParts !== null
					? `You finished all ${readingTotalParts} parts.`
					: "You finished the whole story."}
			</p>

			{canShowGallery && firstImageUrl && (
				<button
					type="button"
					className="story-completion__preview"
					onClick={() => setGalleryOpen(true)}
					aria-label={
						images.length ? `Open gallery, ${imageCount}` : "Open gallery"
					}
				>
					<img src={firstImageUrl} alt="" />
					<span className="story-completion__badge">
						<GalleryIcon />
						{imageCount}
					</span>
				</button>
			)}

			{galleryOpen && firstImageUrl && (
				<GalleryModal
					images={images.length ? images : [firstImageUrl]}
					onClose={() => setGalleryOpen(false)}
				/>
			)}
			<WordReview key={storyId} reviewCards={reviewCards} lang={lang} />
			{feedbackEditable ? (
				<>
					<hr className="story-practice__rule" />
					<StoryFeedbackForm
						key={storyId}
						onSubmit={onSubmitStoryFeedback}
						onDraftChange={onStoryFeedbackDraftChange}
						submitted={storyFeedbackSubmittedAt !== null}
					/>
				</>
			) : (
				priorFeedback && (
					<>
						<hr className="story-practice__rule" />
						<p className="story-practice__subheading">Your feedback</p>
						<p className="story-practice__paragraph">{priorFeedback}</p>
					</>
				)
			)}
		</div>
	);
}
