import test from 'node:test';
import assert from 'node:assert/strict';
import * as content from '../lib/homepage-content.js';

test('confirmed workshop event is offered in the default CMS document', () => {
  const event=content.HOMEPAGE_DEFAULT_DOCUMENT.homepage.event;
  assert.deepEqual(event,{startDate:'2027-01-30',endDate:'2027-01-31',venueName:'NSCI Club, Mumbai',venueAddress:'National Sports Club of India, Lala Lajpatrai Marg, Worli, Mumbai, Maharashtra 400018, India'});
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
  assert.equal(normalized.homepage.hero.availability,'30–31 JAN 2027');
  assert.equal(normalized.homepage.hero.description,'Custom hero');
  assert.deepEqual(normalized.homepage.hero.source,legacy.homepage.hero.source);
  assert.equal(legacy.homepage.hero.availability,'COMING SOON');
  assert.match(normalized.homepage.details.items[0].body,/30–31 January 2027.*NSCI Club, Mumbai/);
  assert.match(normalized.homepage.faqs.at(-1).answer,/30–31 January 2027.*NSCI Club, Mumbai/);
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
  assert.ok(content.validateWorkshopEvent({...event,endDate:'2027-01-29'}));
  assert.ok(content.validateWorkshopEvent({...event,venueAddress:'  '}));
  assert.equal(content.validateWorkshopEvent(event),'');
});

test('a single date and a cross-year range display without a misleading year', () => {
  const event=content.HOMEPAGE_DEFAULT_DOCUMENT.homepage.event;
  assert.equal(content.formatWorkshopDates({...event,endDate:event.startDate}),'30 January 2027');
  assert.equal(content.formatWorkshopDates({...event,startDate:'2027-12-31',endDate:'2028-01-01'}),'31 December 2027–1 January 2028');
});

test('custom SEO text is preserved and default announcement text follows the event', () => {
  const event=content.HOMEPAGE_DEFAULT_DOCUMENT.homepage.event;
  assert.equal(content.workshopSeo({og_description:'My custom social copy'},event).og_description,'My custom social copy');
  assert.match(content.workshopSeo({og_description:'Stop learning about AI. Start building with it. Mumbai — dates to be announced.'},event).og_description,/30–31 January 2027.*NSCI Club, Mumbai/);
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
  assert.ok(content.validateWorkshopEvent({...event,endDate:'2027-01-30'}));
  assert.ok(content.validateWorkshopEvent({...event,endDate:'2027-02-01'}));
});

test('generated social copy refreshes even after dates previously changed',()=>{
  const event=content.HOMEPAGE_DEFAULT_DOCUMENT.homepage.event;
  const next={...event,startDate:'2027-03-06',endDate:'2027-03-07',venueName:'New venue'};
  const newSeo=content.workshopSeo(content.HOMEPAGE_DEFAULT_SEO,next,event);
  assert.match(newSeo.og_description,/6–7 March 2027.*New venue/);
});


test('closing copy uses confirmed details, upgrades legacy text, and respects CMS customizations',()=>{
  const doc=structuredClone(content.HOMEPAGE_DEFAULT_DOCUMENT);
  const expected='Join us on 30–31 January 2027 at NSCI Club, Mumbai.';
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
