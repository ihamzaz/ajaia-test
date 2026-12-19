import { hashPassword } from "@/lib/auth";
import { connectToDatabase } from "@/lib/db";
import { extractPlainText, sanitizeDocumentHtml } from "@/lib/sanitize";
import { DocumentModel } from "@/models/Document";
import { UserModel } from "@/models/User";

export const DEMO_PASSWORD = "demo-password-123";

export const DEMO_USERS = [
  {
    name: "Maya Lin",
    email: "maya@ajaia.demo",
    roleTitle: "Product Lead",
    avatarColor: "#4F46E5",
  },
  {
    name: "Alex Rivera",
    email: "alex@ajaia.demo",
    roleTitle: "Staff Engineer",
    avatarColor: "#0D9488",
  },
  {
    name: "Samira Patel",
    email: "sam@ajaia.demo",
    roleTitle: "Design Systems",
    avatarColor: "#D97706",
  },
] as const;

let seedPromise: Promise<void> | null = null;

async function runSeed(): Promise<void> {
  await connectToDatabase();

  const existingUsersCount = await UserModel.countDocuments({
    email: { $in: DEMO_USERS.map((u) => u.email) },
  });

  if (existingUsersCount === DEMO_USERS.length) {
    return;
  }

  const passwordHash = hashPassword(DEMO_PASSWORD);
  const createdUsers: Record<string, { _id: unknown; name: string }> = {};

  for (const demo of DEMO_USERS) {
    let user = await UserModel.findOne({ email: demo.email });
    if (!user) {
      user = await UserModel.create({
        name: demo.name,
        email: demo.email,
        passwordHash,
        roleTitle: demo.roleTitle,
        avatarColor: demo.avatarColor,
      });
    }
    createdUsers[demo.email] = { _id: user._id, name: user.name };
  }

  const docCount = await DocumentModel.countDocuments();
  if (docCount > 0) {
    return;
  }

  const maya = createdUsers["maya@ajaia.demo"];
  const alex = createdUsers["alex@ajaia.demo"];
  const sam = createdUsers["sam@ajaia.demo"];

  const starterDocs = [
    {
      title: "Q3 Internal Productivity Tools Brief",
      contentHtml: sanitizeDocumentHtml(`
        <h1>Q3 Internal Productivity Tools Brief</h1>
        <p>Welcome to <strong>Ajaia Docs</strong> — our lightweight collaborative workspace for shared product specs, engineering RFCs, and team notes.</p>
        <h2>Core Goals for This Sprint</h2>
        <ul>
          <li>Ship a fast, focused rich-text editor with reliable persistence.</li>
          <li>Support <strong>.txt</strong>, <strong>.md</strong>, and <strong>.docx</strong> file imports into editable documents.</li>
          <li>Enable clear document ownership with <em>Editor</em> and <em>Viewer</em> sharing controls.</li>
        </ul>
        <h2>Open Questions</h2>
        <ol>
          <li>Which workflow bottlenecks slow down cross-functional reviews most today?</li>
          <li>Should exported notes default to Markdown or PDF?</li>
        </ol>
        <blockquote>Tip: Try sharing this doc with another teammate, or click Switch Account in the top right to test Viewer vs. Editor access.</blockquote>
      `),
      ownerId: maya._id,
      sharedWith: [
        { userId: alex._id, role: "editor" as const },
        { userId: sam._id, role: "viewer" as const },
      ],
      lastEditedBy: maya._id,
      lastEditedByName: maya.name,
    },
    {
      title: "API & Persistence Architecture RFC",
      contentHtml: sanitizeDocumentHtml(`
        <h1>API &amp; Persistence Architecture RFC</h1>
        <p>This RFC outlines how we keep document persistence simple, verifiable, and serverless-ready.</p>
        <h2>Storage Decisions</h2>
        <ul>
          <li><strong>MongoDB</strong> stores users, documents, sanitized rich-text HTML, and sharing ACLs.</li>
          <li><strong>Server-Side Import</strong> converts <code>.txt</code>, <code>.md</code>, and <code>.docx</code> files directly into editable rich text.</li>
        </ul>
        <h2>Access Control Rules</h2>
        <p>Only the <u>document owner</u> can delete a document or modify sharing permissions. Collaborators with <strong>Editor</strong> access can update content, rename the title, and upload attachments.</p>
      `),
      ownerId: alex._id,
      sharedWith: [{ userId: maya._id, role: "editor" as const }],
      lastEditedBy: alex._id,
      lastEditedByName: alex.name,
    },
    {
      title: "Design Tokens & Typography Checklist",
      contentHtml: sanitizeDocumentHtml(`
        <h1>Design Tokens &amp; Typography Checklist</h1>
        <p>Private working draft for cleaning up spacing, contrast, and toolbar affordances across Ajaia workspace apps.</p>
        <ul>
          <li>Maintain 4.5:1 text contrast on muted slate surfaces.</li>
          <li>Keep editor line length comfortable around 720px–780px.</li>
          <li>Ensure read-only documents clearly signal <em>View Only</em> status.</li>
        </ul>
      `),
      ownerId: maya._id,
      sharedWith: [],
      lastEditedBy: maya._id,
      lastEditedByName: maya.name,
    },
  ];

  await DocumentModel.insertMany(
    starterDocs.map((d) => ({
      ...d,
      contentText: extractPlainText(d.contentHtml),
      revision: 1,
    }))
  );
}

export async function ensureSeedData(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().finally(() => {
      seedPromise = null;
    });
  }
  await seedPromise;
}
