import {DEFAULT_WORKSHOP_EVENT,resolveWorkshopEvent,formatWorkshopDates,refreshFormerWorkshopDates,workshopSeo,workshopFormatCopy,workshopFaqCopy,WORKSHOP_FORMAT_TITLE,WORKSHOP_FAQ_QUESTION} from './workshop-event.mjs';
export {validateWorkshopEvent,formatWorkshopDates,workshopMapUrls,workshopEventJsonLd,workshopSeo,resolveWorkshopEvent,WORKSHOP_FORMAT_TITLE,WORKSHOP_FAQ_QUESTION} from './workshop-event.mjs';

const LEGACY_CLOSING_NOTE='You can apply now; a place is not confirmed by applying.';
const LEGACY_CLOSING_STATUS='We will share the confirmed schedule and next steps separately.';
const CLOSING_STATUS='Apply to attend the two-day workshop.';
const closingNote=event=>`Join us on ${formatWorkshopDates(event)} at ${event.venueName}.`;

// Refresh built-in text for older revisions and date/venue changes; retain authored copy.
export function workshopClosingCopy(closing,event,previousEvent=event) {
  return {...closing,
    body:formatWorkshopDates(event),
    note:closing?.note==null||closing.note===LEGACY_CLOSING_NOTE||closing.note===closingNote(DEFAULT_WORKSHOP_EVENT)||closing.note===closingNote(previousEvent)?closingNote(event):refreshFormerWorkshopDates(closing.note,event),
    status:closing?.status==null||closing.status===LEGACY_CLOSING_STATUS?CLOSING_STATUS:closing.status,
  };
}

// Exact-match upgrades of built-in copy for persisted CMS drafts and revisions.
const WORKSHOP_COPY = {
  detailsHeading: ["Before you apply", "Workshop details"],
  detailsIntro: ["Know what is planned, what you will work on and which arrangements are still being confirmed.", "Here's what to expect from your two-day workshop."],
  buildFocus: ["Work on a real business problem and aim for a usable AI prototype (MVP), with a practical next-step plan. The exact scope depends on the problem and available resources.", "Work on building a practical AI prototype (MVP) for a real business problem, with a practical next-step plan."],
  howYouBuild: ["Individual versus team-based working arrangements and participant-to-facilitator ratio will be confirmed before the event.", "Work hands-on with guidance from facilitators."],
  whatToBring: ["Device requirements, workshop accounts and any paid AI-tool subscriptions will be clarified before attendance is finalized. Do not purchase subscriptions solely to apply.", "A preparation checklist will be shared before the workshop. There is no need to buy subscriptions to apply."],
  fees: ["The workshop fee is ₹25,000 per participant. Payment timing, taxes (if applicable), and travel, accommodation, food and parking arrangements will be clarified before payment. Applying requires no payment.", "The workshop fee is ₹25,000 per participant. Applying is free. Payment, refund and practical logistics details are shared before payment."],
  application: ["Applications are reviewed. Submission does not guarantee a place; the team will communicate selection, schedule and payment instructions separately.", "Apply to attend. Our team will contact you regarding the next steps."],
  faqBuild: ["You’ll work toward a practical AI prototype addressing a business workflow. The exact prototype is determined by your problem, usable information and the workshop’s confirmed setup. A production-ready product is not guaranteed.", "Work on a practical AI prototype (MVP) addressing a real business workflow. The focus is on building a working prototype and a practical plan for its next steps."],
  faqConfidential: ["Application information is used for workshop review and preparation and is handled as described in our privacy policy. Do not submit passwords, private client data or confidential files. Specific workshop confidentiality arrangements will be communicated before participation.", "Application information is used for workshop review and preparation and is handled as described in our privacy policy. Do not submit passwords, private client data or confidential files. Workshop confidentiality guidance is shared before participation."],
  faqTimeQuestion: ["How much time is required, and will I work alone?", "How much time should I set aside?"],
  faqTime: ["It is a two-day, in-person workshop in Mumbai. Daily hours, individual or group format and the facilitator ratio are pending confirmation.", "Set aside two days for the in-person workshop in Mumbai."],
  faqEquipment: ["Equipment and tool requirements are not finalized. Please do not buy subscriptions to apply. Requirements will be shared with selected applicants in advance.", "The pre-workshop preparation checklist covers devices, AI accounts and tools. There is no need to buy subscriptions to apply."],
  faqFeeQuestion: ["Is there a fee? Are travel and meals included?", "What is the workshop fee, and how do I pay?"],
  faqFee: ["The workshop fee is ₹25,000 per participant. Payment and refund terms, taxes (if applicable), travel, accommodation, meals and parking arrangements will be communicated before payment. This application does not collect payment.", "The workshop fee is ₹25,000 per participant. No payment is required to apply. Payment and refund details are shared before payment."],
};
const currentCopy=key=>WORKSHOP_COPY[key][1];
const legacyCopy=new Map(Object.values(WORKSHOP_COPY));
const refreshCopy=value=>legacyCopy.get(value)??value;

export const HOMEPAGE_DEFAULT_DOCUMENT = {
  version: 1,
  homepage: {
    event: {...DEFAULT_WORKSHOP_EVENT},
    navigation: { overview:'OVERVIEW', experience:'EXPERIENCE', details:'DETAILS', faq:'FAQ', apply:'APPLY TO ATTEND', privacy:'Privacy policy' },
    brand: { presenting: 'PRESENTS', name: 'ELIV8 LYF' },
    hero: {
      headingLineOne: 'Stop learning about AI.', headingLineTwoLead: 'Start ', headingAccent: 'building', headingLineTwoEnd: ' with it.',
      logoAlt: 'weareailabs — Explore, Learn, Create Together',
      description: 'A hands-on AI business workshop where founders, CXOs and business leaders turn real business problems into working AI solutions.',
      location: 'MUMBAI', availability: formatWorkshopDates(DEFAULT_WORKSHOP_EVENT,true), primaryCta: 'Apply to attend', secondaryCta: 'Dates & venue',
      mediaAlt: 'Business leaders collaborating around a laptop during a workshop', posterAlt: 'Business leaders collaborating around a laptop during a workshop',
      source: { type: 'image', asset_id: null, url: '/images/ai-lab/workshop-teal.webp', video_id: '', poster_asset_id: null, poster_url: '/images/ai-lab/workshop-teal.webp' },
      mediaHeading: 'THE WORKSHOP EXPERIENCE', mediaSubheading: 'Hands-on. Practical. Built for business.',
      mediaEyebrow: 'HANDS-ON LEARNING', mediaTitle: 'From problem to working MVP', mediaCaption: 'See how the lab moves from business problem to working MVP.'
    },
    transformation: {
      headingFirst: 'THIS IS NOT', headingSecond: 'AN AI COURSE.',
      introLineOne: 'You don’t just watch slides.', introLineTwo: 'You work. You build.', introEmphasis: 'You do not need to be a developer.',
      problemHeading: 'BUSINESS PROBLEM', problemItems: ['Siloed data','Manual work','Slow decisions','Missed opportunities'],
      problemAlt: 'A professional seated at a laptop, thinking with a hand on his cheek',
      mvpHeading: 'WORKING MVP', mvpItems: ['Real solution','Measurable impact','Faster decisions','Business value'],
      mvpAlt: 'Laptop showing a dashboard with charts and data'
    },
    details: {
      eyebrow: 'THE PRACTICAL DETAILS', heading: currentCopy("detailsHeading"),
      intro: currentCopy("detailsIntro"),
      items: [
        { eventSource:'workshop-format', title:'Format', body:workshopFormatCopy(DEFAULT_WORKSHOP_EVENT) },
        { title:'Build focus', body:currentCopy("buildFocus") },
        { title:'How you build', body:currentCopy("howYouBuild") },
        { title:'What to bring', body:currentCopy("whatToBring") },
        { title:'Fees and logistics', body:currentCopy("fees") },
        { title:'Application process', body:currentCopy("application") }
      ], cta: 'Apply for the workshop'
    },
    faqHeading: 'FAQ', faqs: [
      { question:'Who should attend?', answer:'Founders, CXOs, business owners, senior professionals and independent professionals who want to use AI on practical business problems.' },
      { question:'Do I need to know how to code?', answer:'No. Coding experience is not required. The application asks about your current AI familiarity so the team can plan support.' },
      { question:'What will I build?', answer:currentCopy("faqBuild") },
      { question:'Do I need a business idea already?', answer:'You should be able to describe a process or problem you would like to improve. You do not need a finished solution or technical specification.' },
      { question:'What data or systems can I use?', answer:'Examples include spreadsheets, PDFs, emails or CRM workflows. Do not share confidential company data in the application; only use representative information you are permitted to use.' },
      { question:'Is my idea confidential?', answer:currentCopy("faqConfidential") },
      { question:currentCopy("faqTimeQuestion"), answer:currentCopy("faqTime") },
      { question:'Do I need a laptop or paid AI subscriptions?', answer:currentCopy("faqEquipment") },
      { question:currentCopy("faqFeeQuestion"), answer:currentCopy("faqFee") },
      { eventSource:'workshop-faq', question:'When and where? What happens after I apply?', answer:workshopFaqCopy(DEFAULT_WORKSHOP_EVENT) }
    ],
    closing: { headingFirst:'WEAREAILABS IS COMING', headingSecond:'TO MUMBAI.', body:formatWorkshopDates(DEFAULT_WORKSHOP_EVENT), note:closingNote(DEFAULT_WORKSHOP_EVENT), status:CLOSING_STATUS, imageAlt:'Gateway of India in morning light, Mumbai' },
    footer: { copyright:'© 2026 weareailabs. All rights reserved.' }
  }
};

export const HOMEPAGE_DEFAULT_SEO = {
  seo_title: 'weareailabs | Practical AI Workshops & Learning',
  meta_description: 'Explore practical AI workshops with weareailabs. Learn by building, discover useful AI tools and connect with people creating real-world projects.',
  canonical_path: '/', indexable: true, follow_links: true,
  og_title: 'weareailabs | Practical AI Workshops & Learning',
  og_description: workshopSeo({},DEFAULT_WORKSHOP_EVENT).og_description,
  og_image_asset_id: 'brand_home', og_image_url: '', social_image_alt: 'weareailabs — Explore Learn Create Together',
  og_type: 'website', locale: 'en-IN', structured_data_type: 'WebPage'
};

export function homepageMetaDescription(home = HOMEPAGE_DEFAULT_DOCUMENT.homepage) {
  const text = [home.hero.description, home.details.intro, ...home.details.items.map(item => item.body)].filter(Boolean).join(' ').replace(/\s+/g,' ').trim();
  if (text.length <= 160) return text;
  const clipped=text.slice(0,160), boundary=clipped.lastIndexOf(' ');
  return (boundary>100?clipped.slice(0,boundary):clipped).replace(/[\s.,;:!?-]+$/,'')+'…';
}

// Upgrade old JSON revisions on read without mutating their stored content.
// Saving through Homepage Studio persists the new event in the usual revision flow.
export function prepareHomepageDocument(document=HOMEPAGE_DEFAULT_DOCUMENT) {
  const source=document?.homepage?document:HOMEPAGE_DEFAULT_DOCUMENT;
  const h=source.homepage;
  const event=resolveWorkshopEvent(h.event);
  const items=h.details?.items||[],faqs=h.faqs||[];
  const managedIndex=(list,source,legacyMatch)=>{
    const marked=list.findIndex(item=>item.eventSource===source);
    return marked>=0?marked:list.findIndex(legacyMatch);
  };
  const formatIndex=managedIndex(items,'workshop-format',item=>item.title===WORKSHOP_FORMAT_TITLE||item.body==='Two-day, in-person workshop in Mumbai. Dates, venue and daily hours are to be confirmed.');
  const faqIndex=managedIndex(faqs,'workshop-faq',item=>item.question===WORKSHOP_FAQ_QUESTION||item.answer?.startsWith('Mumbai, India. Dates, venue and daily hours will be announced.'));
  return {...source,homepage:{
    ...h,event,
    hero:{...h.hero,availability:formatWorkshopDates(event,true)},
    closing:workshopClosingCopy(h.closing,event),
    details:{...h.details,heading:refreshCopy(h.details?.heading),intro:refreshCopy(h.details?.intro),items:items.map((item,index)=>index===formatIndex?{...item,eventSource:'workshop-format',body:workshopFormatCopy(event)}:{...item,body:refreshCopy(item.body)})},
    faqs:faqs.map((item,index)=>index===faqIndex?{...item,eventSource:'workshop-faq',answer:workshopFaqCopy(event)}:{...item,question:refreshCopy(item.question),answer:refreshCopy(item.answer)}),
  }};
}
