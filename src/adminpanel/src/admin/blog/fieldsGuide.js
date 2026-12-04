// Blog Agent Fields Guide — condensed from docs/Blog_Agent_Fields_Guide.docx.
// Everything here is fed to the AI agent (system prompt) AND shown in the UI,
// so the agent follows every field, size, rule, image rule and checklist.
// Full original document: /docs/Blog_Agent_Fields_Guide.docx (+ .extracted.txt).

export const FIELDS = [
  // #, field, who fills, size
  { n: 1, field: "Focus Keyword", who: "You", size: "2–5 words", key: "focusKeyword" },
  { n: 2, field: "My Experience Notes", who: "You", size: "3–5 points", key: "experienceNotes" },
  { n: 3, field: "Target Reader", who: "You", size: "1 line", key: "targetReader" },
  { n: 4, field: "Language", who: "You", size: "Select one", key: "language" },
  { n: 5, field: "Title", who: "AI, you check", size: "40–65 characters", key: "title" },
  { n: 6, field: "Slug", who: "AI, you check", size: "3–6 words", key: "slug" },
  { n: 7, field: "Meta Title", who: "AI, you check", size: "Max 60 characters", key: "metaTitle" },
  { n: 8, field: "Meta Description", who: "AI, you check", size: "140–160 characters", key: "metaDescription" },
  { n: 9, field: "Excerpt (Short Summary)", who: "AI, you check", size: "Max 200 characters", key: "excerpt" },
  { n: 10, field: "Category", who: "You or AI", size: "Exactly 1", key: "category" },
  { n: 11, field: "Tags", who: "AI, you check", size: "3–6 tags", key: "tags" },
  { n: 12, field: "Cover Image", who: "You", size: "1 image", key: "cover" },
  { n: 13, field: "Image Alt Text", who: "AI, you check", size: "1 short sentence", key: "coverAlt" },
  { n: 14, field: "Blog Content", who: "AI, you check", size: "800–1500 words", key: "content" },
  { n: 15, field: "Headings (H2, H3)", who: "AI, you check", size: "5–8 main headings", key: "headings" },
  { n: 16, field: "FAQs", who: "AI, you check", size: "3–5 questions", key: "faqs" },
  { n: 17, field: "Internal Links", who: "AI suggests", size: "2–3 links", key: "internalLinks" },
  { n: 18, field: "Facts to Check list", who: "AI", size: "All numbers and facts", key: "factsToCheck" },
  { n: 19, field: "Status", who: "You", size: "Draft / Scheduled / Published", key: "status" },
  { n: 20, field: "Facts Checked (tick box)", who: "You", size: "Must tick before publish", key: "factsChecked" },
  { n: 21, field: "Hide from Google (on/off)", who: "You", size: "Off by default", key: "hideFromGoogle" },
  { n: 22, field: "Author Name", who: "Automatic", size: "—", key: "author" },
  { n: 23, field: "Publish Date & Updated Date", who: "Automatic", size: "—", key: "publishedAt" },
  { n: 24, field: "Reading Time", who: "Automatic", size: "e.g. 5 min read", key: "readingTime" },
  { n: 25, field: "Canonical URL", who: "Automatic", size: "Post's own link", key: "canonicalUrl" },
];

export const PART2_FIELDS_YOU_FILL = {
  focusKeyword: {
    title: "Focus Keyword",
    what: "Wo main line jo log Google pe search karte hain. Poora blog isi ke around likha jaata hai.",
    size: "2–5 words",
    rules: [
      "One focus keyword per blog.",
      "Never use the same keyword for two blogs.",
      "Think like the reader: 'what would I type in Google?'",
    ],
    good: "how to make portfolio website",
    bad: "website (too broad) / best amazing portfolio website tips tricks 2026 free (too long)",
  },
  experienceNotes: {
    title: "My Experience Notes",
    what: "Tumhara apna anubhav: tumne kya kiya, kya hua, kya seekha. AI ye points blog mein daalega. Isi se blog 'tumhara' lagta hai, copy-paste nahi.",
    size: "3–5 short points (required)",
    rules: [
      "Write only true things.",
      "AI must not make up experiences that you didn't write here.",
      "Google ranks blogs higher when the writer has real experience.",
    ],
    good: '"My first portfolio took 3 days on plain HTML." / "Adding a contact form got me my first freelance query."',
    bad: "Leaving this empty.",
  },
  targetReader: {
    title: "Target Reader",
    what: "Ye blog kiske liye hai. AI usi hisaab se bhasha aur level rakhega.",
    size: "1 line",
    good: "Beginners who know basic HTML and want their first portfolio",
    bad: "Everyone",
  },
  language: {
    title: "Language",
    what: "Blog kis bhasha mein likhna hai.",
    options: ["English", "Hindi", "Hinglish"],
    rules: ["One language per blog. Don't mix two languages in one post."],
  },
};

export const AI_FIELDS_DETAIL = {
  title: {
    what: "Blog ka main heading jo page pe sabse upar bade font mein dikhta hai. Isse H1 bhi kehte hain.",
    size: "40–65 characters",
    rules: ["Must include the focus keyword.", "Clear and honest, no clickbait.", "Only one title (H1) on the whole page.", "AI should give 3 title options, you pick one."],
    good: "How to Make a Portfolio Website That Gets You Noticed",
    bad: "You Won't BELIEVE These Website Secrets!!! (clickbait, no keyword)",
  },
  slug: {
    what: "Blog ke link (URL) ka last hissa. Jaise mysite.com/blog/make-portfolio-website mein 'make-portfolio-website' slug hai.",
    size: "3–6 words, short",
    rules: ["Only small letters (a–z), numbers and hyphens (-).", "No spaces, no capital letters, no special signs like ? ! & %.", "Include the focus keyword.", "Remove small words like a, the, of, to, in.", "Must be unique.", "Never change the slug after publishing, otherwise the old link breaks."],
    good: "make-portfolio-website",
    bad: "How-To-Make-A-Portfolio-Website-In-2026!!! / post-123 / blog1",
  },
  metaTitle: {
    what: "Wo title jo Google search result mein blue line mein dikhta hai, aur browser tab pe bhi.",
    size: "Max 60 characters (Google cuts the rest)",
    rules: ["Keyword near the start.", "Format: Blog Title | Your Name", "Show a live character counter in the form."],
    good: "How to Make a Portfolio Website | Rahul Sharma",
    bad: "Blog | Rahul Sharma (same for every post, no topic)",
  },
  metaDescription: {
    what: "Google result mein title ke neeche aane wali 1–2 line. Log isi ko padh ke decide karte hain ki click karna hai. WhatsApp/LinkedIn share preview mein bhi yahi dikhti hai.",
    size: "140–160 characters",
    rules: ["Use the focus keyword once.", "Tell the reader what they will get.", "Every blog must have its own description, never copied.", "Show a live character counter."],
    good: "Learn how to make a portfolio website step by step. Simple tips on design, projects, SEO and hosting that help you get noticed by recruiters.",
    bad: "Read this blog. (too short, says nothing)",
  },
  excerpt: {
    what: "Blog ka chhota summary jo Blog list page pe har blog ke card mein dikhta hai.",
    size: "Max 200 characters (1–2 lines)",
    good: "A simple step-by-step guide to building a portfolio website that shows your best work and helps recruiters find you.",
  },
  category: {
    what: "Blog ka main group, jaise folder. Ek blog = ek category.",
    size: "Exactly 1, chosen from a fixed dropdown list",
    good: "Web Development / AI / Video Editing / Digital Marketing",
    bad: "Making a new category for every blog",
  },
  tags: {
    what: "Chhote labels jo batate hain ki blog kin-kin cheezon ke baare mein hai.",
    size: "3–6 tags, each 1–3 words",
    rules: ["Small letters.", "Reuse old tags where possible (e.g. 'html' not 'HTML5 tips' every time)."],
    good: "portfolio, html, css, career, beginners",
    bad: "15 tags, or #bestblog #viral",
  },
  cover: { what: "Blog ki main photo, jo blog ke upar dikhti hai aur link share karne pe preview mein aati hai.", size: "Best size: 1200 × 630 pixels, under 300 KB", options: ["Upload from computer", "Paste image link (URL)"] },
  coverAlt: {
    what: "Image ka chhota text description. Jo log dekh nahi sakte, unka phone ye padh ke sunata hai. Google bhi isi se image samajhta hai.",
    size: "1 short sentence (5–15 words)",
    rules: ["Required for every image: cover image and images inside the blog.", "Describe what is in the image.", "Don't stuff keywords."],
    good: "Laptop screen showing a dark-theme portfolio homepage",
    bad: "image1 / portfolio portfolio website best portfolio",
  },
  content: {
    what: "Blog ka poora likha hua hissa.",
    size: "800–1500 words",
    rules: ["Start with a short intro (2–3 lines) with the focus keyword in it.", "Short paragraphs: 2–4 lines each.", "Use bullet points where helpful.", "Must include your Experience Notes in at least 2 places.", "End with a short conclusion.", "Simple language. Write for the reader."],
  },
  headings: {
    what: "Blog ke andar ke section titles. H2 = main section (jaise chapter). H3 = H2 ke andar chhota point.",
    size: "5–8 H2 headings. H3 only where needed.",
    rules: ["Don't use H1 inside the content (the Title is the only H1).", "Order: H2 → H3. Never jump from H2 to H4.", "Put the focus keyword in at least one H2.", "AI should show the heading plan (outline) first. You approve it, then AI writes the full blog."],
    good: "H2: What to Put on Your Portfolio\n  H3: Projects\n  H3: About Me\nH2: Choosing a Design",
  },
  faqs: {
    what: "Blog ke end mein chhote sawaal-jawaab, jo log Google pe poochte hain.",
    size: "3–5 questions. Each answer 2–4 lines.",
    rules: ["Real questions people ask.", "Answers must match what the blog says."],
    good: "Q: Do I need coding to make a portfolio website? A: Basic HTML and CSS are enough for a simple one...",
  },
  internalLinks: {
    what: "Tumhari hi website ke doosre blog ka link, blog ke andar.",
    size: "2–3 links per blog",
    rules: ["AI can only pick from your already published blogs.", "AI must never make up a link.", "Click every link once to check it opens."],
  },
  factsToCheck: {
    what: "AI jo bhi number, naam, date, measurement ya 'fact' likhta hai, uski alag list. Tum ek-ek check karte ho. Ye sabse zaroori field hai.",
    rules: ["Show this list next to the editor.", "Each item has a tick box.", "Wrong fact → fix it or delete it."],
    why: "AI kabhi-kabhi bahut confident hokar galat baatein likh deta hai.",
  },
};

export const STATUS_INFO = {
  Draft: "only you can see it (default)",
  Scheduled: "publishes by itself at a date and time you choose",
  Published: "live for everyone",
  rule: "Anything the AI writes is always saved as Draft. The AI never publishes on its own.",
};

export const HIDE_FROM_GOOGLE = {
  what: "On karoge toh blog site pe rahega, lekin Google search mein nahi aayega. Technical naam 'noindex' hai.",
  default: "Off. Turn it on only for test posts.",
};

export const AUTOMATIC_FIELDS = {
  authorName: { field: "Author Name", rule: "Likhne wale ka naam. Shown on every blog, with a short author box at the end." },
  dates: { field: "Publish Date & Updated Date", rule: "Kab publish hua, kab last update hua. Updated date changes every time you edit a published blog." },
  readingTime: { field: "Reading Time", rule: "Padhne mein kitna time lagega. Words ÷ 200, e.g. '5 min read'." },
  canonicalUrl: { field: "Canonical URL", rule: "Blog Google ko batata hai 'mera asli link ye hai'. Must always be the blog's own link. Never the Blog home page or Home page." },
};

export const IMAGE_RULES = {
  twoOptions: ["Upload from computer", "Paste image link"],
  golden: "Database mein kabhi image save nahi hogi. Sirf image ka link (URL) save hoga.",
  why: "Image database mein daaloge toh free database jaldi bhar jayega aur site slow ho jayegi.",
  upload: {
    types: "Only JPG, PNG or WEBP.",
    resize: "The image is made smaller automatically before uploading (under 300 KB).",
    storage: "It goes to an image storage service (like Cloudinary, Vercel Blob or Supabase Storage), not the database. Only the link is saved.",
  },
  paste: {
    https: "Paste a link that starts with https://",
    imageOnly: "The link must open only the image, not a full web page. (Right-click on image → 'Copy image address'.)",
    check: "The system checks it is really an image and shows a preview. The image is not downloaded or stored. Only the link is saved.",
    careful: "If the other website deletes the image, it will disappear from your blog too. Show a default placeholder image when that happens.",
    rights: "Use only your own photos or free sites like Unsplash, Pexels, Pixabay. Don't copy random images from Google.",
    coverTip: "For the cover image, uploading is better, because WhatsApp and LinkedIn previews often don't show linked images.",
  },
  altRequired: "Every image needs Alt Text (field 13).",
};

export const AI_RULES = [
  "Never make up facts: no fake numbers, studies, quotes, prices or dates.",
  "Put every number and fact in the 'Facts to Check' list.",
  "Stay on topic. Don't mix things from other subjects.",
  "Use Indian units: metres, kg, ₹.",
  "Use the writer's Experience Notes. Never invent experiences.",
  "Write for the reader. Never talk to the writer inside the blog.",
  "Follow every length rule.",
  "Put the focus keyword in: title, slug, first 2–3 lines, one H2 and meta description. Don't repeat it too much.",
  "Internal links only from real published blogs. Never invent links.",
  "No clickbait, no false promises.",
  "Show the outline first, then write the full blog after approval.",
  "Always save as Draft. Never publish.",
];

export const AGENT_BUTTONS = [
  { id: "generate-outline", label: "Generate Outline", what: "shows the heading plan first" },
  { id: "write-full-blog", label: "Write Full Blog", what: "after you approve the outline" },
  { id: "fill-seo-fields", label: "Fill SEO Fields", what: "title, slug, meta title, meta description, excerpt, tags, alt text, FAQs" },
  { id: "regenerate", label: "Regenerate", what: "next to every field" },
  { id: "check-my-blog", label: "Check My Blog", what: "checks a blog you wrote yourself against the checklist" },
];

export const CHECKLIST_BEFORE_PUBLISHING = [
  "Focus keyword is in the title, slug, first 2–3 lines, one H2 and meta description",
  "Meta title is 60 characters or less",
  "Meta description is 140–160 characters",
  "Slug is short, small letters, hyphens only, and unique",
  "Blog is at least 800 words",
  "Only one H1 (the title). Headings go H2 → H3.",
  "Cover image added, and every image has alt text",
  "2–3 internal links added, and all of them open",
  "3–5 FAQs added",
  "My experience is in the blog, and it is true",
  "Every item in 'Facts to Check' is checked",
  "I read the full blog once. No strange lines.",
  "Image is mine or from a free site",
  "'Facts Checked' box is ticked",
];

export const POST_PUBLISH_CHECKS = [
  ["Google can read the blog", "Open the blog → right-click → View Page Source", "You see the blog text, not just 'Loading...'"],
  ["Correct title in source", "In View Page Source, look at the title line", "Blog's own meta title, not 'Blog | Name'"],
  ["Canonical is correct", "In View Page Source, search 'canonical'", "The blog's own link"],
  ["Blog is in sitemap", "Open yoursite.com/sitemap.xml", "Your new blog link is listed"],
  ["Share preview works", "Send the blog link to yourself on WhatsApp", "Correct title, description and cover image appear"],
  ["Google knows about it", "Google Search Console → URL Inspection → Request Indexing", "Shows 'URL is on Google' after some days"],
];

export const FINAL_NOTES = [
  "Mahine mein 2–4 achhe blog kaafi hain. Ek din mein 10 AI blog daaloge toh Google poori site ko spam maan sakta hai.",
  "AI tumhara helper hai, writer tum ho. Blog pe naam tumhara jaata hai, isliye har line padho aur har fact check karo.",
];
