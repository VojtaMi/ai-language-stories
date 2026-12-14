import { useCallback, useEffect, useRef, useState } from "react";

type OpeningAudioStatus = "idle" | "loading" | "playing" | "blocked" | "error";

const BUTTON_LABEL: Record<OpeningAudioStatus, string> = {
	idle: "Play narration",
	loading: "Loading narration",
	playing: "Pause narration",
	blocked: "Play narration",
	error: "Narration failed - click to retry",
};

const BUTTON_GLYPH: Record<OpeningAudioStatus, string> = {
	idle: "▶",
	loading: "...",
	playing: "⏸",
	blocked: "▶",
	error: "!",
};

/** How far narration steps back on resuming, so the learner regains context. */
const RESUME_REWIND_SECONDS = 1;

interface OpeningAudioControlProps {
	audioUrl: string | null;
	playbackRate: number;
	onPlaybackRateChange: (rate: number) => void;
	/** Pauses narration while true and resumes it afterwards if it was playing. */
	interrupted?: boolean;
	isLoading?: boolean;
	hasError?: boolean;
	onRetry?: () => void;
	onPositionChange?: (time: number, duration: number) => void;
}

export function OpeningAudioControl({
	audioUrl,
	playbackRate,
	onPlaybackRateChange,
	interrupted = false,
	isLoading = false,
	hasError = false,
	onRetry,
	onPositionChange,
}: OpeningAudioControlProps) {
	const audioRef = useRef<HTMLAudioElement | null>(null);
	const [status, setStatus] = useState<OpeningAudioStatus>("idle");
	const [currentTime, setCurrentTime] = useState(0);
	const [duration, setDuration] = useState(0);
	const resumeAfterSeekRef = useRef(false);
	const resumeAfterInterruptRef = useRef(false);

	useEffect(() => {
		onPositionChange?.(currentTime, duration);
	}, [currentTime, duration, onPositionChange]);

	useEffect(() => {
		setCurrentTime(0);
		setDuration(0);
		resumeAfterInterruptRef.current = false;

		if (!audioUrl) {
			setStatus("idle");
			return;
		}

		const audio = new Audio(audioUrl);
		audioRef.current = audio;
		let cancelled = false;

		const handleEnd = () => {
			if (cancelled) return;
			setStatus("idle");
			setCurrentTime(audio.duration);
		};
		const handleTimeUpdate = () => {
			if (!cancelled) setCurrentTime(audio.currentTime);
		};
		const handleLoadedMetadata = () => {
			if (!cancelled) setDuration(audio.duration || 0);
		};
		audio.addEventListener("ended", handleEnd);
		audio.addEventListener("timeupdate", handleTimeUpdate);
		audio.addEventListener("loadedmetadata", handleLoadedMetadata);

		async function playOpeningAudio() {
			setStatus("loading");
			try {
				await audio.play();
				if (!cancelled) setStatus("playing");
			} catch (err) {
				console.warn("Opening audio autoplay was blocked.", err);
				if (!cancelled) setStatus("blocked");
			}
		}

		void playOpeningAudio();

		return () => {
			cancelled = true;
			audio.removeEventListener("ended", handleEnd);
			audio.removeEventListener("timeupdate", handleTimeUpdate);
			audio.removeEventListener("loadedmetadata", handleLoadedMetadata);
			audio.pause();
			audioRef.current = null;
		};
	}, [audioUrl]);

	useEffect(() => {
		const audio = audioRef.current;
		if (audioUrl && audio) audio.playbackRate = playbackRate;
	}, [audioUrl, playbackRate]);

	useEffect(() => {
		const audio = audioRef.current;
		if (!audio) return;
		if (interrupted) {
			if (audio.paused) return;
			resumeAfterInterruptRef.current = true;
			audio.pause();
			setStatus("idle");
			return;
		}
		if (!resumeAfterInterruptRef.current) return;
		resumeAfterInterruptRef.current = false;
		audio.currentTime = Math.max(0, audio.currentTime - RESUME_REWIND_SECONDS);
		setStatus("loading");
		audio.play().then(
			() => setStatus("playing"),
			() => setStatus("idle"),
		);
	}, [interrupted]);

	const toggle = useCallback(async () => {
		const audio = audioRef.current;
		if (!audio) return;
		// The learner took over playback; don't also resume when they close it.
		resumeAfterInterruptRef.current = false;

		if (status === "playing") {
			audio.pause();
			setStatus("idle");
			return;
		}

		setStatus("loading");
		try {
			await audio.play();
			setStatus("playing");
		} catch (err) {
			console.warn("Could not play opening audio.", err);
			setStatus("error");
		}
	}, [status]);

	const previewSeek = useCallback(
		(event: React.ChangeEvent<HTMLInputElement>) => {
			const nextTime = Number(event.target.value);
			setCurrentTime(nextTime);
			const audio = audioRef.current;
			if (audio) audio.currentTime = nextTime;
		},
		[],
	);

	const startSeek = useCallback(() => {
		const audio = audioRef.current;
		if (!audio || audio.paused) return;
		resumeAfterSeekRef.current = true;
		audio.pause();
		setStatus("idle");
	}, []);

	const commitSeek = useCallback(
		async (event: React.SyntheticEvent<HTMLInputElement>) => {
			const audio = audioRef.current;
			if (!audio) return;
			audio.currentTime = Number(event.currentTarget.value);

			if (!resumeAfterSeekRef.current) return;
			resumeAfterSeekRef.current = false;
			setStatus("loading");
			try {
				await audio.play();
				setStatus("playing");
			} catch (err) {
				console.warn("Could not resume opening audio after seeking.", err);
				setStatus("error");
			}
		},
		[],
	);

	const displayStatus: OpeningAudioStatus = !audioUrl
		? isLoading
			? "loading"
			: hasError
				? "error"
				: "idle"
		: status;

	if (!audioUrl && displayStatus === "idle") return null;

	const nextRate = playbackRate === 1 ? 0.9 : playbackRate === 0.9 ? 0.8 : 1;
	const progress = duration > 0 ? (currentTime / duration) * 100 : 0;

	return (
		<div className="story__opening-audio-group">
			<button
				type="button"
				className="story__opening-audio"
				data-status={displayStatus}
				aria-label={BUTTON_LABEL[displayStatus]}
				title={BUTTON_LABEL[displayStatus]}
				disabled={displayStatus === "loading"}
				onClick={() => {
					if (!audioUrl && displayStatus === "error") onRetry?.();
					else void toggle();
				}}
			>
				{BUTTON_GLYPH[displayStatus]}
			</button>
			<input
				type="range"
				className="story__opening-audio-bar"
				min={0}
				max={duration || 0}
				step={0.1}
				value={currentTime}
				disabled={!audioUrl || !duration}
				aria-label="Seek narration"
				onChange={previewSeek}
				onPointerDown={startSeek}
				onPointerUp={commitSeek}
				onKeyUp={commitSeek}
				style={{ "--progress": `${progress}%` } as React.CSSProperties}
			/>
			{audioUrl && (
				<button
					type="button"
					className="story__speed"
					data-adjusted={playbackRate !== 1}
					aria-label={`Narration speed ${playbackRate}×, change to ${nextRate}×`}
					title={`Change narration speed to ${nextRate}×`}
					onClick={() => onPlaybackRateChange(nextRate)}
				>
					{playbackRate}×
				</button>
			)}
		</div>
	);
}
