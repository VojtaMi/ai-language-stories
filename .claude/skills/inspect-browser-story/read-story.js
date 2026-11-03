// Run in the user's tab via chrome-mine evaluate_script (sourcePath).
// On a story page it returns that saved story; anywhere else it lists the
// saved stories. Long strings (image and audio data URLs) are truncated.
async () => {
	const db = await new Promise((resolve, reject) => {
		const request = indexedDB.open("language-story-reader");
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
	const stories = await new Promise((resolve, reject) => {
		const request = db.transaction("stories").objectStore("stories").getAll();
		request.onsuccess = () => resolve(request.result);
		request.onerror = () => reject(request.error);
	});
	const storyId = location.pathname.match(/\/story\/([^/]+)/)?.[1];
	const story = storyId && stories.find((saved) => saved.id === storyId);
	if (!story) {
		return stories.map(({ id, title, genreId, phase, updatedAt }) => ({
			id,
			title,
			genreId,
			phase,
			updatedAt,
		}));
	}
	return JSON.parse(
		JSON.stringify(story, (_key, value) =>
			typeof value === "string" && value.length > 2000
				? `${value.slice(0, 80)}…[${value.length} chars]`
				: value,
		),
	);
};
