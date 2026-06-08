const express = require("express");
const OpenAI = require("openai");

const app = express();
const port = process.env.PORT || 4173;
const client = process.env.OPENAI_API_KEY ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;

app.use(express.json({ limit: "8mb" }));
app.use(express.static("public"));

function cleanHtml(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 12000);
}

function isLinkedInUrl(value) {
  try {
    const url = new URL(value);
    return /(^|\.)linkedin\.com$/i.test(url.hostname);
  } catch {
    return false;
  }
}

function extractSignals(profileText) {
  const text = profileText.toLowerCase();
  const signals = [];
  const checks = [
    ["visionary", "visionary"],
    ["thought leader", "thought leadership"],
    ["ai", "AI"],
    ["growth", "growth"],
    ["synergy", "synergy"],
    ["founder", "founder"],
    ["disrupt", "disruption"],
    ["passionate", "passionate"],
    ["results-driven", "results-driven"],
    ["strategic", "strategic"],
    ["storytelling", "storytelling"],
    ["personal brand", "personal brand"],
    ["humble", "humble-brag energy"],
    ["excited to announce", "excited-to-announce energy"],
    ["thrilled to share", "thrilled-to-share energy"],
    ["10x", "10x language"],
    ["community", "community"],
    ["builder", "builder"]
  ];

  checks.forEach(([needle, label]) => {
    if (text.includes(needle)) signals.push(label);
  });

  return signals.slice(0, 8);
}

function pickOne(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function limitWords(value, maxWords = 100) {
  const words = String(value || "").replace(/\s+/g, " ").trim().split(" ").filter(Boolean);
  if (words.length <= maxWords) return words.join(" ");

  const clipped = words.slice(0, maxWords).join(" ");
  return /[.!?]$/.test(clipped) ? clipped : `${clipped}.`;
}

function normalizeRoast(roast) {
  return {
    ...roast,
    title: limitWords(roast.title, 8),
    oneLiner: limitWords(roast.oneLiner, 24),
    essay: limitWords(roast.essay || (roast.paragraphs || []).join(" "), 100),
    personalThought: limitWords(roast.personalThought || roast.hrTake || roast.pgTake, 34),
    verdict: limitWords(roast.verdict, 24),
    shareText: limitWords(roast.shareText, 20)
  };
}

function fallbackRoast({ profileText, tone, hasScreenshot }) {
  const text = profileText.toLowerCase();
  const signals = extractSignals(profileText);
  const badges = [
    text.includes("yc") && "YC Startup School",
    text.includes("techcrunch") && "TechCrunch",
    text.includes("global ai") && "Global AI Show",
    text.includes("un public") && "UN Public Service Forum",
    text.includes("500+") && "500+ connections",
    text.includes("2,992") && "2,992 profile views",
    text.includes("1,847") && "1,847 post impressions",
    text.includes("300,000") && "$300k funding",
    text.includes("200 founders") && "200 founders"
  ].filter(Boolean);
  const roleStack = [
    text.includes("co-founder") && "co-founder",
    text.includes("founder") && "founder",
    text.includes("pm") && "PM",
    text.includes("assistant") && "assistant",
    text.includes("prompt engineer") && "prompt engineer"
  ].filter(Boolean);
  const badgeLine = badges.length ? badges.slice(0, 4).join(", ") : "the entire achievement shelf";
  const roleLine = roleStack.length ? roleStack.slice(0, 4).join(", ") : "five job titles in a trench coat";
  const lens = pickOne([
    `I opened this and felt like LinkedIn airport security pulled ${badgeLine} out of one carry-on bag. The headline is not a headline. It is a conference lanyard having a panic attack. ${roleLine} are all fighting for the same chair. The posts are sweet, but every thank-you note arrives wearing a press badge. Impressive person. Chaotic packaging. Somebody please give the title section a nap.`,
    `This profile reads like a museum audio guide for ambition. On the left: ${badgeLine}. On the right: ${roleLine}. Please do not touch the glass; the personal brand is still drying. The stats are strong, then suddenly they start flexing like gym mirrors. I believe the work. I just think the headline needs crowd control and maybe a small evacuation plan.`,
    `My first thought: this is not a profile, it is a startup demo day compressed into a human nameplate. ${badgeLine} are stacked so high the page needs earthquake insurance. ${roleLine} make it sound like one person founded a company, ran product, booked the venue, and thanked the sponsor before breakfast. Respect. But the LinkedIn energy is doing cartwheels in formal shoes.`,
    `This profile has real momentum, which makes the overbranding funnier. ${badgeLine} should be strong signals, but the headline serves them like a buffet plate at a networking wedding. ${roleLine} create the feeling of a resume trying to speedrun adulthood. The posts are earnest. The analytics flex is loud. The whole thing says: talented, hungry, and one badge away from becoming a brochure.`
  ]);
  const essay = hasScreenshot && !text.trim()
    ? "The screenshot is uploaded, but demo mode cannot read the pixels. Still, the page is already giving career museum energy. The layout is probably standing too straight. Add an API key and I will interrogate the actual screenshot like it owes LinkedIn rent."
    : lens;
  const oneLiners = [
    "This profile is a startup conference wearing one person's face.",
    "The headline has enough roles to form a committee and still miss quorum.",
    "This page does not network; it enters rooms with a sponsor banner.",
    "Very impressive, but the title section needs traffic police.",
    "The achievements hit. The packaging arrives with a fog machine.",
    "This is ambition after drinking three pitch decks."
  ];
  const verdicts = [
    "Still impressive. Please remove three badges before the headline files for workers comp.",
    "I respect it. I also need the profile to stop arriving by parade float.",
    "Strong signal. Heavy badge traffic.",
    "Good profile. Needs fewer fireworks and one sentence in indoor voice.",
    "Ambitious and credible. Also laminated at dangerous speed."
  ];
  const personalThoughts = [
    "My honest thought: real talent, but the headline is trying to board with oversized luggage.",
    "My honest thought: this could win awards and still get stopped for title smuggling.",
    "My honest thought: the achievements are strong, but the branding brought its own fog machine.",
    "My honest thought: this has momentum, caffeine, and a suspiciously organized badge drawer.",
    "My honest thought: I need a seating chart for every role in that headline."
  ];

  return normalizeRoast({
    title: tone === "brutal" ? "A Professional Crime Scene" : "LinkedIn Main Character Audit",
    oneLiner: pickOne(oneLiners),
    personalThought: pickOne(personalThoughts),
    verdict: pickOne(verdicts),
    essay,
    score: Math.floor(68 + Math.random() * 24),
    shareText: "I got my LinkedIn roasted and it is violently accurate."
  });
}

app.post("/api/profile", async (req, res) => {
  const { url } = req.body || {};

  if (!url || !isLinkedInUrl(url)) {
    return res.status(400).json({ error: "Paste a valid linkedin.com URL." });
  }

  try {
    const response = await fetch(url, {
      redirect: "follow",
      headers: {
        "accept": "text/html,application/xhtml+xml",
        "user-agent": "Mozilla/5.0 LinkedInRoaster/0.1"
      }
    });

    if (!response.ok) {
      return res.status(422).json({
        error: "LinkedIn did not expose that profile publicly. Paste the visible profile text below."
      });
    }

    const html = await response.text();
    const text = cleanHtml(html);

    if (!text || text.length < 300 || /authwall|sign in|join linkedin/i.test(text)) {
      return res.status(422).json({
        error: "LinkedIn showed a login wall. Paste the profile text below for a better roast."
      });
    }

    res.json({ text });
  } catch {
    res.status(422).json({
      error: "Could not read that URL from here. Paste the profile text below for a better roast."
    });
  }
});

app.post("/api/roast", async (req, res) => {
  const { linkedinUrl = "", profileText = "", screenshotDataUrl = "", tone = "savage" } = req.body || {};
  const trimmedText = String(profileText).trim().slice(0, 12000);
  const image = String(screenshotDataUrl || "");
  const hasScreenshot = /^data:image\/(png|jpe?g|webp);base64,/i.test(image) && image.length < 7_000_000;

  if (!trimmedText && !linkedinUrl && !hasScreenshot) {
    return res.status(400).json({ error: "Paste a LinkedIn URL, profile text, or upload a screenshot first." });
  }

  if (!client) {
    return res.json({
      roast: fallbackRoast({ profileText: trimmedText || linkedinUrl, tone, hasScreenshot }),
      source: "demo"
    });
  }

  try {
    const completion = await client.chat.completions.create({
      model: process.env.OPENAI_MODEL || "gpt-4o-mini",
      temperature: 0.92,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "You write viral, brutal-but-funny LinkedIn profile roasts. The output must feel NEW each time. Pick one unusual lens and commit to it: airport security, museum audio guide, crime scene board, overexcited aunt, startup demo day, immigration interview, backstage pageant, or LinkedIn exorcism. Do not say which lens you picked. No casual filler. No memo labels. No HR screen. No findings. No recommendation. No concern/risk labels. No bullets. No markdown. One continuous paragraph only. Voice: precise, vivid, dry, strange, and shareable. Maximum 100 words for the essay. Every joke must mention a concrete profile detail or concrete LinkedIn behavior. Use surprising analogies, not obvious ones. Never reuse this line: 'This profile has the confidence of a Series A deck and the emotional range of a calendar invite.' Roast title overload, event-name stacking, founder cosplay, accelerator name-dropping, post humblebrags, vague impact, analytics flexing, open-to-work theater, headline inflation, skills-section padding. Include personalThought as one extra sentence starting with 'My honest thought:'. No slurs, protected-class attacks, sexual content, threats, doxxing, or claims of real misconduct. Roast public professional presentation only. Output valid JSON only."
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: JSON.stringify({
                linkedinUrl,
                profileText: trimmedText,
                screenshotProvided: hasScreenshot,
                detectedSignals: extractSignals(trimmedText || linkedinUrl),
                tone,
                writingRules: [
                  "one continuous essay string",
                  "personal thought style",
                  "no bullets",
                  "no markdown",
                  "no line breaks",
                  "no labels like findings, memo, problem, concern, risk, recommendation, or HR screen",
                  "sentence fragments allowed",
                  "no casual filler",
                  "no generic insults",
                  "short vivid sentences",
                  "use strange concrete analogies",
                  "maximum 100 words for the essay",
                  "use 4 or more details from the profile or screenshot",
                  "make every joke about professional presentation",
                  "personalThought must start with: My honest thought:"
                ],
                schema: {
                  title: "short roast title",
                  oneLiner: "one fresh devastating funny sentence. Do not reuse previous generations.",
                  essay: "one continuous casual roast paragraph. No bullets. No line breaks. No memo/HR labels. Maximum 100 words.",
                  personalThought: "one extra casual sentence. Start with 'My honest thought:'. Max 34 words.",
                  verdict: "funny final verdict",
                  score: "integer from 1 to 100, higher means more LinkedIn-brained",
                  shareText: "short social caption"
                }
              })
            },
            ...(hasScreenshot
              ? [
                  {
                    type: "image_url",
                    image_url: { url: image }
                  }
                ]
              : [])
          ]
        }
      ]
    });

    const roast = normalizeRoast(JSON.parse(completion.choices[0].message.content));
    res.json({ roast, source: "ai" });
  } catch (error) {
    res.status(500).json({ error: "The roast generator choked on corporate synergy. Try again." });
  }
});

app.listen(port, () => {
  console.log(`LinkedIn Roaster running at http://localhost:${port}`);
});
