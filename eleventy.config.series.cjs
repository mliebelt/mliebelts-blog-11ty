// Book series, maintained in _data/series.json.
//
// Volumes are listed in reading order. "book" is the folder name in content/books and marks
// a volume as read, "read": true does the same for a volume without a text in the blog.
// "nr" is the publisher's number. "dropped": true marks a series that will not be continued.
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
			const state = read === volumes.length ? "complete" : series.dropped ? "dropped" : "open";
			return { ...series, volumes, read, state };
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
