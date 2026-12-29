import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./style.css";
import { LatestFromLab, PublishedProjects, LabUpdates, PublishedStory } from "./Editorial";
import { PublishingWorkspace } from "./PublishingWorkspace";
import { IdeasForm } from "./IdeasForm";

import { pageForPath, pages, wpuImage, type PageKey } from "./pages";
const navigation: { key: PageKey; label: string }[] = [
  { key: "purpose", label: "Our Purpose" },
  { key: "labs", label: "Innovation Labs" },
  { key: "projects", label: "Projects" },
  { key: "challenges", label: "Innovation Challenges" },
  { key: "ideas", label: "MAGIC Ideas" },
  { key: "insights", label: "Insights & Events" },
  { key: "collaborate", label: "Collaborate" },
];
const valid = new Set<PageKey>(["home", ...navigation.map(item => item.key)]);
function route(): PageKey {
  const value = window.location.hash.replace(/^#\/?/, "") as PageKey;
  return valid.has(value) ? value : pageForPath(window.location.pathname) ?? "home";
}
const ourOwnUrl = "https://ourown.one/";
const wordmark = <span className="justice-mark">JusTICe</span>;
const panels: { key: PageKey; label: string; text: string }[] = [
  { key: "purpose", label: "Our Purpose", text: "Human-centred experimentation, responsible innovation and learning within JusTICe." },
  { key: "labs", label: "Innovation Labs", text: "Explore governance, legal technology and artificial intelligence through carefully scoped experiments." },
  { key: "projects", label: "Projects", text: "A home for institutionally approved demonstrations and work in progress." },
  { key: "challenges", label: "Innovation Challenges", text: "Explore real-world questions that deserve thoughtful, collaborative investigation." },
  { key: "ideas", label: "MAGIC Ideas", text: "A future pathway for sharing ideas with appropriate privacy and review safeguards." },
  { key: "insights", label: "Insights & Events", text: "Institutionally reviewed updates, workshops and publications." },
  { key: "collaborate", label: "Collaborate", text: "Learn how partners and participants can help build better justice." },
];
type ProjectStatus = "Proposed" | "Concept" | "Prototype" | "Pilot" | "Operational";
type ProjectEntry = { slug: string; title: string; status: ProjectStatus; description: string; approved: boolean };
const wpuProject: ProjectEntry = {
  slug: "wpu-living-laboratory",
  title: "AI Governance in Practice: The WPU Living Laboratory",
  status: "Proposed",
  description: "A proposed case study exploring which decisions an AI-assisted sports organisation can delegate and which should remain with people.",
  approved: true,
};
const projectEntries: ProjectEntry[] = [
  wpuProject,
  { slug: "accessible-information", title: "Accessible legal information", status: "Concept", description: "An illustrative research direction exploring how people might understand legal information more easily.", approved: false },
  { slug: "multilingual-access", title: "Multilingual access", status: "Concept", description: "An illustrative research direction on communication across languages in justice-related settings.", approved: false },
  { slug: "responsible-ai", title: "Responsible AI governance", status: "Concept", description: "An illustrative research direction on evaluation, human oversight and accountability.", approved: false },
];
const publishedProjects = projectEntries.filter(project => project.approved);
const labImages = [
  { src: "/images/gallery-collaboration.webp", alt: "Artist impression of a colourful collaborative MAGIC JusTICe Lab with Bhutanese-inspired details", caption: "Collaborative innovation space" },
  { src: "/images/gallery-heritage.webp", alt: "Artist impression of a warm timber and gold Bhutanese-inspired AI innovation laboratory", caption: "Bhutanese heritage and technology" },
  { src: "/images/gallery-technology.webp", alt: "Artist impression of a futuristic Bhutanese research studio with computing stations", caption: "Research and experimentation" },
];
function ConceptImage({src,alt,caption}: {src:string;alt:string;caption:string;key?:string}) {
  const [loaded,setLoaded]=useState(false);
  const [failed,setFailed]=useState(false);
  return <figure className="lab-figure">{!failed && <img src={src} alt={alt} loading="lazy" decoding="async" onLoad={()=>setLoaded(true)} onError={()=>setFailed(true)}/>}<figcaption>{caption} · Artist impression{(!loaded || failed) && <span className="asset-pending"> · Image awaiting publication</span>}</figcaption></figure>;
}
function ConceptGallery() {
  return <section className="concept-gallery" aria-labelledby="concept-gallery-heading"><div className="gallery-heading"><p className="eyebrow">The proposed MAGIC Lab</p><h2 id="concept-gallery-heading">Bhutanese heritage. A space for the future.</h2><p>The interior design concepts combine Bhutanese cultural details, warm timber, flowing forms and collaborative technology spaces. These are artist impressions of a proposed facility, not photographs of a completed installation.</p></div><div className="lab-image-grid">{labImages.map(image=><ConceptImage key={image.src} {...image}/>)}</div><p className="gallery-disclaimer">Proposed MAGIC JusTICe Lab — artist impressions. Final facility design and equipment may differ.</p></section>;
}
function Card({ title, children }: { title: string; children: React.ReactNode; key?: string }) {
  return <article className="content-card"><h2>{title}</h2>{children}</article>;
}
function OurOwnCredit() {
  return (
    <section className="ourown-credit" aria-labelledby="ourown-credit-heading">
      <div className="ourown-credit-inner">
        <div className="ourown-credit-heading">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            <path d="M50 10 L82 29 L82 67 L50 87 L18 67 L18 29 Z" fill="none" stroke="currentColor" strokeWidth="8"/>
            <g fill="#121b31" stroke="currentColor" strokeWidth="7">
              <circle cx="50" cy="10" r="8"/>
              <circle cx="82" cy="29" r="8"/>
              <circle cx="82" cy="67" r="8"/>
              <circle cx="50" cy="87" r="8"/>
              <circle cx="18" cy="67" r="8"/>
              <circle cx="18" cy="29" r="8"/>
            </g>
          </svg>
          <div>
            <h2 id="ourown-credit-heading">Computing powered by OurOwn</h2>
            <p>A proprietary platform of Metazone Digital</p>
          </div>
        </div>
        <p>OurOwn provides the computing foundation for AI and technology experimentation at MAGIC JusTICe Lab.</p>
        <a href={ourOwnUrl}>Explore OurOwn</a>
      </div>
    </section>
  );
}
function LabComputing() {
  return (
    <section className="lab-computing" aria-labelledby="lab-computing-heading">
      <h2 id="lab-computing-heading">The computing behind the Lab</h2>
      <p><a href={ourOwnUrl}>OurOwn</a>, a proprietary platform of Metazone Digital, provides computing infrastructure for the Lab to prototype and test AI and legal technology.</p>
    </section>
  );
}
function WpuImage({ eager = false }: { eager?: boolean }) {
  return <img className="wpu-image" src={wpuImage.path} alt={wpuImage.alt} width={wpuImage.width} height={wpuImage.height} loading={eager ? "eager" : "lazy"} decoding="async"/>;
}
function ProjectCard({ project }: { project: ProjectEntry }) {
  if (project !== wpuProject) {
    return <Card title={project.title}>
      <p><strong>Status: {project.status}</strong></p>
      <p>{project.description}</p>
    </Card>;
  }

  return (
    <article className="project-card">
      <a className="project-card-link" href={pages.wpu.path} aria-labelledby="wpu-card-action wpu-card-title">
        <WpuImage/>
        <div className="project-card-copy">
          <p className="eyebrow">{project.status}</p>
          <h2 id="wpu-card-title">{project.title}</h2>
          <p>{project.description}</p>
          <span className="project-card-action" id="wpu-card-action">View case study <span aria-hidden="true">→</span></span>
        </div>
      </a>
    </article>
  );
}
function WpuCaseStudy() {
  return <article className="page wpu-case-study">
    <a href="/projects" className="back-link">← Back to projects</a>
    <p className="eyebrow">Proposed project</p>
    <h1>{wpuProject.title}</h1>
    <p className="page-lead">Which decisions can an AI-assisted organisation delegate, and which should remain with people?</p>
    <figure className="wpu-hero">
      <WpuImage eager/>
      <figcaption>Pickleball imagery from World Pickleball Union.</figcaption>
    </figure>
    <div className="case-study-layout"><div className="case-study-story">
    <p>The proposed <a href="https://worldpickleball.world/">World Pickleball Union</a> (WPU) Living Laboratory would explore that question through a practical case study in sports governance.</p>
    <Card title="An eligibility appeal">
      <ol className="appeal-steps">
        <li><strong>Player appeals</strong><span>A player challenges a tournament eligibility decision.</span></li>
        <li><strong>AI prepares the record</strong><span>The assistant finds relevant rules, sorts documents and flags missing evidence.</span></li>
        <li><strong>A reviewer decides</strong><span>An authorised person checks the record and explains the decision to the player.</span></li>
      </ol>
    </Card>
    <Card title="What the Lab would test"><p>Using simulated cases, the Lab would compare appeals handled with and without AI assistance. It would check whether the AI cites the correct rules, whether reviewers catch errors, and whether players receive a clear explanation and a meaningful route to challenge the decision.</p></Card>
    <Card title="What the project would produce"><p>Practical guidance on which tasks organisations can delegate to AI, who remains accountable for decisions, and what records make those decisions reviewable.</p></Card>
    </div><aside className="project-summary" aria-labelledby="project-summary-heading">
      <h2 id="project-summary-heading">At a glance</h2>
      <dl><dt>Stage</dt><dd>Proposed</dd><dt>Focus</dt><dd>AI governance and accountability</dd><dt>Method</dt><dd>Simulated case comparison</dd><dt>Expected output</dt><dd>Practical governance guidance</dd></dl>
    </aside></div>
    <section className="idea-invitation" aria-labelledby="wpu-idea-heading">
      <h2 id="wpu-idea-heading">Have a governance question the Lab could explore?</h2>
      <a className="idea-cta" href="/magic-ideas?from=wpu">Explore MAGIC Ideas</a>
    </section>
  </article>;
}
function FeaturedProject() {
  return <section className="featured-section" aria-labelledby="wpu-feature-heading">
    <div className="section-heading"><div><p className="eyebrow">Featured project · Proposed</p><h2 id="wpu-feature-heading">Who decides when AI helps?</h2></div><a href="/projects" className="text-link">View all projects →</a></div>
    <div className="wpu-feature">
      <WpuImage/>
      <div className="wpu-feature-copy"><p className="project-stage">Proposed · AI governance</p><h3>The WPU Living Laboratory</h3><p>{wpuProject.description}</p><a className="cta" href={pages.wpu.path}>Read the WPU case study <span aria-hidden="true">→</span></a></div>
    </div>
  </section>;
}
function Home() {
  return <>
    <section className="hero">
      <div className="hero-copy">
        <p className="eyebrow">Bhutanese roots. Shared possibilities.</p>
        <h1>Imagine Better Justice.<br/><em>Build It Together.</em></h1>
        <p className="intro">A place to explore how law, technology and human values can improve lives. MAGIC JusTICe Lab is the innovation and experimentation arm of {wordmark} at JSW Law, Bhutan.</p>
        <div className="hero-actions">
          <a className="cta" href="/projects">Explore our projects <span aria-hidden="true">→</span></a>
          <a className="secondary-cta" href="/magic-ideas">Explore MAGIC Ideas</a>
        </div>
      </div>
      <figure className="hero-render">
        <img src="/images/hero-magic-lab.webp" alt="Artist impression of the proposed MAGIC JusTICe Lab interior" width="1500" height="844" decoding="async" fetchPriority="high"/>
        <figcaption>Artist impression · Proposed facility</figcaption>
      </figure>
    </section>
    <OurOwnCredit/>
    {wpuProject.approved && <FeaturedProject/>}<LatestFromLab/>
    <section className="participation-band" aria-labelledby="participation-heading">
      <div><p className="eyebrow">Participation starts with a question</p><h2 id="participation-heading">What would you like to improve?</h2><p>Bring a problem, an idea, or a project already underway.</p></div>
      <a className="cta" href="/magic-ideas">Explore MAGIC Ideas <span aria-hidden="true">→</span></a>
    </section>
    <section className="studio-intro" aria-labelledby="studio-title">
      <div className="section-heading"><div><p className="eyebrow">Inside the Lab</p><h2 id="studio-title">A space for ideas to take shape.</h2></div><a href="/innovation-labs" className="text-link">Explore Innovation Labs →</a></div>
      <figure className="studio-image"><img src="/images/gallery-heritage.webp" alt="Artist impression of the proposed timber and gold Bhutanese-inspired MAGIC Lab" width="1500" height="844" loading="lazy"/><figcaption>Artist impression · Proposed facility</figcaption></figure>
    </section>
    <section className="sections" aria-label="Explore MAGIC JusTICe Lab">
      {panels.filter(item => ["purpose", "insights", "collaborate"].includes(item.key)).map(item => <a className="panel panel-link" href={pages[item.key].path} key={item.key}><h2>{item.label}</h2><p>{item.text}</p><span className="text-link">Explore <span aria-hidden="true">→</span></span></a>)}
    </section>
  </>;
}
function Page({ page }: { page: PageKey }) {
  if (page === "home") return <Home/>;
  if (page === "wpu") return wpuProject.approved ? <WpuCaseStudy/> : <Page page="projects"/>;
  const titles: Record<Exclude<PageKey, "home" | "wpu">, string> = {
    purpose: "Our Purpose", labs: "Innovation Labs", projects: "Projects", challenges: "Innovation Challenges",
    ideas: "MAGIC Ideas", insights: "Insights & Events", collaborate: "Collaborate"
  };
  const title = titles[page];
  return <div className="page"><a href="/" className="back-link">← Back to home</a><p className="eyebrow">MAGIC {wordmark} Lab</p><h1>{title}</h1>
    {page === "purpose" && <><p className="page-lead">Imagine Better Justice. Build It Together.</p><p>MAGIC {wordmark} Lab is an innovation and experimentation initiative within {wordmark} at Jigme Singye Wangchuck School of Law, Bhutan. It creates space to examine ideas at the intersection of law, governance, technology and human values.</p><div className="content-grid"><Card title="Human values first"><p>Innovation begins with the people it affects. Research and experimentation should be accessible, accountable and sensitive to context.</p></Card><Card title="Learn by experimenting"><p>Explore questions, test assumptions and share lessons through appropriately reviewed prototypes and collaborative inquiry.</p></Card><Card title="Responsible technology"><p>AI and digital tools should support sound governance and human judgement, not replace accountability or legal authority.</p></Card></div><p className="notice">MAGIC is an innovation laboratory, not a court, regulator or provider of legal advice.</p></>}
    {page === "labs" && <><ConceptGallery/><LabComputing/><p className="page-lead">Where research, governance and practical experimentation meet.</p><div className="content-grid"><Card title="AI & responsible innovation"><p>Investigate AI capabilities, limitations, evaluation and human oversight in justice-related settings.</p></Card><Card title="Legal technology"><p>Explore accessible information, document workflows and prototype tools with appropriate institutional supervision.</p></Card><Card title="Governance & ethics"><p>Study the rules, values, accountability structures and safeguards needed for trustworthy innovation.</p></Card><Card title="Learning & participation"><p>Create opportunities for students, researchers and collaborators to learn through demonstrations and discussion.</p></Card></div><p className="notice">Lab themes describe areas for exploration; they are not claims that operational legal services are available.</p></>}
    {page === "projects" && <><div className="projects-intro">
      <p className="page-lead">Questions worth working on. Explore the work, see where it stands, and find a way to contribute.</p>
      <a className="idea-cta" href="/magic-ideas">Explore MAGIC Ideas</a>
    </div>{publishedProjects.length ? <div className="project-list">{publishedProjects.map(project => <ProjectCard key={project.slug} project={project}/>)}</div> : <Card title="Project catalogue in preparation"><p>No project entries have yet received publication approval. Projects will appear here with a clearly defined lifecycle status and review process.</p></Card>}<PublishedProjects/></>}
    {page === "challenges" && <><p className="page-lead">Meaningful problems can become collaborative research opportunities.</p><Card title="Challenge programme in preparation"><p>Potential themes include accessible legal information, multilingual communication and accountable AI governance. No challenge is currently open for public submissions.</p></Card></>}
    {page === "ideas" && <>
      <p className="page-lead">Bring a problem, an idea, or a project that could help improve justice.</p>
      <p className="notice"><strong>Submissions not yet open.</strong> Try the form with fictional details. No personal information is being collected.</p>
      <IdeasForm/>
    </>}
    {page === "insights" && <><p className="page-lead">Research, learning and exchange.</p><LabUpdates/></>}
    {page === "collaborate" && <><p className="page-lead">Innovation works best when expertise and perspectives meet.</p><Card title="Collaboration pathways"><p>Future opportunities may include student participation, academic research, technical prototyping and institutional partnerships. A verified contact channel will be published after approval.</p></Card><p>Have a specific problem or project in mind? <a href="/magic-ideas">Explore MAGIC Ideas</a>.</p></>}
  </div>;
}
function App() {
  const isWorkspace=window.location.pathname === "/publishing";
  const isStory=/^\/(journal|projects)\/[^/]+\/?$/.test(window.location.pathname) && window.location.pathname.replace(/\/$/,"") !== "/projects/wpu-living-laboratory";
  const [page, setPage] = useState<PageKey>(route);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => {
    const update = () => { setPage(route()); setMenuOpen(false); window.scrollTo(0, 0); };
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  useEffect(() => { if (!isStory) document.title = isWorkspace ? "Publishing workspace | MAGIC JusTICe Lab" : pages[page].title; }, [page, isWorkspace, isStory]);
  return <><a className="skip-link" href="#main">Skip to content</a><header><a className="brand" href="/" aria-label="MAGIC JusTICe Lab">MAGIC <span className="justice-mark">JusTICe</span> Lab<small className="brand-parent">Jigme Singye Wangchuck School of Law</small></a><button className="menu-toggle" type="button" aria-expanded={menuOpen} aria-controls="site-nav" onClick={() => setMenuOpen(v => !v)}>{menuOpen ? "Close menu" : "Menu"}</button><nav id="site-nav" className={menuOpen ? "nav-open" : ""} aria-label="Main navigation">{navigation.filter(item => !["challenges", "insights"].includes(item.key)).map(item => <a aria-current={(page === "wpu" ? "projects" : page) === item.key ? "page" : undefined} key={item.key} href={pages[item.key].path}>{item.label}</a>)}</nav></header><main id="main">{isWorkspace ? <PublishingWorkspace/> : isStory ? <PublishedStory/> : <Page page={page}/>}</main><footer><div>MAGIC <span className="justice-mark">JusTICe</span> Lab · Part of {wordmark} at Jigme Singye Wangchuck School of Law, Bhutan.</div><a className="ourown-footer-credit" href={ourOwnUrl}>Computing powered by OurOwn · Metazone Digital</a><nav className="footer-nav" aria-label="Further information"><a href="/insights-and-events">Insights & Events</a><a href="/innovation-challenges">Innovation Challenges</a><a href="/publishing">Editor workspace</a></nav><span className="footer-secondary">Imagine Better Justice. Build It Together. · Content subject to institutional approval.</span></footer></>;
}
createRoot(document.getElementById("root")!).render(<React.StrictMode><App/></React.StrictMode>);
