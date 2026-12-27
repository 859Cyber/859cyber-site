// The Field Guides page (/field-guides). Edit titles, blurbs and store links here.
//
// live: false  -> the page still builds (so you can preview it), but it's hidden:
//                 no nav link, left out of the sitemap, and search engines are told to skip it.
// live: true   -> nav link appears and search engines can find it.
//                 The build stops with an error if any guide is still missing its buyUrl,
//                 so a broken "Get the guide" button can't go live by accident.
//
// buyUrl: the store page for that guide (Gumroad, Amazon, etc.). null = not set yet.
// price:  optional, shown on the card, e.g. '$19'. null = hidden.

export const guidesPage = {
  live: false,
  title: 'The No-Sweat Cybersecurity Field Guide',
  lede: 'Practical, plain-English guides for small IT and security teams. Every procedure uses a fictional lab, so you can practice before it counts.',
};

export const sections = [
  {
    id: 'incident-response',
    label: 'Incident response',
    blurb: 'What to do when something goes wrong, and who does it.',
    guides: [
      {
        id: 'core', book: 'core',
        title: 'Core Edition',
        for: 'For small IT teams and security leads who work with an outside SOC. Roles, decision gates and runbooks for when something goes wrong.',
        buyUrl: null,
        price: null,
        modules: {
          intro: 'Incident modules, each one a short book of its own.',
          items: [
            { id: 'server-compromise', n: 1, title: 'Server Compromise', buyUrl: null, price: null },
            { id: 'bec', n: 2, title: 'BEC and Payment Fraud', buyUrl: null, price: null },
            { id: 'edge-device', n: 3, title: 'Exploited Edge Device', buyUrl: null, price: null },
            { id: 'ransomware', n: 4, title: 'Ransomware', buyUrl: null, price: null },
            { id: 'identity-cloud', n: 5, title: 'Identity and Cloud Tenant Takeover', buyUrl: null, price: null },
          ],
        },
      },
      {
        id: 'ai', book: 'ai',
        title: 'AI Edition',
        for: 'For teams using AI tools. How to respond when one leaks data, gets prompt-injected or is misused, and how to prevent it.',
        buyUrl: null,
        price: null,
      },
    ],
  },
  {
    id: 'defend-and-improve',
    label: 'Defend and improve',
    blurb: 'Build the defenses, then prove they work.',
    guides: [
      { id: 'blue-team', book: 'blue', title: 'Blue Team', for: 'For defenders building logging, detections and a weekly routine from scratch.', buyUrl: null, price: null },
      { id: 'purple-team', book: 'purple', title: 'Purple Team', for: 'For teams who want proof their detections actually fire, using safe attack emulation.', buyUrl: null, price: null },
      { id: 'vuln-mgmt', book: 'vuln', title: 'Vulnerability Management', for: "For IT and security staff who scan and patch. Prioritize, fix and prove it's closed.", buyUrl: null, price: null },
      { id: 'forensics', book: 'df', title: 'Digital Forensics', for: 'For responders who need to collect, preserve and read evidence without spoiling it.', buyUrl: null, price: null },
    ],
  },
  {
    id: 'plan-and-grow',
    label: 'Plan and grow',
    blurb: 'For where your program, or your career, goes next.',
    guides: [
      { id: 'roadmapping', book: 'sr', title: 'Security Roadmapping', for: 'For security leads turning a NIST CSF assessment into a 12–18 month plan leadership will fund.', buyUrl: null, price: null },
      { id: 'already-decided', book: 'career', title: 'Already Decided', for: 'For people breaking into cybersecurity or planning their next move, with role-by-role roadmaps.', buyUrl: null, price: null },
    ],
  },
];

export const fundamentals = {
  id: 'fundamentals',
  label: '859Cyber Fundamentals',
  blurb: 'Short primers for beginners.',
  guides: [
    { id: 'lingo', book: 'lingo', title: 'Cybersecurity Lingo', for: 'Everyday terms in plain English.', buyUrl: null, price: null },
    { id: 'advanced-lingo', book: 'advlingo', title: 'Advanced Lingo', for: "The deeper terms you'll hear in SOC and incident response work.", buyUrl: null, price: null },
    { id: 'cvss', book: 'cvss', title: 'CVSS', for: 'What a vulnerability score really means.', buyUrl: null, price: null },
    { id: 'nist', book: 'nist', title: 'NIST', for: 'Which NIST frameworks matter and why.', buyUrl: null, price: null },
  ],
};

// "Where to start" pointers. Each `to` is the id of a section or guide on the page.
export const startHere = [
  { who: 'New to cybersecurity', pick: 'Fundamentals primers, then Already Decided', to: 'fundamentals' },
  { who: 'On a small IT team that works with a SOC', pick: 'Core Edition, plus the modules that match your risks', to: 'core' },
  { who: 'Building or testing your defenses', pick: 'Blue Team, then Purple Team', to: 'defend-and-improve' },
  { who: 'Leading a security program', pick: 'Security Roadmapping', to: 'roadmapping' },
];

// Every buy link on the page, for the launch check.
export function missingBuyLinks() {
  const all = [...sections.flatMap((s) => s.guides), ...fundamentals.guides];
  const missing = [];
  for (const g of all) {
    if (!g.buyUrl) missing.push(g.title);
    for (const m of g.modules?.items ?? []) if (!m.buyUrl) missing.push(`Module ${m.n}: ${m.title}`);
  }
  return missing;
}
