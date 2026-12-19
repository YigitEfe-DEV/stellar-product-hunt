"use client";

import { useMemo, useState } from "react";

type Project = { id: number; name: string; symbol: string; category: string; description: string; votes: number; accent: string; tags: string[] };
const initialProjects: Project[] = [
  { id: 1, name: "Blend", symbol: "B", category: "DeFi", description: "A lending protocol making access to liquidity simple across the Stellar network.", votes: 248, accent: "gold", tags: ["Lending", "Soroban"] },
  { id: 2, name: "StellarX", symbol: "X", category: "Wallets", description: "Your everyday wallet for moving money across borders, instantly.", votes: 186, accent: "blue", tags: ["Payments", "Open source"] },
  { id: 3, name: "Soroban", symbol: "S", category: "Developer tools", description: "Build smart contracts on Stellar with a powerful, familiar toolkit.", votes: 164, accent: "violet", tags: ["Smart contracts", "SDK"] },
  { id: 4, name: "Beans App", symbol: "b", category: "Payments", description: "Send and receive dollars with the people who matter, wherever they are.", votes: 129, accent: "green", tags: ["Remittances", "USDC"] },
  { id: 5, name: "Stellar Atlas", symbol: "A", category: "Developer tools", description: "An explorer for the projects, people, and protocols shaping Stellar.", votes: 97, accent: "pink", tags: ["Analytics", "Community"] },
  { id: 6, name: "Aqua", symbol: "≈", category: "DeFi", description: "A community-owned liquidity layer built to grow the Stellar ecosystem.", votes: 82, accent: "cyan", tags: ["Liquidity", "Governance"] },
];
const categories = ["All projects", "DeFi", "Payments", "Wallets", "Developer tools"];

export default function Home() {
  const [projects, setProjects] = useState(initialProjects);
  const [category, setCategory] = useState("All projects");
  const [query, setQuery] = useState("");
  const [voted, setVoted] = useState<number[]>([]);
  const [sort, setSort] = useState("Trending");
  const visible = useMemo(() => projects.filter(p => (category === "All projects" || p.category === category) && `${p.name} ${p.description} ${p.tags.join(" ")}`.toLowerCase().includes(query.toLowerCase())).sort((a,b) => sort === "Newest" ? b.id-a.id : b.votes-a.votes), [projects, category, query, sort]);
  function vote(id: number) { if (voted.includes(id)) return; setVoted([...voted, id]); setProjects(projects.map(p => p.id === id ? { ...p, votes: p.votes + 1 } : p)); }
  return <main>
    <header className="topbar"><a className="brand" href="#"><span className="brand-mark">✳</span> stellar<span className="brand-light">/hunt</span></a><nav className="nav-links"><a className="active" href="#discover">Discover</a><a href="#projects">Projects</a><a href="#builders">Builders</a></nav><div className="header-actions"><button className="text-button">Log in</button><button className="button button-small">Join the community <span>↗</span></button></div><button className="menu-button" aria-label="Open menu">☰</button></header>
    <section className="hero"><div className="hero-inner"><div className="eyebrow"><span className="live-dot"/> THE STELLAR ECOSYSTEM, IN ONE PLACE</div><h1>Good things are<br/>building on <em>Stellar.</em></h1><p className="hero-copy">A home for the people building a more open financial system.<br className="desktop-break"/> Find your next favorite project, or share what you’re making.</p><div className="hero-actions"><a href="#projects" className="button">Explore projects <span>↓</span></a><a href="#projects" className="link-button">I’m building something <span>↗</span></a></div><div className="hero-meta"><span><b>1,240+</b> builders</span><i/><span><b>380</b> projects</span><i/><span><b>100%</b> Stellar</span></div></div><div className="hero-aside"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="orbit-core">✳</div><span className="orbit-label label-top">OPEN FINANCE</span><span className="orbit-label label-bottom">BUILT TOGETHER</span></div><div className="hero-rule"/></section>
    <section className="content" id="discover"><div className="section-heading"><div><div className="eyebrow muted">THE COMMUNITY PICKS</div><h2>Find your next <em>favorite.</em></h2></div><a href="#projects" className="view-link">View all projects <span>↗</span></a></div>
      <div className="toolbar"><div className="tabs">{categories.map(c => <button key={c} className={category === c ? "tab selected" : "tab"} onClick={() => setCategory(c)}>{c}</button>)}</div><div className="tools"><label className="search"><span>⌕</span><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search projects" aria-label="Search projects"/></label><select aria-label="Sort projects" value={sort} onChange={e => setSort(e.target.value)}><option>Trending</option><option>Newest</option></select></div></div>
      <div className="project-grid" id="projects">{visible.length ? visible.map((p, i) => <article className="project-card" key={p.id}><div className="card-top"><div className={`project-icon ${p.accent}`}>{p.symbol}</div><button onClick={() => vote(p.id)} className={voted.includes(p.id) ? "vote-button voted" : "vote-button"} aria-label={`Upvote ${p.name}`}><span>↑</span>{p.votes}</button></div><div className="project-category">{p.category} <span>·</span> {i === 0 && sort === "Trending" ? "#1 this week" : "Stellar ecosystem"}</div><h3>{p.name}</h3><p className="project-description">{p.description}</p><div className="card-footer"><div className="tag-list">{p.tags.map(tag => <span key={tag}>{tag}</span>)}</div><button className="arrow-button" aria-label={`View ${p.name}`}>↗</button></div></article>) : <div className="empty-state">No projects match that search yet. Try another name or category.</div>}</div>
      <div className="bottom-cta" id="builders"><div><span className="eyebrow">MADE SOMETHING ON STELLAR?</span><h2>Your project belongs <em>here.</em></h2><p>Put your work in front of the people building what’s next.</p></div><a className="button" href="#projects">Submit a project <span>↗</span></a></div>
    </section><footer><a className="brand" href="#"><span className="brand-mark">✳</span> stellar<span className="brand-light">/hunt</span></a><span>Built for the builders. <b>On Stellar.</b></span><span>© 2025 Stellar / Hunt</span></footer>
  </main>;
}
