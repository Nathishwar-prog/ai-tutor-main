// Keep the teaching material paired with the same stable chapter positions as saved work.
export const teaching = [
  {
    concept:
      "A web page starts as an ordinary text file. HTML stands for HyperText Markup Language. Hypertext lets a reader follow links between documents. Markup is the extra information you put around words to describe what they mean. A browser reads that information and builds the page you see.",
    context:
      "Think of a small hiking club announcing its first walk. The club wants a title big enough to spot immediately. You will give that text a job as the main heading. HTML describes the job, CSS can change its appearance, and JavaScript can add behavior. Today you only need HTML. You can finish every exercise here without installing anything.",
    steps: [
      [
        "Read the source",
        "The left panel shows the characters you type into index.html. The file name index is a common choice for the first page of a site. The .html ending tells your computer which kind of file you saved.",
      ],
      [
        "Follow the browser",
        "The opening <h1> starts the main heading. Hello, web! is the text the visitor reads. The slash in </h1> tells the browser where that heading ends. The angle brackets disappear from the visible page.",
      ],
      [
        "Make a change",
        "Click between the two tags in the practice editor. Type Welcome to Pine Ridge. Watch the preview update as you type. When you work in a local file, save it with Ctrl+S or Command+S and refresh the browser to see the same change.",
      ],
    ],
    tip: "If a local browser shows the tags as plain text, check the full file name. Some text editors silently append .txt. Make sure your file is named index.html and lives inside the folder you opened.",
    challenge:
      "Imagine you are welcoming visitors to your own site. Give it a short, specific heading. Keep the tags intact and replace only the words inside. Choose Check & save when the preview shows your greeting.",
  },
  {
    concept:
      "An element is the complete unit formed by an opening tag, its contents and a closing tag. Contents can include other elements. When one element sits inside another, the outside element is the parent and the inside element is its child. This relationship is called nesting.",
    context:
      "A trip leader wants to emphasize one essential item without turning the whole packing reminder into a heading. The sentence belongs in a paragraph. Inside it, strong tells the browser that a particular word deserves special importance. A browser usually displays that word in bold.",
    steps: [
      [
        "Locate the parent",
        "The first <p> starts the paragraph. Read all the way to </p> to find the full sentence. Bring, water and today all belong to that one paragraph.",
      ],
      [
        "Find the child",
        "Select the strong tag. Only water lies between <strong> and </strong>. The spaces before and after that element belong to the surrounding paragraph. Removing them would join the words together.",
      ],
      [
        "Close from the inside out",
        "The browser must leave strong before it leaves p. Picture closing a small box before closing the larger box around it. For a different effect, move the closing strong tag after today and compare the emphasis.",
      ],
    ],
    tip: "A browser may repair crossed tags in surprising ways. This studio asks you to close paired tags explicitly so the boundaries stay easy to see. Indent nested elements when a sentence grows into several lines.",
    challenge:
      "Write a packing reminder in one paragraph. Mark just the essential item as important and leave the rest of the sentence in normal text. Read it aloud to check that your emphasis makes sense.",
  },
  {
    concept:
      "The short examples so far were fragments. A complete HTML file gives the browser more information, including the language of the document and the words to put on the browser tab. Think of a book with a cover and pages. The cover helps you identify the book before you read its contents.",
    context:
      "Imagine opening three trail guides at once. Their tab titles help you switch between them. Inside a guide, a more descriptive heading tells you which walk you are reading about. The tab and page can use different words because they come from different elements.",
    steps: [
      [
        "Start the document",
        '<!doctype html> tells browsers to use standards mode. It is a declaration and has no closing tag. The html element surrounds the rest. In lang="en", lang is the attribute name and en identifies English for tools such as speech readers.',
      ],
      [
        "Configure the tab",
        "The head contains information about the page. The meta declaration tells the browser to decode the file as UTF-8, which supports accented letters and many writing systems. Save your local file in UTF-8 too. Look for Trail notes in the preview bar.",
      ],
      [
        "Fill the page",
        "After </head>, the body holds the visible content. Lake walk is the h1, so it appears inside the page. Change the title alone, then the h1 alone, and observe which part of the preview changes each time.",
      ],
    ],
    tip: "The head element holds document information. A header element later in the course will introduce visible content inside the body. Their similar names are easy to mix up.",
    challenge:
      "Build the opening page for an English travel journal. Give the browser tab a short journal name and the page a longer heading about today’s destination. Verify both places before submitting.",
  },
  {
    concept:
      "Headings form a navigation outline. Imagine covering every paragraph on a page. The headings that remain should still tell you what the page contains and which ideas belong together. Readers who navigate by heading can use this outline to skip directly to a section.",
    context:
      "For a field guide, the whole book has a name, each animal group has a chapter and each species could have its own subsection. In HTML you can express that relationship with h1, h2 and h3. A paragraph then explains one idea under the nearest relevant heading.",
    steps: [
      [
        "Name the whole document",
        "Field guide gives the reader the broadest topic. The 1 in h1 identifies the highest heading rank. It does not count how many headings have appeared.",
      ],
      [
        "Add a section",
        "Birds is narrower than Field guide, so it becomes an h2. A second group such as Trees would also use h2. A particular bird under Birds could use h3.",
      ],
      [
        "Write the supporting idea",
        "Listen at sunrise is advice, so it belongs in p. Start a second p when the idea changes. The browser adds spacing between paragraphs even if the source lines sit right next to each other.",
      ],
    ],
    tip: "Typing a blank line in your source usually produces only a space on the page. Use paragraph elements to express separate ideas. Avoid skipping heading levels just to get smaller text.",
    challenge:
      "Introduce a real or imaginary trail. Use its name as the page heading, choose one feature such as the viewpoint for a section heading and write a sentence describing what a visitor will see.",
  },
  {
    concept:
      "Lists turn repeated ideas into separate items that readers can count and scan. Start with a simple test. If someone swapped the first and last items, would the instructions still work? A packing list survives that change. A sequence of directions may lead someone to the wrong place.",
    context:
      "An unordered list groups things of equal importance. An ordered list expresses a sequence. Both use the same li element for each item. The parent determines whether the browser displays bullets or numbers, so the same items can be presented differently by changing their container.",
    steps: [
      [
        "Read the supplies",
        "Hat and Water are two sibling li elements inside ul. Each opens and closes independently. The browser creates a new bullet for each item.",
      ],
      [
        "Read the process",
        "Inside ol, checking the weather comes before choosing a route. The browser numbers the steps in source order. You never need to type a number into the item itself.",
      ],
      [
        "Predict a change",
        "Insert a new li saying Check daylight between the two steps. The last item should become number three automatically. Try exchanging the two supplies and compare what changes.",
      ],
    ],
    tip: "If several supplies share one bullet, check that each has its own li. A nested list for a subgroup belongs inside the relevant parent li, before that item closes.",
    challenge:
      "Prepare a visitor for a walk. Provide at least two items to carry and two actions to take in order. Make the difference between supplies and actions clear even if someone only sees the bullets and numbers.",
  },
  {
    concept:
      "A link has two parts. The clickable words tell a visitor what to expect. The destination tells the browser where to go. You can link to an entire website, another file in your folder, or a specific place further down the current page.",
    context:
      "On a long walking guide, readers may want to skip the introduction. You can give the destination heading a unique name with id, then put a short link near the top. This is called a fragment link. It works even if you later insert several paragraphs above that heading.",
    steps: [
      [
        "Read the visible label",
        "The text between the a tags becomes the link label. Read about the lake still describes its destination when someone encounters the link on its own. Click here would leave that person guessing.",
      ],
      [
        "Match the target",
        'The value #route means find the element whose id is route. The # belongs in href only. The h2 uses id="route". The displayed heading can say Lake because its visible text and its identifier serve different purposes.',
      ],
      [
        "Try a real jump",
        "Copy the example into a local body and put enough paragraphs between the link and heading to make the page scroll. Activate the link with Enter. The address should end in #route and the heading should come into view. Studio previews keep navigation disabled.",
      ],
    ],
    tip: "Use a unique id and match its spelling and capitalization exactly. For a different page in the same folder, a relative path such as walks.html tells the browser which file to open.",
    challenge:
      "Create a shortcut to the route section. Write an informative label, use the destination #route and assign the matching identifier to the heading. Check your two attribute values side by side.",
  },
  {
    concept:
      "An image file lives separately from your HTML. An img element asks the browser to display it at a particular position. The browser uses src to locate the file and alt to supply an equivalent description when a visitor cannot use the picture.",
    context:
      "Suppose a mountain photo shows how steep the final stretch is. A useful description would tell someone that the trail zigzags up a snowy slope. A caption could add when the photo was taken. Those two details serve different readers and need not repeat each other.",
    steps: [
      [
        "Locate the file",
        'With src="peak.jpg", the browser looks in the same folder as index.html. If you move the file into a folder named photos, the path becomes photos/peak.jpg. The studio displays a sample mountain icon without requesting your file.',
      ],
      [
        "Supply an alternative",
        "The alt value Snowy peak describes what the image shows. Try changing the words to describe the shape of the ridge. The lab displays this description alongside the sample graphic so you can review it.",
      ],
      [
        "Group related content",
        "The figure surrounds both the img and figcaption. The caption gives context to the entire figure. The image itself is a void element, so you do not put text inside it or add an ending img tag.",
      ],
    ],
    tip: "A file path can work locally and fail after publishing if the capital letters differ. Compare peak.jpg with Peak.JPG. Use empty alt only for a purely decorative image that adds no information.",
    challenge:
      "Keep the supplied file name. Imagine the photograph as a view from the summit. Describe something a walker would need to know, then add a visible caption with a place or time.",
  },
  {
    concept:
      "A page is easier to navigate when its major regions have names. Semantic HTML gives those regions meaning through the tags you choose. Assistive tools can present a list of landmarks so someone can jump straight to navigation or the main content.",
    context:
      "Picture the club website on a phone. Every page begins with a club name and links, while the meeting information changes each week. Name the repeated areas clearly and give the unique content one main region. This structure also helps another developer find the information to update.",
    steps: [
      [
        "Introduce the site",
        "The page-level header holds the club’s h1. It sits inside the body of a complete document. A header can also include an introduction or a logo.",
      ],
      [
        "Connect navigation and content",
        "The nav groups a link pointing to #walk. The main element carries the matching id and contains the meeting time. A reader can now skip the introductory material and reach the most useful detail.",
      ],
      [
        "Finish with credits",
        "The footer follows main and credits Sam. All four outer elements are siblings. The browser may show them as a simple stack of text until you add styling. Their structure already communicates meaning.",
      ],
    ],
    tip: "Reserve nav for significant groups of navigation links. An individual reference link in a paragraph can stay there. Use one visible main region per page so a visitor knows which destination contains the primary material.",
    challenge:
      "Build a home page for a walking group. Introduce the club, link to its next walk, include a useful meeting detail in the destination and finish with the organizer’s name.",
  },
  {
    concept:
      "Some content is useful even when you remove it from the page around it. A complete trip report could appear in a newsletter or a feed. That is a good candidate for article. A smaller topic that depends on the report, such as conditions on the path, fits naturally into a section.",
    context:
      "Imagine sending your report to a friend. Would the title and paragraphs make sense on their own? If so, wrap them together as one article. Next, ask which parts a reader might want to jump to. Give those parts descriptive section headings.",
    steps: [
      [
        "Identify the story",
        "The article begins before Sunday hike and ends after the weather notes. Its h1 tells a reader what the entire report is about. This example treats the report as the page’s main story.",
      ],
      [
        "Find the smaller topic",
        "The section is a child of article. Weather uses h2 because it introduces one part of the larger story. Clear and cold is a paragraph that explains that part.",
      ],
      [
        "Extend the outline",
        "Try a second section called Terrain immediately after the first closing section tag. Both sections now belong to the same article. Use another h2 because the new topic has the same rank as Weather.",
      ],
    ],
    tip: "If you cannot give a group a meaningful heading, ask whether it needs a section. A div can group elements for layout without implying a new topic.",
    challenge:
      "Write a short field report with its own title. Include one named section and a paragraph describing what happened. For an extra challenge, add a second section at the same level.",
  },
  {
    concept:
      "Tables express relationships in two directions. Follow a row to learn about one trail. Follow a column to compare the same measurement across trails. A value like 4 is ambiguous until its row and column tell you what it measures.",
    context:
      "Imagine choosing a route before dark. You want to compare distances quickly. A table with a clear title and a unit in the heading lets you compare several walks without reading a paragraph for each one. Use tables for this type of data and keep page layout separate.",
    steps: [
      [
        "Describe the dataset",
        "The caption is the first item inside table. Trail lengths names the comparison. The thead groups the header row, and tr marks the start and end of that row.",
      ],
      [
        "Give each column meaning",
        'The first th names the trail column. The second says Km. Each scope="col" associates that heading with the cells below. Someone moving through the table with assistive technology can hear the relevant heading.',
      ],
      [
        "Read one record",
        "Inside tbody the row starts with Lake and ends with 4. Its cells line up with Trail and Km in that order. Add a second tr with another name and distance. Compare the numbers down the right column.",
      ],
    ],
    tip: "If a distance appears under the trail name, check the order and number of cells within each row. Start a new tr for a new trail. Adding more td elements to the same row creates more columns.",
    challenge:
      "Build a distance chart with a descriptive caption, two scoped column headings and at least one row of values. Put the distance unit in its column heading and try entering a second trail.",
  },
  {
    concept:
      "A form collects information through controls such as text fields and buttons. Visitors need a clear description of each field. A receiving service needs a predictable key for each value. HTML gives you separate tools for those two needs.",
    context:
      "Imagine signing up for a walk. You should be able to tell where to type your email even after you start typing. A permanent label keeps that instruction visible. When a form is submitted, the service might receive a pair such as email=alex@example.com.",
    steps: [
      [
        "Connect the label",
        'The label uses for="mail" and the input uses id="mail". In a local file, clicking Email moves focus to the input. The name attribute can be different because it serves the receiving service.',
      ],
      [
        "Choose the control",
        'type="email" asks the browser to check the shape of an address. required prevents an empty submission. Neither proves the mailbox exists. Your server still needs to check submitted values.',
      ],
      [
        "Test without sending data",
        "The submit button starts the browser’s validation process. In a local copy, try leaving the field empty, then enter the word hello. Observe the browser messages. The studio keeps its example fields disabled and sends no form data.",
      ],
    ],
    tip: "A placeholder disappears as the visitor types. Keep a visible label even when you use a hint. In this exercise the form has no signup service attached. Do not enter a real address.",
    challenge:
      "Create the signup controls for the club. Connect the label to mail, use email as the field name, require an email-shaped entry and give the button a clear action such as Join the walk.",
  },
  {
    concept:
      "A menu is useful when the visitor should choose one value from a short, known set. It prevents small spelling differences from creating separate categories. A select contains the available option elements. Unless you enable multiple selection, one option is selected at a time.",
    context:
      "A walking club offers two speeds. Visitors may prefer the friendly names Gentle and Brisk. The scheduling system can store short values such as slow and fast. Keeping those separate lets you improve the visible wording without changing the stored categories.",
    steps: [
      [
        "Introduce the group",
        "The fieldset wraps related controls. Its first child, legend, names the group Trip. Later you could add a departure time to the same group without repeating the trip context on every label.",
      ],
      [
        "Label the menu",
        "The label’s for value matches the select id. The name pace identifies the field when it is part of a submitted form. The label describes this particular choice, while the legend describes the whole group.",
      ],
      [
        "Trace a selection",
        'Choosing Brisk means the user sees Brisk while the receiving service gets pace=fast. Change the text to Quick and keep value="fast". The visible wording changes while the data stays consistent. The studio lists the options for inspection.',
      ],
    ],
    tip: "Give the two choices distinct values. If both use the same value, a receiving service cannot tell which option the visitor selected. Try a local copy to operate the dropdown with the keyboard.",
    challenge:
      "Build a walking-speed selector for a trip. Use a legend and a label, then provide two friendly choices with short, distinct values. Predict the name and value that each selection would submit.",
  },
  {
    concept:
      "A disclosure lets someone decide whether to read supporting information. It works well for an itinerary with optional answers to common questions. HTML provides the behavior directly, including a keyboard-operable toggle, so you can build a useful interaction before learning JavaScript.",
    context:
      "A trip page might have ten frequently asked questions. Showing every answer at once makes it harder to scan. A short question can stay visible while the answer folds away. Keep essential warnings visible elsewhere so visitors do not miss them.",
    steps: [
      [
        "Name the toggle",
        "The first child of details is summary. Its text asks When do we leave? That question remains visible whether the answer is expanded or collapsed.",
      ],
      [
        "Try the interaction",
        "Select the question in the example preview. The paragraph At sunrise disappears. Select it again to reveal the answer. On a keyboard, focus the summary with Tab and press Enter or Space.",
      ],
      [
        "Choose the starting state",
        "The open attribute makes the answer visible when the element is first displayed. This is a Boolean attribute. Its presence means true. To start closed, remove the attribute completely, including any assigned value.",
      ],
    ],
    tip: "Putting the answer inside summary leaves it visible when the panel closes. End summary immediately after the question and place the answer inside details as a separate paragraph.",
    challenge:
      "Write a question about the meeting place and a one-sentence answer. Make it expanded initially. Toggle it twice and check that the question stays readable when the answer is hidden.",
  },
  {
    concept:
      "Your final project combines structure, navigation, images and interaction on a single page. Begin with a visitor’s questions. Where am I going? What should I bring? What should I know before I leave? Each answer gives you a reason to choose a particular HTML element.",
    context:
      "Sketch three blocks on paper. Use the first to introduce a destination, the second to offer a shortcut and the third for useful information. Write one sentence per block before typing markup. This makes it easier to choose meaningful headings and link labels.",
    steps: [
      [
        "Build the outline",
        "The header announces Forest trail. The nav points to #kit. The main region contains the photo, packing section and disclosure. Start with the outer structure and verify each closing tag before adding more content.",
      ],
      [
        "Connect the details",
        "The figure provides a view of the route. Its alt text describes the image. The section id matches the shortcut and its h2 explains what to pack. A list is appropriate because the order of supplies makes no difference.",
      ],
      [
        "Review as a visitor",
        "Open the Safety disclosure. Read the tip and decide whether anything essential should also appear outside it. Copy the completed fragment into the body of your local document from lesson three. Check the title, follow the shortcut and open the disclosure with the keyboard.",
      ],
    ],
    tip: "The checklist verifies structure. Only you can decide whether a description is useful, the supplies suit the trip and the link makes sense on its own. Ask another person to find the packing list without explaining the page to them.",
    challenge:
      "Choose a destination different from the example. Write an original guide with a named trail, a working shortcut, an informative photo description, at least two packing items and an expandable safety tip. Review it at phone width before saving.",
  },
];
