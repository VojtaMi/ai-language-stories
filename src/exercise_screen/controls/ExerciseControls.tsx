import { GalleryButton } from "../../gallery/GalleryButton";

interface ExerciseControlsProps {
	onBackToMenu: () => void;
	onOpenGallery?: () => void;
}

export function ExerciseControls({
	onBackToMenu,
	onOpenGallery,
}: ExerciseControlsProps) {
	return (
		<div className="controls">
			<button type="button" onClick={onBackToMenu}>
				← Back to menu
			</button>
			{onOpenGallery && <GalleryButton onClick={onOpenGallery} />}
		</div>
	);
}
