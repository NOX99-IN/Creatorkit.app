import { db } from "@/db";
import * as s from "@/db/schema";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { dayKey, shiftDay, type Status } from "./types";

// Each visitor receives their own editable set of example documents, never shared metrics.
export async function createDemo() {
  const userId = randomUUID();
  const now = new Date();
  const titles: [string, Status, string, string, number | null, string][] = [
    [
      "My ultimate desk setup tour",
      "Scheduled",
      "YouTube",
      "desk",
      0,
      "Studio",
    ],
    [
      "5 AI tools for a faster workflow",
      "Draft",
      "Instagram",
      "ai",
      2,
      "Creator tools",
    ],
    [
      "What’s in my everyday camera bag?",
      "Idea",
      "YouTube",
      "camera",
      null,
      "Gear",
    ],
    [
      "A week in the life of a creator",
      "Scheduled",
      "YouTube",
      "desk",
      2,
      "Lifestyle",
    ],
    [
      "Three lighting tricks for better reels",
      "Scheduled",
      "Instagram",
      "camera",
      1,
      "Tutorial",
    ],
    ["My creative planning ritual", "Scheduled", "TikTok", "ai", 4, "Workflow"],
    [
      "A tiny studio with a big personality",
      "Scheduled",
      "Instagram",
      "desk",
      6,
      "Studio",
    ],
    [
      "Testing my favorite travel lens",
      "Draft",
      "YouTube",
      "camera",
      3,
      "Gear",
    ],
    [
      "Building a better morning routine",
      "Draft",
      "TikTok",
      "",
      null,
      "Lifestyle",
    ],
    ["How I color grade my videos", "Draft", "YouTube", "ai", null, "Tutorial"],
    ...[
      "An analog weekend",
      "The perfect overhead shot",
      "A beginner’s guide to sound design",
      "Making the most of window light",
      "My favorite creative notebooks",
      "Editing a reel in 10 minutes",
      "What I learned from daily vlogging",
      "Low-light photography essentials",
      "My minimalist travel setup",
      "The creative reset checklist",
      "Designing a home studio",
    ].map(
      (t, i) =>
        [
          t,
          "Idea",
          ["YouTube", "Instagram", "TikTok"][i % 3],
          ["", "camera", "desk", "ai"][i % 4],
          null,
          ["Lifestyle", "Tutorial", "Workflow"][i % 3],
        ] as [string, Status, string, string, null, string],
    ),
    ...[
      "My first compact camera review",
      "How to plan a month of content",
      "Behind the scenes of a studio shoot",
      "A guide to cinematic B-roll",
      "My favorite desk accessories",
      "Editing shortcuts worth learning",
      "Finding your creative voice",
      "The Sunday studio reset",
    ].map(
      (t, i) =>
        [
          t,
          "Published",
          ["YouTube", "Instagram", "TikTok"][i % 3],
          ["camera", "ai", "desk"][i % 3],
          -(i + 1),
          "Studio notes",
        ] as [string, Status, string, string, number, string],
    ),
  ];
  await db.transaction(async (tx) => {
    await tx
      .insert(s.profiles)
      .values({
        id: userId,
        name: "Alex Morgan",
        bio: "Independent creator. Exploring gear, design, and a more creative everyday.",
        avatar: "/images/creator-avatar.jpg",
        isDemo: true,
        provider: "demo",
      });
    await tx
      .insert(s.settings)
      .values({
        userId,
        workspaceName: "Alex’s studio",
        platforms: ["YouTube", "Instagram", "TikTok"],
      });
    const assetFiles = ["desk-studio", "ai-toolkit", "everyday-carry"] as const;
    const demoAssets = (
      await Promise.all(
        assetFiles.map(async (name, i) => {
          try {
            const bytes = await readFile(
              join(process.cwd(), "public", "images", `${name}.jpg`),
            );
            return {
              userId,
              name: [
                "Studio tour cover.jpg",
                "AI toolkit cover.jpg",
                "Everyday carry cover.jpg",
              ][i],
              folder: "Thumbnails",
              mime: "image/jpeg",
              size: bytes.length,
              data: bytes.toString("base64"),
            };
          } catch {
            return null;
          }
        }),
      )
    ).filter((a): a is NonNullable<typeof a> => a !== null);
    if (demoAssets.length) await tx.insert(s.assets).values(demoAssets);
    const docs = titles.map(
      ([title, status, platform, cover, date, category], i) => {
        const createdAt = new Date(
          now.getTime() - (i * 13 + (i % 4) * 19 + 3) * 3600000,
        ).toISOString();
        const updatedAt = new Date(
          now.getTime() -
            (i === 0 ? 24 : i === 1 ? 85 : i === 2 ? 160 : 240 + i * 59) *
              60000,
        ).toISOString();
        return {
          id: randomUUID(),
          userId,
          title,
          description:
            i === 0
              ? "A personal tour of the desk, tools, and small details that make this studio feel like home. Film the morning light, the monitor setup, and a few close-ups of the everyday essentials."
              : i === 1
                ? "A hands-on walkthrough of the five AI tools I use for research, planning, editing, and keeping my creative work organized."
                : i === 2
                  ? "A flat lay and field test of my everyday camera, favorite lens, and the accessories that always come along."
                  : `Explore ${title.toLowerCase()} through a personal introduction, practical examples, and a clear takeaway.`,
          platform,
          cover,
          category,
          tags: [category.toLowerCase().replace(/ /g, ""), "creator"],
          createdAt,
          updatedAt,
          status,
          publishDate: date === null ? null : dayKey(shiftDay(now, date)),
          publishTime: ["16:00", "12:00", "10:00"][i % 3],
        };
      },
    );
    await tx
      .insert(s.ideas)
      .values(
        docs.map(({ status, publishDate, publishTime, ...idea }) => idea),
      );
    await tx
      .insert(s.posts)
      .values(
        docs.map((d) => ({
          contentId: d.id,
          userId,
          status: d.status,
          publishDate: d.publishDate,
          publishTime: d.publishTime,
        })),
      );
    await tx
      .insert(s.activities)
      .values(
        docs
          .slice(0, 7)
          .map((d, i) => ({
            userId,
            entity: "content",
            title:
              [
                "Content scheduled",
                "Draft updated",
                "New idea added",
                "Content scheduled",
              ][i] || "Content added",
            detail: d.title,
            entityId: d.id,
            createdAt: d.updatedAt,
          })),
      );
    await tx.insert(s.scripts).values([
      {
        userId,
        title: "The desk setup tour",
        folder: "Studio sessions",
        hook: "This desk is where every video begins.",
        intro:
          "Welcome back to the studio. Today I’m walking through the setup that helps me stay focused and creative.",
        body: "Start with a wide shot of the desk. Walk through the monitor, keyboard, camera, and lighting. Cut to close-ups while explaining why each tool earned its place.",
        conclusion:
          "Which part of your setup makes the biggest difference? Let me know in the comments.",
      },
      {
        userId,
        title: "The practical gear review",
        folder: "Templates",
        hook: "What happens when you use [product] every day for a month?",
        intro: "Introduce the product and the problem it solves.",
        body: "1. First impressions\n2. A real-world test\n3. What worked and what didn’t\n4. Who it is for",
        conclusion: "Share your honest recommendation and invite questions.",
        isTemplate: true,
      },
    ]);
    await tx.insert(s.collections).values([
      {
        userId,
        title: "Studio & desk setups",
        category: "Studio",
        tags: [
          "desksetup",
          "workspacedesign",
          "creatordesk",
          "studiotour",
          "deskgoals",
        ],
      },
      {
        userId,
        title: "Behind the lens",
        category: "Photography",
        tags: [
          "photography",
          "cameragear",
          "visualstorytelling",
          "behindthescenes",
        ],
      },
      {
        userId,
        title: "Creative workflow",
        category: "Productivity",
        tags: ["creatorlife", "creativeprocess", "workflow", "contentcreator"],
      },
    ]);
  });
  return userId;
}
