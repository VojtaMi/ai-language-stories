import { useState } from "react";
import { type reviewWords, WORD_PATTERN } from "./wordTargets";

export interface WordReviewProps {
	reviewCards: ReturnType<typeof reviewWords>;
	lang: string;
}

export function WordReview({ reviewCards, lang }: WordReviewProps) {
	const [queue, setQueue] = useState<typeof reviewCards | null>(null);
	const [revealed, setRevealed] = useState(false);
	if (!reviewCards.length) return null;
	const card = queue?.[0];
	function advance(again: boolean) {
		if (!queue || !card) return;
		setQueue(again ? [...queue.slice(1), card] : queue.slice(1));
		setRevealed(false);
	}
	return (
		<div className="word-review" aria-live="polite">
			{!card ? (
				<>
					{queue && <p>All words reviewed.</p>}
					<button
						type="button"
						className="story-practice__choice story-practice__match-item"
						onClick={() => setQueue(reviewCards)}
					>
						Review {reviewCards.length}{" "}
						{reviewCards.length === 1 ? "word" : "words"} you looked up
					</button>
				</>
			) : (
				<>
					<p className="story-practice__eyebrow">
						Part {card.part} · {queue.length} left
					</p>
					<p className="story-practice__subheading">
						What does the highlighted word mean here?
					</p>
					<p lang={lang}>
						{Array.from(card.text.matchAll(WORD_PATTERN), (match) =>
							match.index === card.offset || match.index === card.partner ? (
								<mark key={match.index}>{match[1]}</mark>
							) : (
								match[1]
							),
						)}
					</p>
					{revealed && <strong>{card.translation}</strong>}
					<div className="story-completion__actions">
						<button
							type="button"
							className="story-practice__button"
							onClick={() => (revealed ? advance(false) : setRevealed(true))}
						>
							{revealed ? "Got it" : "Show meaning"}
						</button>
						{revealed && (
							<button
								type="button"
								className="story-practice__choice story-practice__match-item"
								onClick={() => advance(true)}
							>
								Again
							</button>
						)}
						<button
							type="button"
							className="word-review__close"
							onClick={() => {
								setQueue(null);
								setRevealed(false);
							}}
						>
							Stop review
						</button>
					</div>
				</>
			)}
		</div>
	);
}
