import {
	type KeyboardEvent as ReactKeyboardEvent,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { askLanguageTutor, type LanguageTutorChatMessage } from "../../ai";
import { type Language, languageBotImageUrl } from "../../languages";
import {
	readSelectedChatModel,
	saveSelectedChatModel,
} from "../../modelSelection/modelSelectionStore";
import { CHAT_MODELS, type ChatModelId } from "../../models";
import type { StorySegment } from "../types";

interface LanguageChatModalProps {
	language: Language;
	isOpen: boolean;
	onOpen: () => void;
	segments: StorySegment[];
	currentTarget: string | null;
	backgroundIntro?: string;
	languageFocus?: string;
	onClose: () => void;
	/** Hands learner questions to the story's finish-evidence buffer. */
	onCaptureQuestions: (questions: string[]) => void;
	/** A question asked from elsewhere (a word popover), sent once on open. */
	pendingQuestion?: { id: number; text: string } | null;
}

type ChatEntry = LanguageTutorChatMessage & { id: string };

function useMobileTutor(isOpen: boolean) {
	const [tucked, setTucked] = useState(false);
	const assistant = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const mobile = window.matchMedia("(max-width: 620px)");
		let anchor = window.scrollY;
		function onScroll() {
			if (!mobile.matches) return;
			const y = Math.max(
				0,
				Math.min(
					window.scrollY,
					document.documentElement.scrollHeight - window.innerHeight,
				),
			);
			if (y > 0 && Math.abs(y - anchor) < 24) return;
			setTucked(y > anchor);
			anchor = y;
		}
		function reset() {
			anchor = window.scrollY;
			setTucked(false);
		}
		reset();
		if (!isOpen) window.addEventListener("scroll", onScroll, { passive: true });
		mobile.addEventListener("change", reset);
		return () => {
			window.removeEventListener("scroll", onScroll);
			mobile.removeEventListener("change", reset);
		};
	}, [isOpen]);

	// A software keyboard can shrink the visible area without resizing the page.
	useEffect(() => {
		const viewport = window.visualViewport;
		const panel = assistant.current;
		if (!isOpen || !viewport || !panel) return;
		const fit = () => {
			panel.style.setProperty("--chat-height", `${viewport.height}px`);
			panel.style.setProperty("--chat-top", `${viewport.offsetTop}px`);
		};
		fit();
		viewport.addEventListener("resize", fit);
		viewport.addEventListener("scroll", fit);
		return () => {
			viewport.removeEventListener("resize", fit);
			viewport.removeEventListener("scroll", fit);
		};
	}, [isOpen]);
	return { assistant, tucked };
}

export function LanguageChatModal({
	language,
	isOpen,
	onOpen,
	segments,
	currentTarget,
	backgroundIntro,
	languageFocus,
	onClose,
	onCaptureQuestions,
	pendingQuestion,
}: LanguageChatModalProps) {
	const { assistant, tucked } = useMobileTutor(isOpen);
	const [messages, setMessages] = useState<ChatEntry[]>([]);
	const [input, setInput] = useState("");
	const [model, setModel] = useState<ChatModelId>(readSelectedChatModel);
	const [isSending, setIsSending] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const inputRef = useRef<HTMLTextAreaElement>(null);
	const logRef = useRef<HTMLDivElement>(null);
	const nextMessageIdRef = useRef(0);
	const sessionIdRef = useRef(0);

	const closeChat = useCallback(() => {
		// Fold this session's questions into the story's finish baseline before the
		// transient transcript is cleared.
		if (messages.length > 0) {
			onCaptureQuestions(
				messages
					.filter((message) => message.role === "user")
					.map((message) => message.content),
			);
		}
		sessionIdRef.current += 1;
		nextMessageIdRef.current = 0;
		setMessages([]);
		setInput("");
		setError(null);
		setIsSending(false);
		onClose();
	}, [messages, onClose, onCaptureQuestions]);

	function createMessage(
		role: LanguageTutorChatMessage["role"],
		content: string,
	): ChatEntry {
		const id = nextMessageIdRef.current;
		nextMessageIdRef.current += 1;
		return { id: `language-chat-${id}`, role, content };
	}

	useEffect(() => {
		if (!isOpen) return undefined;
		inputRef.current?.focus();
		function onKey(event: KeyboardEvent) {
			if (event.key === "Escape") closeChat();
		}
		document.addEventListener("keydown", onKey);
		return () => document.removeEventListener("keydown", onKey);
	}, [isOpen, closeChat]);

	useEffect(() => {
		if (!isOpen) return;
		logRef.current?.scrollTo({
			top: logRef.current.scrollHeight,
			behavior: "smooth",
		});
	});

	async function submitQuestion(question: string) {
		const trimmed = question.trim();
		if (!trimmed || isSending) return;

		const nextMessages: ChatEntry[] = [
			...messages,
			createMessage("user", trimmed),
		];
		setMessages(nextMessages);
		setInput("");
		setError(null);
		setIsSending(true);
		const sessionId = sessionIdRef.current;

		try {
			const answer = await askLanguageTutor({
				language,
				segments,
				currentTarget,
				backgroundIntro,
				languageFocus,
				conversation: messages,
				question: trimmed,
				model,
			});
			if (sessionId !== sessionIdRef.current) return;
			setMessages([...nextMessages, createMessage("assistant", answer)]);
		} catch (err) {
			if (sessionId !== sessionIdRef.current) return;
			const message = err instanceof Error ? err.message : String(err);
			setError(`${language.label} Bot could not answer: ${message}`);
		} finally {
			if (sessionId === sessionIdRef.current) {
				setIsSending(false);
			}
		}
	}

	// `submitQuestion` is recreated every render; the ref lets the effect below
	// send each pending question exactly once without re-running on every render.
	const submitQuestionRef = useRef(submitQuestion);
	submitQuestionRef.current = submitQuestion;
	const sentPendingIdRef = useRef<number | null>(null);
	useEffect(() => {
		if (!isOpen || !pendingQuestion || isSending) return;
		if (sentPendingIdRef.current === pendingQuestion.id) return;
		sentPendingIdRef.current = pendingQuestion.id;
		void submitQuestionRef.current(pendingQuestion.text);
	}, [isOpen, pendingQuestion, isSending]);

	function handleKeyDown(event: ReactKeyboardEvent<HTMLTextAreaElement>) {
		if (event.key === "Enter" && !event.shiftKey) {
			event.preventDefault();
			void submitQuestion(input);
		}
	}

	return (
		<div
			ref={assistant}
			data-tucked={tucked}
			className={`language-chat-assistant${
				isOpen ? " language-chat-assistant--open" : ""
			}`}
		>
			<button
				type="button"
				className="language-bot-character"
				onClick={isOpen ? closeChat : onOpen}
				aria-label={
					isOpen ? `Close ${language.label} Bot` : `Ask ${language.label} Bot`
				}
				title={
					isOpen ? `Close ${language.label} Bot` : `Ask ${language.label} Bot`
				}
			>
				<img src={languageBotImageUrl(language)} alt="" draggable={false} />
			</button>

			{isOpen && (
				<section
					className="language-chat-panel"
					role="dialog"
					aria-label={`${language.label} Bot`}
				>
					<header className="language-chat-header">
						<div className="language-chat-title">
							<span className="language-chat-avatar" aria-hidden="true">
								<img
									src={languageBotImageUrl(language)}
									alt=""
									draggable={false}
								/>
							</span>
							<div>
								<h2>{language.label} Bot</h2>
								<p>Ask about the story, grammar, or vocabulary.</p>
							</div>
						</div>
						<button
							type="button"
							className="language-chat-close"
							onClick={closeChat}
							aria-label={`Close ${language.label} Bot`}
						>
							✕
						</button>
					</header>

					<div className="language-chat-toolbar">
						<label className="language-chat-model">
							<span className="language-chat-model-label">Model</span>
							<select
								value={model}
								onChange={(event) => {
									const next = event.target.value as ChatModelId;
									setModel(next);
									saveSelectedChatModel(next);
								}}
							>
								{CHAT_MODELS.map((textModel) => (
									<option key={textModel.id} value={textModel.id}>
										{textModel.label}
									</option>
								))}
							</select>
						</label>
					</div>

					<div className="language-chat-log" ref={logRef}>
						{messages.length === 0 ? (
							<div className="language-chat-empty">
								<p>
									I can explain the current passage or answer follow-up
									questions.
								</p>
							</div>
						) : (
							messages.map((message) => (
								<div
									className={`language-chat-message language-chat-message--${message.role}`}
									key={message.id}
								>
									{message.content}
								</div>
							))
						)}
						{isSending && (
							<div className="language-chat-message language-chat-message--assistant language-chat-message--thinking">
								Thinking...
							</div>
						)}
					</div>

					{error && <p className="language-chat-error">{error}</p>}

					<form
						className="language-chat-form"
						onSubmit={(event) => {
							event.preventDefault();
							void submitQuestion(input);
						}}
					>
						<textarea
							ref={inputRef}
							value={input}
							onChange={(event) => setInput(event.target.value)}
							onKeyDown={handleKeyDown}
							rows={3}
							placeholder="Ask your question..."
						/>
						<button type="submit" disabled={!input.trim() || isSending}>
							Send
						</button>
					</form>
				</section>
			)}
		</div>
	);
}
