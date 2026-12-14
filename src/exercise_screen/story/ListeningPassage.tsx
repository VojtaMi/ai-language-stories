import { type ReactNode, useState } from "react";
import { GalleryModal } from "../../gallery/GalleryModal";

interface ListeningPassageProps {
	progress: string | null;
	imageUrl: string | null;
	hasNarration: boolean;
	children: ReactNode;
}

const MODE_KEY = "story-reader-mode";

// The reader remounts this for each part. Only the preferred mode carries over.
export function ListeningPassage({
	progress,
	imageUrl,
	hasNarration,
	children,
}: ListeningPassageProps) {
	const [showText, setShowText] = useState(
		() => localStorage.getItem(MODE_KEY) !== "listen",
	);
	const [expanded, setExpanded] = useState(false);
	const [failedUrl, setFailedUrl] = useState<string | null>(null);
	function toggleText() {
		setShowText(!showText);
		localStorage.setItem(MODE_KEY, showText ? "listen" : "read");
	}

	return (
		<>
			<div className="story__reading-header">
				{progress && <p className="story__reading-progress">{progress}</p>}
				{hasNarration && (
					<button
						type="button"
						className="story__text-toggle"
						aria-pressed={showText}
						title={showText ? "Hide text" : "Show text"}
						onClick={toggleText}
					>
						Text
					</button>
				)}
			</div>
			{!hasNarration || showText ? (
				children
			) : imageUrl && imageUrl !== failedUrl ? (
				<>
					<button
						type="button"
						className="story__illustration"
						aria-label="Enlarge illustration"
						onClick={() => setExpanded(true)}
					>
						<img
							key={imageUrl}
							src={imageUrl}
							alt=""
							onError={() => setFailedUrl(imageUrl)}
						/>
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							fill="none"
							stroke="currentColor"
							strokeWidth="2"
						>
							<path d="M4 10V4h6m4 0h6v6m0 4v6h-6m-4 0H4v-6" />
						</svg>
					</button>
					{expanded && (
						<GalleryModal
							images={[imageUrl]}
							onClose={() => setExpanded(false)}
						/>
					)}
				</>
			) : null}
		</>
	);
}
