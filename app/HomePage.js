'use client';
import Image from 'next/image';
import {useRef,useState} from 'react';
import './homepage.css';
import SocialLinks from '../components/SocialLinks';
import { prepareHomepageDocument, formatWorkshopDates, workshopMapUrls } from '../lib/homepage-content';
const AI_LAB_LOGO='/brand/weareailabs-home.webp';
const WORKSHOP_POSTER='/images/ai-lab/workshop-teal.webp';
function Eliv8Brand({footer=false,name='ELIV8 LYF'}){return <span className={footer?'eliv8Brand footerBrand':'eliv8Brand'}>{name.split(/\s+/).map((part,i)=><span key={i}>{part==='ELIV8'?<>ELIV<span className="brandEight">8</span></>:part}</span>)}</span>}
function HeroVisual({hero}){
 const [playing,setPlaying]=useState(false); const source=hero.source||{}; const imageSource=source.type==='image'?source.url||WORKSHOP_POSTER:source.poster_url||WORKSHOP_POSTER;
 const posterAlt=source.type==='image'?hero.mediaAlt:(source.poster_alt||hero.posterAlt||hero.mediaAlt);
 if(playing&&source.type==='video') return <div className="videoCard videoCardPlaying"><video className="videoPoster" src={source.url} poster={imageSource} controls playsInline preload="metadata" aria-label={hero.mediaAlt}/></div>;
 if(playing&&source.type==='youtube') return <div className="videoCard videoCardPlaying"><iframe className="videoPoster" src={`https://www.youtube-nocookie.com/embed/${source.video_id}?autoplay=1&rel=0`} title={hero.mediaAlt||'Workshop experience video'} allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerPolicy="strict-origin-when-cross-origin" allowFullScreen/></div>;
 const poster=imageSource.startsWith('/')?<Image className="videoPoster" src={imageSource} alt={posterAlt} width={1384} height={1136} sizes="(max-width: 800px) 100vw, 60vw" priority/>:<img className="videoPoster" src={imageSource} alt={posterAlt} width="1384" height="1136" loading="eager"/>;
 const media=<>{poster}<div className="videoOverlay" aria-hidden="true"/><div className="videoTopline"><span>{hero.mediaHeading}</span><small>{hero.mediaSubheading}</small></div><div className="videoLabel"><small>{hero.mediaEyebrow}</small><b>{hero.mediaTitle}</b><span>{hero.mediaCaption}</span></div></>;
 if(source.type==='video'||source.type==='youtube') return <div className="videoCard videoCardInteractive">{media}<button className="heroMediaPlay" type="button" onClick={()=>setPlaying(true)} aria-label="Play workshop experience">▶</button></div>;
 return <a className="videoCard" href="#experience" aria-label="Explore the workshop">{media}</a>;
}
function VenueSection({closing,event}){
 const [interactive,setInteractive]=useState(false);
 const {embed,directions}=workshopMapUrls(event);
 return <section id="early" className="venueSection" aria-labelledby="early-title">
  <div className="venueCopy">
   <h2 id="early-title">{closing.headingFirst}<br/>{closing.headingSecond}</h2>
   <div className="venueFacts">
    <div className="venueFact"><span className="venueFactLabel">Date</span><strong>{formatWorkshopDates(event)}</strong></div>
    <div className="venueFact"><span className="venueFactLabel">Venue</span><strong>{event.venueName}</strong><address>{event.venueAddress}</address></div>
   </div>
   <a className="venueDirections" href={directions} target="_blank" rel="noopener noreferrer">Get directions <span aria-hidden="true">↗︎</span></a>
   <p>{closing.note}</p>{closing.status&&<p><a className="venueApplyLink" href="/register">{closing.status}</a></p>}
  </div>
  <div className="venueMap">
   <iframe src={embed} title={`Google Maps location of ${event.venueName}`} loading="lazy" referrerPolicy="no-referrer" tabIndex={interactive?0:-1} className={interactive?'interactive':''}/>
   <button type="button" className="venueMapToggle" aria-pressed={interactive} onClick={()=>setInteractive(value=>!value)}>{interactive?'Disable map interaction':'Enable map interaction'}</button>
  </div>
 </section>;
}
export default function HomePage({content}){
 const h=prepareHomepageDocument(content).homepage;
 const [menuOpen,setMenuOpen]=useState(false);const menuButtonRef=useRef(null);const closeMenu=()=>setMenuOpen(false);const menuKeys=e=>{if(e.key==='Escape'){setMenuOpen(false);menuButtonRef.current?.focus()}};
 const nav=h.navigation||{};const lineTwo=h.transformation.introLineTwo||'';const buildIndex=lineTwo.indexOf('build.');
 return <div className="homepage"><a className="skipLink" href="#main-content">Skip to main content</a><header onKeyDown={menuKeys}><a className="brand" href="#top" aria-label="weareailabs home"><Image className="headerLogo" src={AI_LAB_LOGO} alt="" width={1983} height={793} sizes="140px" priority/></a><nav id="primary-nav" className={menuOpen?'open':''} aria-label="Primary navigation"><a onClick={closeMenu} href="#top">{nav.overview||'OVERVIEW'}</a><a onClick={closeMenu} href="#experience">{nav.experience||'EXPERIENCE'}</a><a onClick={closeMenu} href="#workshop-details">{nav.details||'DETAILS'}</a><a onClick={closeMenu} href="#faq">{nav.faq||'FAQ'}</a><a onClick={closeMenu} href="/register">{nav.apply||'APPLY TO ATTEND'}</a></nav><a className="headerCta" href="/register">{nav.apply||'APPLY TO ATTEND'} <span aria-hidden="true">→</span></a><button ref={menuButtonRef} className="menu" type="button" aria-label={menuOpen?'Close navigation menu':'Open navigation menu'} aria-expanded={menuOpen} aria-controls="primary-nav" onClick={()=>setMenuOpen(v=>!v)}>{menuOpen?'×':'☰'}</button></header>
 <main id="main-content" tabIndex={-1}>
  <section id="top" className="hero" aria-labelledby="hero-title"><div className="heroCopy"><div className="heroPresentedBy"><Eliv8Brand name={h.brand.name}/><span>{h.brand.presenting}</span></div><div className="heroLogoHeading"><Image className="heroLogo" src={AI_LAB_LOGO} alt={h.hero.logoAlt||'weareailabs — Explore, Learn, Create Together'} width={1983} height={793} sizes="(max-width: 480px) 230px, (max-width: 800px) 245px, 320px"/></div><h1 id="hero-title" className="heroStatement">{h.hero.headingLineOne}<br/>{' '}{h.hero.headingLineTwoLead}<i>{h.hero.headingAccent}</i>{h.hero.headingLineTwoEnd}</h1><p className="heroDescription">{h.hero.description}</p><div className="meta"><b>{h.hero.location}</b><b>{h.hero.availability}</b></div><div className="heroAction"><a href="/register">{h.hero.primaryCta}</a><a className="heroSecondary" href="#early">{h.hero.secondaryCta} <span aria-hidden="true">→</span></a></div></div><HeroVisual hero={h.hero}/></section>
  <section id="experience" className="transform" aria-labelledby="experience-title"><div className="transformIntro"><h2 id="experience-title">{h.transformation.headingFirst}<br/>{h.transformation.headingSecond}</h2><span aria-hidden="true"></span><p>{h.transformation.introLineOne}<br/>{buildIndex<0?lineTwo:<>{lineTwo.slice(0,buildIndex)}<b>build.</b>{lineTwo.slice(buildIndex+6)}</>}<br/><strong>{h.transformation.introEmphasis}</strong></p></div><article className="problem"><div><h3>{h.transformation.problemHeading}</h3>{h.transformation.problemItems.map((x,i)=><p key={i}>{x}</p>)}</div><div className="personVisual"><Image src="/images/ai-lab/business-problem-teal.webp" alt={h.transformation.problemAlt} width={640} height={800} sizes="(max-width: 800px) 45vw, 260px" /></div></article><div className="arrow" aria-hidden="true">→</div><article className="mvp"><div><h3>{h.transformation.mvpHeading}</h3>{h.transformation.mvpItems.map((x,i)=><p key={i}>{x}</p>)}</div><div className="mvpVisual"><Image src="/images/ai-lab/working-mvp-teal.webp" alt={h.transformation.mvpAlt} width={800} height={600} sizes="(max-width: 800px) 45vw, 260px" /></div></article></section>
  <section id="workshop-details" className="workshopDetails" aria-labelledby="workshop-details-heading"><div className="workshopDetailsHeading"><span>{h.details.eyebrow}</span><h2 id="workshop-details-heading">{h.details.heading}</h2><p>{h.details.intro}</p></div><div className="workshopFacts">{h.details.items.map((item,i)=><div key={i}><strong>{item.title}</strong><p>{item.body}</p></div>)}</div><a className="workshopDetailsApply" href="/register">{h.details.cta} <span aria-hidden="true">→</span></a></section>
  <section id="faq" className="faq" aria-labelledby="faq-title"><h2 id="faq-title">{h.faqHeading||'FAQ'}</h2>{h.faqs.map((item,i)=><details key={i}><summary>{item.question}</summary><p>{i===5&&item.answer.includes('privacy policy')?<>{item.answer.split('privacy policy')[0]}<a href="/privacy">{nav.privacy||'privacy policy'}</a>{item.answer.split('privacy policy')[1]}</>:item.answer}</p></details>)}</section>
  <VenueSection closing={h.closing} event={h.event}/>
 </main><footer><a href="#top" aria-label="weareailabs home"><Image className="footerLogo" src={AI_LAB_LOGO} alt="" width={1983} height={793} sizes="140px"/></a><small>{h.footer.copyright}</small><div className="homeFooterLinks"><SocialLinks/><a className="privacyLink" href="/privacy">Privacy policy</a></div></footer></div>
}
