import test from 'node:test';
import assert from 'node:assert/strict';
import * as content from '../lib/homepage-content.js';

test('confirmed workshop event is offered in the default CMS document', () => {
  const event=content.HOMEPAGE_DEFAULT_DOCUMENT.homepage.event;
  assert.deepEqual(event,{startDate:'2027-02-27',endDate:'2027-02-28',venueName:'NSCI Club, Mumbai',venueAddress:'National Sports Club of India, Lala Lajpatrai Marg, Worli, Mumbai, Maharashtra 400018, India'});
});

test('legacy homepage upgrades without mutating other copy or hero media', () => {
  const legacy=structuredClone(content.HOMEPAGE_DEFAULT_DOCUMENT);
  delete legacy.homepage.event;
  delete legacy.homepage.details.items[0].eventSource;
  delete legacy.homepage.faqs.at(-1).eventSource;
  legacy.homepage.details.items[0].title='Workshop format';
  legacy.homepage.details.items[0].body='Two-day, in-person workshop in Mumbai. Dates, venue and daily hours are to be confirmed.';
  legacy.homepage.faqs.at(-1).question='Where and when?';
  legacy.homepage.faqs.at(-1).answer='Mumbai, India. Dates, venue and daily hours will be announced.';
  legacy.homepage.hero.availability='COMING SOON';
  legacy.homepage.hero.description='Custom hero';
  legacy.homepage.hero.source={type:'youtube',video_id:'abc123def45'};
  const normalized=content.prepareHomepageDocument(legacy);
  assert.equal(normalized.homepage.hero.availability,'27–28 FEB 2027');
  assert.equal(normalized.homepage.hero.description,'Custom hero');
  assert.deepEqual(normalized.homepage.hero.source,legacy.homepage.hero.source);
  assert.equal(legacy.homepage.hero.availability,'COMING SOON');
  assert.match(normalized.homepage.details.items[0].body,/27–28 February 2027.*NSCI Club, Mumbai/);
  assert.match(normalized.homepage.faqs.at(-1).answer,/27–28 February 2027.*NSCI Club, Mumbai/);
});

test('editing event dates and venue updates derived hero, FAQ, map and metadata', () => {
  const draft=structuredClone(content.HOMEPAGE_DEFAULT_DOCUMENT);
  draft.homepage.event={startDate:'2027-02-28',endDate:'2027-03-01',venueName:'Example & Hall',venueAddress:'New address, India'};
  const normalized=content.prepareHomepageDocument(draft);
  assert.equal(normalized.homepage.hero.availability,'28 FEB–1 MAR 2027');
  assert.match(normalized.homepage.details.items[0].body,/28 February–1 March 2027.*Example & Hall/);
  assert.match(normalized.homepage.faqs.at(-1).answer,/Example & Hall/);
  const map=content.workshopMapUrls(normalized.homepage.event);
  assert.equal(new URL(map.embed).hostname,'maps.google.com');
  assert.equal(new URL(map.embed).searchParams.get('q'),'Example & Hall, New address, India');
  assert.equal(new URL(map.directions).searchParams.get('destination'),'Example & Hall, New address, India');
  const schema=content.workshopEventJsonLd(normalized.homepage.event);
  assert.equal(schema.startDate,'2027-02-28');
  assert.equal(schema.endDate,'2027-03-01');
  assert.equal(schema.location.name,'Example & Hall');
});

test('invalid or reversed dates and missing venue are rejected for CMS saving', () => {
  const event=content.HOMEPAGE_DEFAULT_DOCUMENT.homepage.event;
  assert.ok(content.validateWorkshopEvent({...event,startDate:'2027-02-30'}));
  assert.ok(content.validateWorkshopEvent({...event,endDate:'2027-02-26'}));
  assert.ok(content.validateWorkshopEvent({...event,venueAddress:'  '}));
  assert.equal(content.validateWorkshopEvent(event),'');
});

test('a single date and a cross-year range display without a misleading year', () => {
  const event=content.HOMEPAGE_DEFAULT_DOCUMENT.homepage.event;
  assert.equal(content.formatWorkshopDates({...event,endDate:event.startDate}),'27 February 2027');
  assert.equal(content.formatWorkshopDates({...event,startDate:'2027-12-31',endDate:'2028-01-01'}),'31 December 2027–1 January 2028');
});

test('custom SEO text is preserved and default announcement text follows the event', () => {
  const event=content.HOMEPAGE_DEFAULT_DOCUMENT.homepage.event;
  assert.equal(content.workshopSeo({og_description:'My custom social copy'},event).og_description,'My custom social copy');
  assert.match(content.workshopSeo({og_description:'Stop learning about AI. Start building with it. Mumbai — dates to be announced.'},event).og_description,/27–28 February 2027.*NSCI Club, Mumbai/);
});

test('managed card and FAQ stay synchronized after their display labels are renamed', () => {
  const draft=content.prepareHomepageDocument(content.HOMEPAGE_DEFAULT_DOCUMENT);
  const work=structuredClone(draft);
  const card=work.homepage.details.items[0], faq=work.homepage.faqs.at(-1);
  card.title='Workshop format and venue';
  faq.question='Where is the workshop?';
  work.homepage.event={...work.homepage.event,startDate:'2027-03-06',endDate:'2027-03-07',venueName:'Different Hall'};
  const next=content.prepareHomepageDocument(work);
  assert.equal(next.homepage.details.items[0].title,'Workshop format and venue');
  assert.match(next.homepage.details.items[0].body,/6–7 March 2027.*Different Hall/);
  assert.match(next.homepage.faqs.at(-1).answer,/Different Hall/);
});

test('two-day workshop rejects a one-day or three-day range', () => {
  const event=content.HOMEPAGE_DEFAULT_DOCUMENT.homepage.event;
  assert.ok(content.validateWorkshopEvent({...event,endDate:'2027-02-27'}));
  assert.ok(content.validateWorkshopEvent({...event,endDate:'2027-03-01'}));
});

test('generated social copy refreshes even after dates previously changed',()=>{
  const event=content.HOMEPAGE_DEFAULT_DOCUMENT.homepage.event;
  const next={...event,startDate:'2027-03-06',endDate:'2027-03-07',venueName:'New venue'};
  const newSeo=content.workshopSeo(content.HOMEPAGE_DEFAULT_SEO,next,event);
  assert.match(newSeo.og_description,/6–7 March 2027.*New venue/);
});


test('closing copy uses confirmed details, upgrades legacy text, and respects CMS customizations',()=>{
  const doc=structuredClone(content.HOMEPAGE_DEFAULT_DOCUMENT);
  const expected='Join us on 27–28 February 2027 at NSCI Club, Mumbai.';
  assert.equal(doc.homepage.closing.note,expected);
  assert.equal(doc.homepage.closing.status,'Apply to attend the two-day workshop.');
  doc.homepage.closing.note='You can apply now; a place is not confirmed by applying.';
  doc.homepage.closing.status='We will share the confirmed schedule and next steps separately.';
  const normalized=content.prepareHomepageDocument(doc);
  assert.equal(normalized.homepage.closing.note,expected);
  assert.equal(normalized.homepage.closing.status,'Apply to attend the two-day workshop.');
  assert.notEqual(doc.homepage.closing.note,expected);
  const event=normalized.homepage.event;
  const changed={...event,startDate:'2027-03-06',endDate:'2027-03-07',venueName:'New venue'};
  const closing=content.workshopClosingCopy(normalized.homepage.closing,changed,event);
  assert.equal(closing.note,'Join us on 6–7 March 2027 at New venue.');
  const changedAgain={...changed,startDate:'2027-04-10',endDate:'2027-04-11'};
  assert.equal(content.workshopClosingCopy(closing,changedAgain,changed).note,'Join us on 10–11 April 2027 at New venue.');
  normalized.homepage.closing.note='Custom note';
  normalized.homepage.closing.status='Custom status';
  const custom=content.prepareHomepageDocument(normalized);
  assert.equal(custom.homepage.closing.note,'Custom note');
  assert.equal(custom.homepage.closing.status,'Custom status');
});

test('the legacy CMS draft receives all approved workshop copy upgrades without changing layout or authored text',()=>{
  const legacy=structuredClone(content.HOMEPAGE_DEFAULT_DOCUMENT);
  delete legacy.homepage.event;
  const saved={
  "details": {
    "cta": "Apply for the workshop",
    "intro": "Know what is planned, what you will work on and which arrangements are still being confirmed.",
    "items": [
      {
        "body": "Two-day, in-person workshop in Mumbai. Dates, venue and daily hours are to be confirmed.",
        "title": "Format"
      },
      {
        "body": "Work on a real business problem and aim for a usable AI prototype (MVP), with a practical next-step plan. The exact scope depends on the problem and available resources.",
        "title": "Build focus"
      },
      {
        "body": "Individual versus team-based working arrangements and participant-to-facilitator ratio will be confirmed before the event.",
        "title": "How you build"
      },
      {
        "body": "Device requirements, workshop accounts and any paid AI-tool subscriptions will be clarified before attendance is finalized. Do not purchase subscriptions solely to apply.",
        "title": "What to bring"
      },
      {
        "body": "The workshop fee is ₹25,000 per participant. Payment timing, taxes (if applicable), and travel, accommodation, food and parking arrangements will be clarified before payment. Applying requires no payment.",
        "title": "Fees and logistics"
      },
      {
        "body": "Applications are reviewed. Submission does not guarantee a place; the team will communicate selection, schedule and payment instructions separately.",
        "title": "Application process"
      }
    ],
    "eyebrow": "THE PRACTICAL DETAILS",
    "heading": "Before you apply"
  },
  "faqs": [
    {
      "answer": "Founders, CXOs, business owners, senior professionals and independent professionals who want to use AI on practical business problems.",
      "question": "Who should attend?"
    },
    {
      "answer": "No. Coding experience is not required. The application asks about your current AI familiarity so the team can plan support.",
      "question": "Do I need to know how to code?"
    },
    {
      "answer": "You’ll work toward a practical AI prototype addressing a business workflow. The exact prototype is determined by your problem, usable information and the workshop’s confirmed setup. A production-ready product is not guaranteed.",
      "question": "What will I build?"
    },
    {
      "answer": "You should be able to describe a process or problem you would like to improve. You do not need a finished solution or technical specification.",
      "question": "Do I need a business idea already?"
    },
    {
      "answer": "Examples include spreadsheets, PDFs, emails or CRM workflows. Do not share confidential company data in the application; only use representative information you are permitted to use.",
      "question": "What data or systems can I use?"
    },
    {
      "answer": "Application information is used for workshop review and preparation and is handled as described in our privacy policy. Do not submit passwords, private client data or confidential files. Specific workshop confidentiality arrangements will be communicated before participation.",
      "question": "Is my idea confidential?"
    },
    {
      "answer": "It is a two-day, in-person workshop in Mumbai. Daily hours, individual or group format and the facilitator ratio are pending confirmation.",
      "question": "How much time is required, and will I work alone?"
    },
    {
      "answer": "Equipment and tool requirements are not finalized. Please do not buy subscriptions to apply. Requirements will be shared with selected applicants in advance.",
      "question": "Do I need a laptop or paid AI subscriptions?"
    },
    {
      "answer": "The workshop fee is ₹25,000 per participant. Payment and refund terms, taxes (if applicable), travel, accommodation, meals and parking arrangements will be communicated before payment. This application does not collect payment.",
      "question": "Is there a fee? Are travel and meals included?"
    },
    {
      "answer": "Mumbai, India. Dates, venue and daily hours will be announced. The team reviews applications and contacts applicants with the next steps. Applying does not confirm a place.",
      "question": "When and where? What happens after I apply?"
    }
  ]
};
  legacy.homepage.details=saved.details;
  legacy.homepage.faqs=saved.faqs;
  const before=structuredClone(legacy);
  const updated=content.prepareHomepageDocument(legacy);
  const current=content.HOMEPAGE_DEFAULT_DOCUMENT.homepage;
  assert.deepEqual(updated.homepage.details,current.details);
  assert.deepEqual(updated.homepage.faqs,current.faqs);
  assert.deepEqual(legacy,before);
  assert.deepEqual(updated.homepage.hero,current.hero);
  assert.deepEqual(updated.homepage.transformation,current.transformation);
  assert.equal(updated.homepage.details.items.length,6);
  assert.equal(updated.homepage.faqs.length,10);
  assert.match(updated.homepage.details.items[4].body,/₹25,000.*Applying is free/);
  assert.match(updated.homepage.faqs[5].answer,/privacy policy.*Do not submit passwords/);
  legacy.homepage.details.heading='My workshop heading';
  legacy.homepage.details.items[1].body='My custom build copy';
  legacy.homepage.faqs[2].answer='My custom FAQ answer';
  const custom=content.prepareHomepageDocument(legacy);
  assert.equal(custom.homepage.details.heading,'My workshop heading');
  assert.equal(custom.homepage.details.items[1].body,'My custom build copy');
  assert.equal(custom.homepage.faqs[2].answer,'My custom FAQ answer');
  assert.deepEqual(content.prepareHomepageDocument(updated),updated);
});


test('stored January workshop drafts are rescheduled, including managed copy and public event metadata',()=>{
  const old=structuredClone(content.HOMEPAGE_DEFAULT_DOCUMENT);
  old.homepage.event={startDate:'2027-01-30',endDate:'2027-01-31',venueName:'NSCI Club, Mumbai',venueAddress:'Existing CMS venue address, India'};
  old.homepage.hero.availability='30–31 JAN 2027';
  old.homepage.hero.description='Keep my custom description.';
  old.homepage.closing.note='Join us on 30–31 January 2027 at NSCI Club, Mumbai.';
  old.homepage.details.items[0].body='Two-day, in-person workshop on 30–31 January 2027 at NSCI Club, Mumbai.';
  old.homepage.faqs.at(-1).answer='The workshop is on 30–31 January 2027 at NSCI Club, Mumbai. Apply to attend. Our team will contact you regarding the next steps.';
  const before=structuredClone(old), normalized=content.prepareHomepageDocument(old);
  assert.deepEqual(normalized.homepage.event,{...old.homepage.event,startDate:'2027-02-27',endDate:'2027-02-28'});
  assert.equal(normalized.homepage.hero.availability,'27–28 FEB 2027');
  assert.equal(normalized.homepage.hero.description,'Keep my custom description.');
  assert.equal(normalized.homepage.closing.note,'Join us on 27–28 February 2027 at NSCI Club, Mumbai.');
  assert.equal(normalized.homepage.closing.body,'27–28 February 2027');
  assert.match(normalized.homepage.details.items[0].body,/27–28 February 2027/);
  assert.match(normalized.homepage.faqs.at(-1).answer,/27–28 February 2027/);
  assert.equal(content.workshopEventJsonLd(normalized.homepage.event).startDate,'2027-02-27');
  assert.equal(content.workshopEventJsonLd(normalized.homepage.event).endDate,'2027-02-28');
  assert.equal(content.workshopSeo({og_description:'Stop learning about AI. Start building with it. 30–31 January 2027 · NSCI Club, Mumbai.'},normalized.homepage.event).og_description,'Stop learning about AI. Start building with it. 27–28 February 2027 · NSCI Club, Mumbai.');
  assert.deepEqual(old,before);
  assert.deepEqual(content.prepareHomepageDocument(normalized),normalized);
});

test('an independently scheduled future CMS event remains editable',()=>{
  const doc=structuredClone(content.HOMEPAGE_DEFAULT_DOCUMENT);
  doc.homepage.event={...doc.homepage.event,startDate:'2027-04-10',endDate:'2027-04-11'};
  assert.equal(content.prepareHomepageDocument(doc).homepage.hero.availability,'10–11 APR 2027');
});
