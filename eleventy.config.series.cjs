// Book series, maintained in _data/series.json.
//
// Volumes are listed in reading order. "book" is the folder name in content/books and marks
// a volume as read, "read": true does the same for a volume without a text in the blog.
// "total" is for long series that are only partly listed: missing numbers are shown as gaps.
// "nr" is the publisher's number. "dropped": true marks a series that will not be continued.

// Adds an entry like "Bände 6 bis 11" wherever numbers are missing
const withGaps = (volumes, total) => {
	const rows = [];
	let next = 1;
	for (const volume of [...volumes, { nr: total + 1 }]) {
		const last = volume.nr - 1;
		if (last === next) rows.push({ gap: `Band ${next}` });
		if (last > next) rows.push({ gap: `Bände ${next} bis ${last}` });
		if (volume.title) rows.push(volume);
		next = volume.nr + 1;
	}
	return rows;
};

module.exports = (eleventyConfig) => {
	// Adds the state and the URLs of the books. Unknown books stop the build.
	eleventyConfig.addFilter("resolveSeries", (allSeries, posts) => {
		const urls = new Map(posts.map((post) => [post.fileSlug, post.url]));
		return allSeries.map((series) => {
			const volumes = series.volumes.map((volume) => {
				if (volume.book && !urls.has(volume.book)) {
					throw new Error(`series.json: "${volume.title}" refers to unknown book ${volume.book}`);
				}
				return { ...volume, read: Boolean(volume.book || volume.read), url: urls.get(volume.book) };
			});
			const read = volumes.filter((volume) => volume.read).length;
			const total = series.total || volumes.length;
			const state = read === total ? "complete" : series.dropped ? "dropped" : "open";
			return { ...series, volumes: series.total ? withGaps(volumes, total) : volumes, total, read, state };
		});
	});

	eleventyConfig.addFilter("seriesOfBook", (allSeries, book) =>
		allSeries.filter((series) => series.volumes.some((volume) => volume.book === book)));

	// Most recently read series first
	const lastRead = (series) => series.volumes.map((volume) => volume.book || "").sort().pop();
	eleventyConfig.addFilter("seriesByState", (allSeries, state) =>
		allSeries.filter((series) => series.state === state)
			.sort((a, b) => lastRead(b).localeCompare(lastRead(a))));
};
