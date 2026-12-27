// Creates staging entries for books from a Storygraph export that are not in the blog yet.
//
//   node scripts/import-storygraph.cjs export.csv [--since YYYY-MM-DD] [--write]
//
// Without --write nothing is changed, the script only lists what it would do.
// Books already in content/books or content/books-staging are recognized by ISBN,
// or by title and author. A new title on the date of a known book is only reported
// (CHECK), it is usually a translation. Newer reading dates of known books are reported as rereads.
const fs = require("fs");
const path = require("path");
const { readAuthors, findSimilar } = require("./similar-authors.cjs");

const ROOT = path.join(__dirname, "..");
const BOOKS = path.join(ROOT, "content/books");
const STAGING = path.join(ROOT, "content/books-staging");

function parseCsv(text) {
	const rows = [];
	let row = [], field = "", quoted = false;
	for (let i = 0; i < text.length; i++) {
		const c = text[i];
		if (quoted) {
			if (c === '"' && text[i + 1] === '"') { field += '"'; i++; }
			else if (c === '"') quoted = false;
			else field += c;
		} else if (c === '"') quoted = true;
		else if (c === ",") { row.push(field); field = ""; }
		else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
		else if (c !== "\r") field += c;
	}
	if (field || row.length) { row.push(field); rows.push(row); }
	const header = rows.shift().map((h) => h.replace(/^\uFEFF/, ""));
	return rows.filter((r) => r.length === header.length)
		.map((r) => Object.fromEntries(header.map((h, i) => [h, r[i].trim()])));
}

function normalize(s) {
	return s.toLowerCase().replace(/ß/g, "ss").normalize("NFKD").replace(/\p{M}/gu, "")
		.replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

const isbnOf = (s) => (/^(\d{13}|\d{9}[\dXx])$/.test(s.replace(/-/g, "")) ? s.replace(/-/g, "") : "");

function readBooks(dir) {
	return fs.readdirSync(dir, { withFileTypes: true })
		.map((e) => path.join(dir, e.name, "index.md"))
		.filter((f) => fs.existsSync(f))
		.map((file) => {
			const text = fs.readFileSync(file, "utf8");
			const get = (key) => (text.match(new RegExp(`^${key}:[ \\t]*["']?(.*?)["']?[ \\t]*$`, "m")) || [])[1] || "";
			return {
				file, title: normalize(get("title")), author: normalize(get("author")), isbn: isbnOf(get("isbn")),
				dates: [get("date"), ...(get("reread").match(/\d{4}-\d{2}-\d{2}/g) || [])],
			};
		});
}

function isSameBook(book, title, authors, isbn) {
	if (isbn && book.isbn === isbn) return true;
	if (!authors.includes(book.author.split(" ").at(-1))) return false;
	if (book.title === title) return true;
	const [short, long] = [book.title, title].sort((a, b) => a.length - b.length);
	return short.length > 5 && ` ${long} `.includes(` ${short} `);
}

const args = process.argv.slice(2);
const write = args.includes("--write");
const sinceAt = args.indexOf("--since");
const since = sinceAt >= 0 ? args[sinceAt + 1] : "";
const csv = args.find((a, i) => !a.startsWith("--") && (sinceAt < 0 || i !== sinceAt + 1));
if (!csv || (sinceAt >= 0 && !/^\d{4}-\d{2}-\d{2}$/.test(since || ""))) {
	console.error("Usage: node scripts/import-storygraph.cjs export.csv [--since YYYY-MM-DD] [--write]");
	process.exit(1);
}

const books = [...readBooks(BOOKS), ...readBooks(STAGING)];
const authorNames = [...readAuthors().values()];
const template = fs.readFileSync(path.join(STAGING, "template-index.md"), "utf8");
const undated = [];
let count = 0;

const read = parseCsv(fs.readFileSync(csv, "utf8")).filter((r) => r["Read Status"] === "read")
	.sort((a, b) => a["Last Date Read"].localeCompare(b["Last Date Read"]));
for (const row of read) {
	const title = row.Title.split(" | ")[0].replace(/\s+/g, " ").trim();
	const author = row.Authors.split(",")[0].replace(/\s+/g, " ").trim();
	const isbn = isbnOf(row["ISBN/UID"]);
	const date = row["Last Date Read"].replace(/\//g, "-");
	const known = books.filter((b) => isSameBook(b, normalize(title), normalize(row.Authors).split(" "), isbn));
	if (known.length) {
		// A few days of difference are the same reading, not another one
		const day = (d) => new Date(d).getTime() / 86400000;
		const latest = Math.max(...known.flatMap((b) => b.dates).map(day).filter(Number.isFinite));
		if (date && date >= since && day(date) - latest > 30)
			console.log(`REREAD  ${date}  ${title} -> ${path.relative(ROOT, known[0].file)}`);
		continue;
	}
	if (!date) { undated.push(title); continue; }
	if (date < since) continue;

	// Often the same book in another language or with another subtitle
	const sameDay = books.find((b) => b.dates.includes(date));
	if (sameDay) {
		console.log(`CHECK   ${date}  ${title} (${author}): same date as ${path.relative(ROOT, sameDay.file)}, not created`);
		continue;
	}

	const base = date.slice(2).replace(/-/g, "");
	let id = base;
	for (let n = 2; [BOOKS, STAGING].some((d) => fs.existsSync(path.join(d, id))); n++) id = `${base}-${n}`;
	let hint = "";
	if (!authorNames.includes(author)) {
		const similar = findSimilar(author, authorNames);
		hint = similar.length ? `  [new author, similar: ${similar.join(", ")}]` : "  [new author]";
	}
	console.log(`${write ? "CREATED" : "NEW    "} ${date}  ${title} (${author})${isbn ? "" : "  [no ISBN]"}${hint}`);
	count++;
	if (!write) continue;
	const esc = (s) => s.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
	const text = template
		.replace("PLACEHOLDER_TITLE", () => esc(title))
		.replace("PLACEHOLDER_AUTHOR", () => esc(author))
		.replace("PLACEHOLDER_DATE", date)
		.replace("PLACEHOLDER_PATH", `/${id}`)
		.replace("PLACEHOLDER_TAGS", "[]")
		.replace('isbn: ""', `isbn: "${isbn}"`)
		.replace("## TITLE", () => `## ${title}`);
	fs.mkdirSync(path.join(STAGING, id));
	fs.writeFileSync(path.join(STAGING, id, "index.md"), text);
}
console.log(`\n${count} ${write ? "created" : "new"}, ${undated.length} skipped without reading date`);
if (!write && count) console.log("Nothing written. Add --write to create the entries.");
