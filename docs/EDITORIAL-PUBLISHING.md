# Editorial publishing — MAGIC JusTICe Lab

## What is live

- `/publishing`: private credential entry, plus an explicitly labelled memory-only editor preview.
- Projects and Lab updates: draft, preview, save, publish, unpublish and delete.
- `/api/content`: published entries only; public pages never receive drafts.
- `/journal/<slug>` and `/projects/<slug>`: shareable stories with server-generated metadata.
- Homepage Latest from the Lab and Insights & Events list published updates.
- Existing WPU case study remains at its original reserved URL.
- Approved image picker and private binary WebP/PNG/JPEG upload (5 MB maximum).

## Activate editor access — platform administrator only

The workspace fails closed until `PUBLISHING_ADMIN_TOKEN` exists. No default password is shipped.

1. Open Cloudflare → Workers & Pages → `magic-justice-lab` → Settings → Variables and Secrets.
2. Add an encrypted **Secret** named `PUBLISHING_ADMIN_TOKEN`.
3. Generate a strong random credential of at least 32 characters in your password manager and store it there. Use a dedicated credential, not a Cloudflare or GitHub API token. Do not paste it into chat or commit it.
4. Deploy/apply the secret, then open `https://magic.ourown.one/publishing` and use the credential.
5. To revoke access, rotate or remove the secret. The browser keeps the credential only in memory; sign out when finished.

This is a single platform-admin publishing desk. Named editor accounts, delegated review roles and institutional approval audit trails require a subsequent authentication release. Do not share the admin credential among editors. No claim of institutional approval is created by clicking Publish.

## Daily use

Choose New story or project, fill the title, URL name, introduction, cover image, image description, body and byline. Save draft, preview, then choose Publish to website and confirm. Saving later changes keeps the public version unchanged until you publish again. Unpublish removes the public page and retains the draft. Delete removes both versions after confirmation.

Published URLs are stable. Unpublish before changing a URL or content type. Concurrent saves are rejected; Reload workspace refreshes the list without replacing unsaved text. Save or Discard changes before switching entries. No autosave is claimed.

## Storage and safety

- Reuses `LAB_ASSETS`; no new bucket or database.
- Editorial state: `editorial/magic-justice-lab/state.json`.
- Uploaded media: `editorial/magic-justice-lab/media/<random UUID>.<extension>`.
- Existing `published/magic-justice-lab/` artist impressions and original files are never written by the editor.
- Upload filenames are generated server-side. Signature checks reject SVG, HTML and unsupported files. Bodies are capped while reading. Draft media requires the admin credential; public media requires a current published reference and uses no-store responses.
- API writes require the credential, same-origin requests and optimistic R2 ETag conditions. One state object keeps draft/published transitions atomic. Workspace limit: 100 entries.
- Plain text paragraphs are rendered by React; arbitrary HTML is not accepted.
- Credential is never stored in localStorage, sessionStorage, a cookie, URL or source.
- Preview mode uses memory only, cannot upload, and cannot publish.
- Deleting content does not purge uploaded bytes. Unreferenced uploads remain private; retention cleanup and revision history are future work.

## Verification

`npm run lint`, `npm run typecheck`, `npm test`, `npm run build`.

Deployment browser checks use Playwright at 1440px and 390px. `scripts/verify-publishing.sh` runs a temporary Worker and isolated local R2 with a random test-only secret. It checks draft privacy, publishing, private revisions, stale saves, protected uploads, unpublishing and deletion. It never publishes synthetic content on the public site. Separate live checks verify public stories and the non-publishing editor preview. Screenshots are saved in the deployment Actions artifact.

## Reuse for OurOwn / JSW

`src/content.ts` defines the content contract, `worker/publishing.ts` defines storage/auth boundaries, and `src/Editorial.tsx` provides cards and story rendering. The school site can reuse these interfaces with school-specific content types, permissions and navigation. This release is the Lab editorial foundation, not a full school CMS or WordPress replacement.
