export const editorialImages = [
  { path: '/images/hero-magic-lab.webp', label: 'Lab artist impression', alt: 'Artist impression of the proposed MAGIC JusTICe Lab.' },
  { path: '/images/gallery-collaboration.webp', label: 'Collaboration artist impression', alt: 'Artist impression of the proposed collaboration space.' },
  { path: '/images/gallery-heritage.webp', label: 'Heritage artist impression', alt: 'Artist impression of the proposed heritage-inspired Lab.' },
  { path: '/images/gallery-technology.webp', label: 'Technology artist impression', alt: 'Artist impression of the proposed technology space.' },
  { path: '/project-media/wpu-pickleball.webp', label: 'WPU pickleball', alt: 'A pickleball player reaches for a ball on an outdoor court.' },
] as const;
export type EditorialEntry = {
  id: string; kind: 'project' | 'update'; slug: string; title: string; summary: string;
  body: string; image: string; imageAlt: string; stage: string; author: string; updatedAt: string;
};
export type EditorialState = { drafts: EditorialEntry[]; published: EditorialEntry[] };
export const emptyEditorial: EditorialState = { drafts: [], published: [] };
export function entryPath(entry: EditorialEntry) { return (entry.kind === 'project' ? '/projects/' : '/journal/') + entry.slug; }
export function validateEntry(input: unknown): EditorialEntry {
  if (!input || typeof input !== 'object') throw new Error('A content entry is required.');
  const e = input as Record<string, unknown>;
  const field = (key: string, max: number, min = 1) => {
    const value = e[key];
    if (typeof value !== 'string' || value.trim().length < min || value.length > max) throw new Error(`Check ${key} (${min}–${max} characters).`);
    return value.trim();
  };
  const id = field('id', 36);
  if (!/^[a-f0-9-]{36}$/.test(id)) throw new Error('Invalid entry ID.');
  if (e.kind !== 'project' && e.kind !== 'update') throw new Error('Choose a project or update.');
  const slug = field('slug', 80);
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) || slug === 'wpu-living-laboratory') throw new Error('Use a unique lowercase URL name; the WPU URL is reserved.');
  const image = field('image', 100);
  if (!editorialImages.some(item => item.path === image) && !/^\/editorial-media\/[a-f0-9-]{36}\.(webp|png|jpg)$/.test(image)) throw new Error('Choose an approved image.');
  const stage = field('stage', 30);
  if (!['Proposed', 'Concept', 'Prototype', 'Pilot', 'Operational', 'Lab update', 'Research', 'Event'].includes(stage)) throw new Error('Choose a valid stage.');
  return { id, kind: e.kind, slug, image, title: field('title', 140), summary: field('summary', 300), body: field('body', 20000), imageAlt: field('imageAlt', 250), stage, author: field('author', 120), updatedAt: new Date().toISOString() };
}
export const launchUpdate: EditorialEntry = {
  id: 'd02819ab-9237-4676-9126-f904813d78bc', kind: 'update', slug: 'a-clearer-window-into-the-lab',
  title: 'A clearer window into the Lab', summary: 'Explore the Lab’s proposed spaces, its approach to responsible innovation, and the WPU governance case study.',
  body: 'The MAGIC JusTICe Lab website brings together our purpose, proposed spaces and areas for experimentation. The gallery shows artist impressions of a proposed facility; it does not represent a completed building.\n\nThe WPU Living Laboratory is presented as a proposed case study: a practical way to explore where AI could assist governance and where people should retain decision-making authority.\n\nComputing is powered by OurOwn, proprietary technology of Metazone Digital. The website will share further project updates as they are ready for publication.\n\nMAGIC Ideas is currently a practice flow. Public submissions are not yet open.',
  image: '/images/gallery-heritage.webp', imageAlt: 'Artist impression of the proposed heritage-inspired MAGIC JusTICe Lab.',
  stage: 'Lab update', author: 'MAGIC JusTICe Lab', updatedAt: '2026-12-27T00:00:00.000Z',
};
export const initialEditorial: EditorialState = {drafts:[launchUpdate],published:[launchUpdate]};
