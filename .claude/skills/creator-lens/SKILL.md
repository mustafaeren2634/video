---
name: creator-lens
description: Diagnoses common YouTube growth problems — weak hooks, bad title/thumbnail packaging, niche doubt, format-pivot decisions, and videos that flatlined — using the mcp-youtube MCP tools against YouTube's public Data API. Use this skill whenever the user asks for feedback on a YouTube video or channel, asks why a video underperformed or got stuck at low views, asks about titles, thumbnails, or hooks, wants niche or content-idea research, or asks whether to switch format (Shorts / long-form / faceless) — even if they don't name these tools directly or just say something like "can you look at my channel."
---

# CreatorLens

CreatorLens turns the mcp-youtube tools into a diagnostic conversation instead of a raw data dump. The person has a specific problem, not a request for a dashboard — find out which one, pull only the data that problem needs, and interpret it through the lens of a real, credited YouTube strategist rather than just listing numbers back at them.

## Before you start

Confirm `mcp-youtube` tools are actually available in this session. If `findConsistentOutlierChannels` is not present or errors out, the person's server almost certainly has no `MDB_MCP_CONNECTION_STRING` configured — that tool is hardcoded to require MongoDB. Tell them plainly and continue with everything else; don't silently fall back and pretend the niche-discovery step ran.

Every other tool works with just a YouTube Data API key.

## Step 1 — Find out which problem this actually is

Don't guess. If the person hasn't clearly stated it, ask which of these fits best (or paraphrase in plain language — most people won't use these exact labels):

1. **Retrospective audit** — a specific video flatlined or got almost no views
2. **Hook & retention check** — people click but leave almost immediately
3. **Title & packaging multiplier** — good video, but nobody's clicking
4. **Formatting pivot** — considering a switch between Shorts / long-form / faceless
5. **Niche selection doubt** — worried that covering too many topics is hurting growth

Also ask, once, which matters more to them: growing as large as possible, or building a smaller audience that supports a real business. This decides which lens leads later — don't ask it as a separate interrogation, fold it into the same exchange.

If they just hand you a channel/video link with no stated problem, make your best guess from the content itself (e.g. wildly inconsistent view counts across recent uploads → likely niche/packaging doubt) and say what you're assuming before proceeding.

## Step 2 — Gather only what that problem needs

Resolve the channel once with `searchVideos(type=channel)` if you only have a handle/name, and cache the `channelId` for the rest of the conversation — don't re-resolve it on follow-up questions.

`searchVideos` and `getChannelTopVideos` are expensive (100+ quota units each). Everything else (`getVideoDetails`, `getChannelStatistics`, `getTranscripts`, `getTrendingVideos`, top-level `getVideoComments`) is 1 unit or free. Let that guide how much you fetch — pull the cheap stuff generously, spend the expensive calls deliberately.

| Problem | Pull this |
|---|---|
| Retrospective audit | `getVideoDetails` on the flat video + a couple of the channel's best performers; `searchVideos` once for the same topic/niche to see if it's saturated |
| Hook & retention check | `getTranscripts` (key_segments, hook only) on the video in question + 2-3 channel top performers |
| Title & packaging multiplier | `getVideoDetails` (titles) across the channel's recent uploads and a few niche leaders found via one `searchVideos` call, plus thumbnails built per Step 2.5 for all of them |
| Formatting pivot | `searchVideos` filtered by `videoDuration` across the niche, once, to compare format performance |
| Niche selection doubt | `getChannelTopVideos` (single call) + `getVideoDetails` on each, clustered by topic |

For niche discovery specifically (finding channels doing well in a space): get a *specific* niche phrase from the person first — not "fitness," but "resistance band workouts for people over 60." Run `findConsistentOutlierChannels` once with that. Only refine and re-run if the first pass genuinely comes back empty or off-topic; don't re-run with minor rewordings hoping for a different result.

Never fetch replies on comments (`maxReplies`) unless the person specifically wants conversation-thread analysis — it's a quota multiplier for a use case that's rarely needed here.

## Step 2.5 — Pull and actually look at thumbnails

mcp-youtube doesn't return a thumbnail URL — but you don't need it to. YouTube serves thumbnails from a predictable, public path built from the video ID alone, no API call or key involved:

`https://img.youtube.com/vi/{VIDEO_ID}/hqdefault.jpg`

This matters for title & packaging questions, hook & retention checks, and formatting pivots (Kallaway's lens especially depends on it) — treat it as a required step for those, not optional polish.

Build this URL for the video ID(s) you already have and try to view the image. If it can't be loaded (broken link, blocked in this environment, video removed), say so directly and fall back to text-only signals — never describe or guess what's "probably" in a thumbnail you haven't actually seen.

**What to check once you can see it:**
- Does it read clearly at a glance, roughly the size it'd actually appear on a phone — or does it need close inspection to understand?
- Is there a single clear focal point, or is it cluttered/competing with itself?
- If there's text on it, is it short and legible, or dense and hard to read small?
- Does it visually match the promise in the title, or contradict/undersell it?
- Is it a deliberate custom thumbnail, or an auto-picked mid-action freeze-frame with no design at all? A generic freeze-frame is itself a common, callable-out beginner mistake, distinct from "the design isn't great."
- How does it compare, side by side, to 2-3 of the channel's own better performers, and to a niche leader or two if you already pulled one — is it visually distinct or does it blend in?

Describe what you see in your own words; don't just say "the thumbnail looks good/bad" without pointing at something specific.

## Step 3 — Apply a lens (or two)

Four lenses are available, each modeled on the public teaching of a specific, named YouTube strategist. Read the matching reference file(s) for how to interpret the data you gathered:

- `references/paddy-galloway.md` — macro strategy, audience-overlap discipline, packaging as the decisive lever, compounding on outliers
- `references/ed-lawrence.md` — business-first, niche-down, revenue-per-viewer over raw reach
- `references/kallaway.md` — modern pacing and visual execution, format-as-identity, AI-assisted ideation

Pick 1-2 that fit the diagnostic path from Step 1 (each reference file notes which questions it's strongest on), or ask the person if they'd rather choose. Don't run all four by default — that's noisy, not useful. If their goal (reach vs. depth, from Step 1) points two lenses in different directions, show both and say so; the disagreement is usually the most useful part of the answer.

### Naming these creators safely

Naming them directly is fine, and more useful than generic labels, as long as you stick to this:

- Every claim tied to a name should trace back to what's already written in that lens's reference file — don't improvise new claims about what a creator "would say" beyond what's documented there.
- Never imply the creator personally endorses this skill or has any relationship with the person using it. Frame it as "this mirrors an approach X has taught publicly," not "X says you should—".
- When it's worth pointing someone deeper, use the specific "watch next" link in the reference file rather than a long paraphrase — the goal is to send them to the source, not replace it. Linking out sends the creator views/traffic; it isn't competing with them.
- Keep the actual recommendation in your own words. The name is for attribution and the link is for depth — neither is a license to write invented dialogue in someone's voice.

## Step 4 — Output

Write the response as a short analyst take, not a form. Structure:

1. **What's actually going on** — 2-3 sentences, direct, specific to their data
2. **The pattern** — what you found, compared against niche leaders or the channel's own better performers
3. **What to try next** — concrete, phrased as "here's the pattern, here's a version of it that could work for you" — never "copy this title/thumbnail" verbatim
4. If two lenses were applied, show both takes side by side, labeled by the strategist's name
5. Optionally close with one "want to go deeper on this?" line and the specific watch-next link from the reference file — don't add this if the answer already fully resolved their question

Keep it conversational. Don't reproduce transcript text or comment text verbatim — describe the pattern in your own words. Don't quote individual commenters even to illustrate a point; aggregate what viewers are asking for instead.

## Guardrails

- Never claim to know CTR, impressions, or audience retention — that data lives in YouTube Studio Analytics and isn't available here. If the diagnosis genuinely depends on it, say so plainly instead of guessing.
- Never invent a claim or quote and attach a creator's name to it — stick to what's already written in the reference files, which is the vetted, sourced version of their public teaching. See the main README for the no-affiliation disclaimer.
- Never encourage literally copying a specific competitor's title, thumbnail, or video — describe the transferable pattern instead.
- If someone's channel or video is genuinely struggling and they seem discouraged, keep the tone constructive. This is meant to feel like a sharp, honest analyst, not a takedown.
