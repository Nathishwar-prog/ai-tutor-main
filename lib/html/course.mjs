import { teaching } from "./teaching.mjs";
const chapters = [];
const rule = (label, path, content, attrs, count) => ({
  label,
  path,
  content,
  attrs,
  count,
});
const words = (label, path, count) => rule(label, path, true, {}, count);
const tag = (label, path, attrs) => rule(label, path, undefined, attrs);
let stage = "01 · Getting started";
function lab(
  chapterName,
  topic,
  explanation,
  example,
  task,
  starter,
  rules,
  links = [],
) {
  chapters.push({
    chapterName,
    stage,
    courseData: {
      chapterName,
      topics: [{ topic }, { topic: "Practice · " + task }],
    },
    lab: {
      topic,
      explanation,
      example,
      task,
      starter,
      rules,
      links,
      ...teaching[chapters.length],
    },
  });
}
lab(
  "Set up your workspace",
  "From a file to a web page",
  "HTML gives content meaning. The browser reads the tags in a text file and draws a page. The two panels below let you try that process right here. To work offline, follow these steps once.",
  "<h1>Hello, web!</h1>",
  "Publish your first heading",
  "<h1></h1>",
  [words("Write a greeting inside h1.", "h1")],
  [
    [
      "1. Choose a browser",
      "Use your current browser or download Firefox. Run the installer on Windows, drag Firefox to Applications on macOS, or install Firefox through your Linux software manager. Open it to check that it launches.",
      "https://www.mozilla.org/en-US/firefox/new/",
    ],
    [
      "2. Install Visual Studio Code",
      "Choose your operating system. Run the Windows setup wizard, move the extracted Mac app to Applications, or install the .deb or .rpm package with your Linux package manager. Open VS Code and choose File → Open Folder. Create a folder called field-guide.",
      "https://code.visualstudio.com/download",
    ],
    [
      "3. Add Live Preview (optional)",
      "VS Code supports HTML without extensions. For automatic previews, open Extensions, search for ms-vscode.live-server, verify the Microsoft publisher and choose Install. Only trust your own project folder.",
      "https://marketplace.visualstudio.com/items?itemName=ms-vscode.live-server",
    ],
    [
      "4. Save and view",
      "Create index.html in field-guide, copy the example and save. Double-click the file in your file manager or run Live Preview: Show Preview from the command palette. Change the greeting, save and refresh. Repeat the exercise in the editor below to record progress.",
      "https://code.visualstudio.com/docs/languages/html",
    ],
  ],
);
lab(
  "Tags and nesting",
  "Read a pair of tags",
  "In <p>Lake</p>, the first tag starts a paragraph, Lake is its text, and the slash marks the end. Nest strong inside p to mark important information. Close the inner element first. Notice which words become bold.",
  "<p>Bring <strong>water</strong> today.</p>",
  "Highlight one packing essential",
  "<p>Pack a map.</p>",
  [words("Nest strong inside a paragraph and give it text.", "p strong")],
);
lab(
  "The document skeleton",
  "Separate the tab title from the page",
  "Start a file with the HTML doctype to request standards mode. The html element wraps the document and lang identifies its language. In head, UTF-8 tells the browser how to decode characters. The title appears on the tab. Only body content appears on the page. In later exercises you can write body fragments alone.",
  '<!doctype html>\n<html lang="en">\n  <head>\n    <meta charset="utf-8">\n    <title>Trail notes</title>\n  </head>\n  <body>\n    <h1>Lake walk</h1>\n  </body>\n</html>',
  "Build a complete English page",
  "<!doctype html>\n<html>\n  <head></head>\n  <body></body>\n</html>",
  [
    tag("Keep the HTML doctype.", "doctype"),
    tag("Set lang to en on html.", "html", { lang: "en" }),
    tag("Declare charset utf-8 in head.", "head meta", { charset: "utf-8" }),
    words("Add a title in head.", "head title"),
    words("Add a visible h1 inside body.", "body h1"),
  ],
);
stage = "02 · Beginner";
lab(
  "Headings and paragraphs",
  "Make a page easy to scan",
  "Use one h1 for the page topic. Give each major part an h2, then use h3 for a subsection inside it. Choose levels by meaning. Put each idea in a separate p. Extra spaces in normal HTML text collapse into one.",
  "<h1>Field guide</h1>\n<h2>Birds</h2>\n<p>Listen at sunrise.</p>",
  "Write a short trail introduction",
  "<h1>My trail</h1>\n",
  [
    words("Give the page a heading.", "h1"),
    words("Name a section with h2.", "h2"),
    words("Describe it in a paragraph.", "p"),
  ],
);
lab(
  "Lists and sequences",
  "Decide whether order matters",
  "Use ul when you can swap items without changing their meaning. Choose ol for steps that must happen in sequence. Each li represents one item. The browser supplies bullets or numbers, so you can reorder content without editing labels.",
  "<ul>\n  <li>Hat</li>\n  <li>Water</li>\n</ul>\n<ol>\n  <li>Check weather</li>\n  <li>Choose a route</li>\n</ol>",
  "Pack for a two-step trip",
  "<ul>\n</ul>\n<ol>\n</ol>",
  [
    words("List two supplies inside ul using li.", "ul li", 2),
    words("Add two ordered steps using li inside ol.", "ol li", 2),
  ],
);
lab(
  "Links and destinations",
  "Connect a label to a URL",
  "An attribute adds information inside an opening tag. In an anchor, href identifies the destination. A full HTTPS URL opens another page. A # points to a unique id on this page. Use meaningful link text so a reader can predict where it goes. Links in this lab are visual only.",
  '<a href="#route">Read about the lake</a>\n<h2 id="route">Lake</h2>',
  "Link to a route heading",
  "<a>See the route</a>\n<h2>Route</h2>",
  [
    rule("Give the link text and href #route.", "a", true, { href: "#route" }),
    rule("Give the h2 text and id route.", "h2", true, { id: "route" }),
  ],
);
lab(
  "Images and captions",
  "Describe the important detail",
  "Save an image next to index.html. Set src to its filename. The img element has no closing tag. Write an alt description that can replace the image for someone who cannot see it. Use empty alt for decoration. A figcaption adds visible context for everyone. The studio uses a local illustration for every image.",
  '<figure>\n  <img src="peak.jpg" alt="Snowy peak">\n  <figcaption>North shore at dawn</figcaption>\n</figure>',
  "Caption a photo of a mountain",
  '<figure>\n  <img src="peak.jpg">\n</figure>',
  [
    tag("Keep peak.jpg and add descriptive alt text.", "figure img", {
      src: "peak.jpg",
      alt: "+",
    }),
    words("Write a figcaption inside figure.", "figure figcaption"),
  ],
);
lab(
  "Semantic page regions",
  "Give the page landmarks",
  "A header introduces the page. A nav groups important links. Put the unique content inside main, then use footer for credits. Landmarks help screen reader users jump between regions. Try reading only the region names to see whether the page makes sense.",
  '<header><h1>Trail club</h1></header>\n<nav><a href="#walk">Walks</a></nav>\n<main id="walk"><p>Meet at noon.</p></main>\n<footer>By Sam</footer>',
  "Organize a club homepage",
  "<header></header>\n<nav></nav>\n<main></main>\n<footer></footer>",
  [
    words("Introduce the club with h1 in header.", "header h1"),
    rule("Link to #walk in nav.", "nav a", true, { href: "#walk" }),
    rule("Give main the id walk and some content.", "main", true, {
      id: "walk",
    }),
    words("Credit the author in footer.", "footer"),
  ],
);
stage = "03 · Intermediate";
lab(
  "Articles and sections",
  "Group independent stories",
  "An article should make sense on its own, like a trip report. A section groups related ideas under a heading. Within the report, give the article a title and each section a lower-level heading. A plain div is useful when you only need a wrapper.",
  "<article>\n  <h1>Sunday hike</h1>\n  <section>\n    <h2>Weather</h2>\n    <p>Clear and cold.</p>\n  </section>\n</article>",
  "Structure a field report",
  "<article>\n</article>",
  [
    words("Title the article with h1.", "article h1"),
    words("Add a section with h2 inside article.", "article section h2"),
    words("Add a paragraph in an article section.", "article section p"),
  ],
);
lab(
  "Accessible data tables",
  "Connect cells to column headings",
  "A table is for data with relationships across rows and columns. A caption describes the whole dataset. Each tr creates a row. Put headings in th with scope set to col so assistive technology can associate them with values in td. Group headers in thead and records in tbody.",
  '<table>\n  <caption>Trail lengths</caption>\n  <thead><tr>\n    <th scope="col">Trail</th>\n    <th scope="col">Km</th>\n  </tr></thead>\n  <tbody><tr><td>Lake</td><td>4</td></tr></tbody>\n</table>',
  "Compare trail distances",
  "<table>\n  <thead><tr></tr></thead>\n  <tbody><tr></tr></tbody>\n</table>",
  [
    words("Add a caption.", "table caption"),
    rule(
      "Give two column headers scope col.",
      "table thead tr th",
      true,
      { scope: "col" },
      2,
    ),
    words("Provide two data cells in tbody.", "table tbody tr td", 2),
  ],
);
lab(
  "Forms and labels",
  "Name a control two ways",
  "The label’s for value matches an input id. Clicking the label focuses the field in a real form. The name becomes the key sent to a server. Use type email for address format checks and required to prevent an empty submission. Real services must validate again on the server. Preview controls are inert.",
  '<form>\n  <label for="mail">Email</label>\n  <input id="mail" name="email" type="email" required>\n  <button type="submit">Join</button>\n</form>',
  "Create a signup form",
  "<form>\n  <label>Email address</label>\n  <input>\n</form>",
  [
    rule("Connect a visible label with for mail.", "form label", true, {
      for: "mail",
    }),
    tag("Use id mail, name email, type email and required.", "form input", {
      id: "mail",
      name: "email",
      type: "email",
      required: true,
    }),
    rule("Label a submit button.", "form button", true, { type: "submit" }),
  ],
);
lab(
  "Grouped choices",
  "Offer one choice from a menu",
  "Wrap related controls in fieldset. Its first child, legend, gives the group a name. A select needs its own label. The option text is shown to the visitor while its value is sent under the select name. Choose short, stable values even if you later rename an option.",
  '<fieldset>\n  <legend>Trip</legend>\n  <label for="pace">Pace</label>\n  <select id="pace" name="pace">\n    <option value="slow">Gentle</option>\n    <option value="fast">Brisk</option>\n  </select>\n</fieldset>',
  "Offer two walking speeds",
  "<fieldset>\n  <legend>Walk</legend>\n</fieldset>",
  [
    words("Name the group with a legend.", "fieldset legend"),
    rule("Set label for to pace.", "fieldset label", true, { for: "pace" }),
    tag("Give select the id and name pace.", "fieldset select", {
      id: "pace",
      name: "pace",
    }),
    rule(
      "Supply two options with text and values.",
      "fieldset select option",
      true,
      { value: "+" },
      2,
    ),
  ],
);
lab(
  "Expandable answers",
  "Reveal supporting information",
  'A details element provides disclosure without JavaScript. Put summary first to give the toggle a useful name. Place the answer after it. The open attribute starts the answer expanded. Remove open entirely to start closed, since even open="false" means present.',
  "<details open>\n  <summary>When do we leave?</summary>\n  <p>At sunrise.</p>\n</details>",
  "Make an expanded FAQ",
  "<details>\n</details>",
  [
    tag("Start with details open.", "details", { open: true }),
    words("Write the question in summary.", "details summary"),
    words("Write an answer in a paragraph.", "details p"),
  ],
);
stage = "04 · Intermediate project";
lab(
  "Project · Build a trail guide",
  "Plan, assemble and review",
  "Design one page for a first-time visitor. Start with a title, then help them jump to the packing list. Include a photo description and an expandable safety tip. After checking the structure, put your work in the body of index.html. Open it in the browser and try Tab and Enter on the link and disclosure. Read it at phone width.",
  '<header><h1>Forest trail</h1></header>\n<nav><a href="#kit">Packing list</a></nav>\n<main>\n  <figure><img src="tree.jpg" alt="Pine grove"></figure>\n  <section id="kit">\n    <h2>Pack these</h2>\n    <ul><li>Hat</li><li>Water</li></ul>\n  </section>\n  <details><summary>Safety</summary><p>Stay together.</p></details>\n</main>',
  "Publish your own accessible trail guide",
  "<header></header>\n<nav></nav>\n<main>\n</main>",
  [
    words("Title the guide in header.", "header h1"),
    rule("Link to #kit from nav.", "nav a", true, { href: "#kit" }),
    tag(
      "Include a figure with an image and alt text in main.",
      "main figure img",
      { src: "+", alt: "+" },
    ),
    tag("Add a section with id kit to main.", "main section", { id: "kit" }),
    words("Give the section an h2.", "main section h2"),
    words("List two supplies in the section.", "main section ul li", 2),
    words("Add a safety summary in details.", "main details summary"),
    words("Write a safety tip in details.", "main details p"),
  ],
  [
    [
      "HTML element reference",
      "Look up an element’s purpose and permitted children when revising your guide.",
      "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements",
    ],
  ],
);
if (teaching.length !== chapters.length)
  throw Error("Missing chapter teaching material");
export default chapters;
