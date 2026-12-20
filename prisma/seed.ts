import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { htmlToContent } from "../lib/import";

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) });

const users = [
  { email: "alice@example.com", name: "Alice Chen" },
  { email: "bob@example.com", name: "Bob Martin" },
  { email: "carol@example.com", name: "Carol Okafor" },
];

const meetingNotes = `
<h1>Weekly product sync, 16 Dec</h1>
<p><strong>Attendees:</strong> Alice, Bob, Carol</p>
<h2>Decisions</h2>
<ul>
<li>Ship the onboarding checklist to 20% of new accounts on Monday.</li>
<li>Hold the pricing page rewrite until the support backlog is under 40 tickets.</li>
<li>Carol takes over the customer interview schedule from Bob.</li>
</ul>
<h2>Open questions</h2>
<ol>
<li>Do we need a separate empty state for accounts imported from CSV?</li>
<li>Who signs off on the new email copy? <em>Waiting on legal.</em></li>
</ol>
<h2>Next week</h2>
<p>Bob to share the interview notes by Wednesday. Alice to write up the rollout plan and circulate it for comments before the next sync.</p>
`;

const projectBrief = `
<h1>Project brief: customer import tool</h1>
<h2>Problem</h2>
<p>New customers arrive with years of data in spreadsheets. Today our support team loads it by hand, which takes about two days per account and delays their first real use of the product.</p>
<h2>Goal</h2>
<p>A self-serve CSV import that gets a typical account (under 10,000 rows) fully loaded in one sitting, with clear errors for rows that fail.</p>
<h2>Scope</h2>
<ul>
<li>CSV upload with column mapping</li>
<li>Row-level validation and a downloadable error report</li>
<li>Re-running an import without creating duplicates</li>
</ul>
<h2>Out of scope</h2>
<ul>
<li>Excel files and Google Sheets links</li>
<li>Scheduled or recurring imports</li>
</ul>
<h2>Risks</h2>
<p>Large files may time out on the current hosting plan. We will <u>test with a 50,000 row file</u> before committing to the launch date.</p>
`;

const readingList = `
<h1>Reading list</h1>
<p>Things I want to get through before the planning offsite.</p>
<ol>
<li>The retention analysis Carol posted last month</li>
<li>Support team's top 10 complaints from Q4</li>
<li>Competitor changelogs since October</li>
</ol>
<p>Rough plan: one item a day, notes go into the product sync doc.</p>
`;

async function main() {
  const created: Record<string, string> = {};
  for (const u of users) {
    const row = await db.user.upsert({ where: { email: u.email }, update: { name: u.name }, create: u });
    created[u.email] = row.id;
  }

  // wipe the demo owners' docs so running the seed twice gives the same result
  await db.document.deleteMany({ where: { ownerId: { in: Object.values(created) } } });

  const alice = created["alice@example.com"];
  const bob = created["bob@example.com"];
  const carol = created["carol@example.com"];

  await db.document.create({
    data: {
      title: "Weekly product sync, 16 Dec",
      content: htmlToContent(meetingNotes),
      ownerId: alice,
      lastEditorId: alice,
      // alice shared this one: bob can edit, carol can only read
      shares: { create: [{ userId: bob, role: "EDITOR" }, { userId: carol, role: "VIEWER" }] },
    },
  });
  await db.document.create({
    data: { title: "Project brief: customer import tool", content: htmlToContent(projectBrief), ownerId: alice, lastEditorId: alice },
  });
  await db.document.create({
    data: { title: "Reading list", content: htmlToContent(readingList), ownerId: bob, lastEditorId: bob },
  });

  console.log("Seeded 3 users and 3 documents");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
