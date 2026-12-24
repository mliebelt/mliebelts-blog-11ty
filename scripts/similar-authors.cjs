// Finds existing authors whose name resembles a given name, to catch typos.
// Used by the build (eleventy.config.authors.cjs) and by scripts/create-new.bash.
//
// Command line: node scripts/similar-authors.cjs "Author Name"
//   exit 0: author exists with exactly this name
//   exit 3: author is new; similar existing names are printed, one per line
const fs = require("fs");
const path = require("path");

const AUTHORS_DIR = path.join(__dirname, "../content/authors");

// Returns a map from slug (file name without .md) to the name in the front matter.
function readAuthors(dir = AUTHORS_DIR) {
	const authors = new Map();
	for (const file of fs.readdirSync(dir)) {
		if (!file.endsWith(".md")) continue;
		const match = fs.readFileSync(path.join(dir, file), "utf8").match(/^name:\s*["']?(.*?)["']?\s*$/m);
		if (match) authors.set(file.slice(0, -3), match[1]);
	}
	return authors;
}

// Lower case, without accents, punctuation and repeated spaces.
function normalize(name) {
	return name
		.normalize("NFKD")
		.toLowerCase()
		.replace(/\p{M}/gu, "")
		.replace(/[^\p{L}\p{N}]+/gu, " ")
		.trim();
}

// Levenshtein distance: number of single character edits between two strings.
function distance(a, b) {
	let row = Array.from({ length: b.length + 1 }, (_, i) => i);
	for (let i = 1; i <= a.length; i++) {
		const next = [i];
		for (let j = 1; j <= b.length; j++) {
			next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
		}
		row = next;
	}
	return row[b.length];
}

function isSimilar(nameA, nameB) {
	const a = normalize(nameA);
	const b = normalize(nameB);
	// Same first and last name, so only middle names or initials differ
	const wordsA = a.split(" ");
	const wordsB = b.split(" ");
	if (wordsA[0] === wordsB[0] && wordsA.at(-1) === wordsB.at(-1)) return true;
	return distance(a, b) <= Math.max(1, Math.floor(Math.max(a.length, b.length) / 6));
}

function findSimilar(name, names) {
	return [...names].filter((other) => other !== name && isSimilar(name, other));
}

module.exports = { readAuthors, findSimilar };

if (require.main === module) {
	const name = process.argv[2] || "";
	const names = [...readAuthors().values()];
	if (names.includes(name)) process.exit(0);
	findSimilar(name, names).forEach((other) => console.log(other));
	process.exitCode = 3;
}
