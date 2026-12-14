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
	const [listen, setListen] = useState(
		() => localStorage.getItem(MODE_KEY) === "listen",
	);
	const [revealed, setRevealed] = useState(false);
	const [expanded, setExpanded] = useState(false);
	const [failedUrl, setFailedUrl] = useState<string | null>(null);
	const listening = hasNarration && listen;
	const illustrated = imageUrl && imageUrl !== failedUrl;

	function selectMode(mode: "read" | "listen") {
		setListen(mode === "listen");
		setRevealed(false);
		localStorage.setItem(MODE_KEY, mode);
	}

	return (
		<>
			<div className="story__reading-header">
				{progress && <p className="story__reading-progress">{progress}</p>}
				{hasNarration && (
					<fieldset className="story__modes" aria-label="Story mode">
						<button
							type="button"
							aria-pressed={!listen}
							onClick={() => selectMode("read")}
						>
							Read
						</button>
						<button
							type="button"
							aria-pressed={listen}
							onClick={() => selectMode("listen")}
						>
							Listen
						</button>
					</fieldset>
				)}
			</div>
			{listening && !revealed ? (
				<div className="story__scene">
					{illustrated && (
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
					)}
					<button
						type="button"
						className="story__reveal"
						onClick={() => setRevealed(true)}
					>
						Show text
					</button>
					{illustrated && expanded && (
						<GalleryModal
							images={[imageUrl]}
							onClose={() => setExpanded(false)}
						/>
					)}
				</div>
			) : (
				<>
					{children}
					{listening && (
						<button
							type="button"
							className="story__hide-text"
							onClick={() => setRevealed(false)}
						>
							Hide text
						</button>
					)}
				</>
			)}
		</>
	);
}
