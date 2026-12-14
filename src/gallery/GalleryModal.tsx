import { useEffect, useRef, useState } from "react";
import "./gallery.css";

interface GalleryModalProps {
	images: string[];
	onClose: () => void;
}

export function GalleryModal({ images, onClose }: GalleryModalProps) {
	const dialog = useRef<HTMLDialogElement>(null);
	const [index, setIndex] = useState(0);
	const multiple = images.length > 1;
	useEffect(() => {
		const element = dialog.current;
		element?.showModal();
		return () => element?.close();
	}, []);
	function move(step: number) {
		setIndex((i) => (i + step + images.length) % images.length);
	}
	return (
		<dialog
			ref={dialog}
			className="gallery-modal"
			aria-label={multiple ? "Image gallery" : "Story illustration"}
			onCancel={onClose}
			onKeyDown={(event) => {
				if (event.key === "ArrowRight") move(1);
				if (event.key === "ArrowLeft") move(-1);
			}}
			onClick={(event) => {
				if (event.target === event.currentTarget) onClose();
			}}
		>
			<div className="gallery-content">
				<button
					type="button"
					className="gallery-close"
					onClick={onClose}
					aria-label={multiple ? "Close gallery" : "Close illustration"}
				>
					✕
				</button>
				<img
					className="gallery-image"
					src={images[index]}
					alt={
						multiple
							? `Story scene ${index + 1} of ${images.length}`
							: "Current story scene"
					}
				/>
				{multiple && (
					<div className="gallery-nav">
						<button
							type="button"
							onClick={() => move(-1)}
							aria-label="Previous image"
						>
							←
						</button>
						<span className="gallery-counter" aria-live="polite">
							{index + 1} / {images.length}
						</span>
						<button
							type="button"
							onClick={() => move(1)}
							aria-label="Next image"
						>
							→
						</button>
					</div>
				)}
			</div>
		</dialog>
	);
}
