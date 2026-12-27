// Finds covers for staged books by ISBN and stores them next to index.md.
//
//   node scripts/fetch-covers.cjs [--write]          all staged books without cover
//   node scripts/fetch-covers.cjs --clipboard 261024 take the image in the clipboard instead,
//                                                    replaces an existing cover
//
// Sources: Deutsche Nationalbibliothek, then Open Library. Without --write nothing is changed.
// For books neither of them knows: copy the image in the browser, then use --clipboard
// (needs wl-paste, so Wayland).
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");
const sharp = require("sharp");

const STAGING = path.join(__dirname, "../content/books-staging");
const MAX_HEIGHT = 600;
const MIN_WIDTH = 150; // anything smaller is a thumbnail or placeholder
const SOURCES = [
	["DNB", (isbn) => `https://portal.dnb.de/opac/mvb/cover?isbn=${isbn}`],
	["Open Library", (isbn) => `https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`],
];

function readBook(id) {
	const file = path.join(STAGING, id, "index.md");
	const text = fs.readFileSync(file, "utf8");
	const get = (key) => (text.match(new RegExp(`^${key}:[ \\t]*["']?(.*?)["']?[ \\t]*$`, "m")) || [])[1] || "";
	return { id, file, text, title: get("title"), cover: get("cover"), isbn: get("isbn").replace(/-/g, "") };
}

const FILLERS = new Set(("der die das des dem den ein eine einer eines und oder von vom mit im in am an auf zu zur zum " +
	"was wie wir mein the a an of and to in on with how").split(" "));

// Short file name: first two words of the main title that are not fillers
function coverName(title) {
	const umlauts = { ä: "ae", ö: "oe", ü: "ue", ß: "ss" };
	const words = title.split(/:| - | – | oder /)[0].toLowerCase()
		.replace(/[äöüß]/g, (c) => umlauts[c])
		.normalize("NFKD").replace(/\p{M}/gu, "").replace(/['’]/g, "")
		.split(/[^a-z0-9]+/).filter(Boolean);
	const main = words.filter((word) => !FILLERS.has(word));
	return (main.length ? main : words).slice(0, 2).join("-") || "cover";
}

async function download(isbn) {
	for (const [source, url] of SOURCES) {
		try {
			const response = await fetch(url(isbn), { signal: AbortSignal.timeout(15000) });
			if (!response.ok) continue;
			const data = Buffer.from(await response.arrayBuffer());
			const { width } = await sharp(data).metadata();
			if (width >= MIN_WIDTH) return { source, data };
		} catch (error) {
			console.error(`  ${source}, ${isbn}: ${error.message}`);
		}
	}
	return null;
}

async function save(book, data, replace = false) {
	const name = `${coverName(book.title)}.jpg`;
	const target = path.join(STAGING, book.id, name);
	if (!replace && fs.existsSync(target)) throw new Error(`${target} already exists`);
	await sharp(data).rotate().flatten({ background: "white" })
		.resize({ height: MAX_HEIGHT, withoutEnlargement: true }).jpeg({ quality: 90 }).toFile(target);
	fs.writeFileSync(book.file, book.text.replace(/^cover:.*$/m, `cover: "./${name}"`));
}

async function main() {
	const args = process.argv.slice(2);
	if (args[0] === "--clipboard") {
		if (!/^\d{6}(-\d+)?$/.test(args[1] || "")) throw new Error("Usage: --clipboard YYMMDD");
		const book = readBook(args[1]);
		const data = execFileSync("wl-paste", ["--type", "image/png"], { maxBuffer: 50 * 1024 * 1024 });
		await save(book, data, true);
		console.log(`SAVED   ${book.id}  ${book.title}: ${coverName(book.title)}.jpg`);
		return;
	}
	const write = args.includes("--write");
	const books = fs.readdirSync(STAGING).filter((id) => fs.existsSync(path.join(STAGING, id, "index.md")))
		.map(readBook).filter((b) => !b.cover);
	let found = 0;
	// Three at a time, to be polite to the servers
	for (let i = 0; i < books.length; i += 3) {
		await Promise.all(books.slice(i, i + 3).map(async (book) => {
			const image = /^\d{13}$/.test(book.isbn) ? await download(book.isbn) : null;
			if (!image) return console.log(`MISSING ${book.id}  ${book.title} (${book.isbn || "no ISBN"})`);
			if (write) await save(book, image.data);
			found++;
			console.log(`${write ? "SAVED  " : "FOUND  "} ${book.id}  ${book.title}: ${coverName(book.title)}.jpg (${image.source})`);
		}));
	}
	console.log(`\n${found} of ${books.length} covers ${write ? "saved" : "found"}`);
	if (!write && found) console.log("Nothing written. Add --write to store them.");
}

main().catch((error) => {
	console.error(`Error: ${error.message}`);
	process.exitCode = 1;
});
