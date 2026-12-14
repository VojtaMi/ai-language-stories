import { type ReactNode, useState } from "react";

interface ListeningPassageProps {
	progress: string | null;
	listenFirst: boolean;
	onListenFirstChange: (enabled: boolean) => void;
	hasNarration: boolean;
	children: ReactNode;
}

// The reader remounts this for each part. Only the listening preference carries over.
export function ListeningPassage({
	progress,
	listenFirst,
	onListenFirstChange,
	hasNarration,
	children,
}: ListeningPassageProps) {
	const [revealed, setRevealed] = useState(false);
	const hidden = hasNarration && listenFirst && !revealed;
	return (
		<>
			<div className="story__reading-header">
				{progress && <p className="story__reading-progress">{progress}</p>}
				{hasNarration && (
					<label className="story__listening">
						<input
							type="checkbox"
							checked={listenFirst}
							onChange={(event) => {
								setRevealed(false);
								onListenFirstChange(event.target.checked);
							}}
						/>
						Listen first
					</label>
				)}
			</div>
			{hidden ? (
				<button
					type="button"
					className="story__reveal"
					onClick={() => setRevealed(true)}
				>
					Show text
				</button>
			) : (
				children
			)}
		</>
	);
}
