export const DEFAULT_WORKSHOP_EVENT = Object.freeze({
  startDate: '2027-02-27',
  endDate: '2027-02-28',
  venueName: 'NSCI Club, Mumbai',
  venueAddress: 'National Sports Club of India, Lala Lajpatrai Marg, Worli, Mumbai, Maharashtra 400018, India',
});

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0,10) === value;
}

export function validateWorkshopEvent(event) {
  if (!validDate(event?.startDate) || !validDate(event?.endDate)) return 'Enter valid event start and end dates.';
  if (event.endDate < event.startDate) return 'The event end date must be on or after the start date.';
  if (Date.parse(event.endDate+'T00:00:00Z')-Date.parse(event.startDate+'T00:00:00Z')!==86400000) return 'Choose two consecutive workshop dates.';
  if (typeof event.venueName !== 'string' || !event.venueName.trim() || event.venueName.trim().length > 120) return 'Enter a venue name (up to 120 characters).';
  if (typeof event.venueAddress !== 'string' || !event.venueAddress.trim() || event.venueAddress.trim().length > 350) return 'Enter a venue address (up to 350 characters).';
  return '';
}

export function resolveWorkshopEvent(event) {
  if (validateWorkshopEvent(event)) return {...DEFAULT_WORKSHOP_EVENT};
  // Older CMS drafts can still contain the previously announced date pair.
  // Retain their venue and other authored content, and preserve future CMS edits.
  const rescheduled=event.startDate==='2027-01-30'&&event.endDate==='2027-01-31';
  return {
    startDate:rescheduled?DEFAULT_WORKSHOP_EVENT.startDate:event.startDate, endDate:rescheduled?DEFAULT_WORKSHOP_EVENT.endDate:event.endDate,
    venueName:event.venueName.trim(), venueAddress:event.venueAddress.trim(),
  };
}

export function formatWorkshopDates(input, compact=false) {
  const event=validDate(input?.startDate)&&validDate(input?.endDate)&&input.startDate<=input.endDate?input:DEFAULT_WORKSHOP_EVENT;
  const from=new Date(event.startDate+'T00:00:00Z'), to=new Date(event.endDate+'T00:00:00Z');
  const month=date=>date.toLocaleString('en-IN',{month:compact?'short':'long',timeZone:'UTC'});
  const day=date=>date.getUTCDate();
  const year=date=>date.getUTCFullYear();
  const full=date=>`${day(date)} ${month(date)} ${year(date)}`;
  let label;
  if(event.startDate===event.endDate) label=full(from);
  else if(year(from)!==year(to)) label=`${full(from)}–${full(to)}`;
  else if(from.getUTCMonth()!==to.getUTCMonth()) label=`${day(from)} ${month(from)}–${full(to)}`;
  else label=`${day(from)}–${full(to)}`;
  return compact?label.toUpperCase():label;
}

// Update the old explicit announcement in existing CMS copy without replacing
// the surrounding text or interfering with independently scheduled events.
export function refreshFormerWorkshopDates(value,event) {
  if (typeof value!=='string') return value;
  return value
    .replace(/\b30\s*[-–—]\s*31\s+January\s+2027\b/gi,match=>match===match.toUpperCase()?formatWorkshopDates(event).toUpperCase():formatWorkshopDates(event))
    .replace(/\b30\s*[-–—]\s*31\s+Jan\.?\s+2027\b/gi,()=>formatWorkshopDates(event,true));
}

export function workshopMapUrls(input) {
  const event=resolveWorkshopEvent(input);
  const destination=encodeURIComponent(`${event.venueName}, ${event.venueAddress}`);
  return {
    embed:`https://maps.google.com/maps?q=${destination}&z=15&output=embed`,
    directions:`https://www.google.com/maps/dir/?api=1&destination=${destination}`,
  };
}

export function workshopEventJsonLd(input) {
  const event=resolveWorkshopEvent(input);
  return {
    '@type':'Event','@id':'https://weareailabs.com/#workshop',name:'weareailabs AI business workshop',
    startDate:event.startDate,endDate:event.endDate,
    eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',
    eventStatus:'https://schema.org/EventScheduled',
    location:{'@type':'Place',name:event.venueName,address:event.venueAddress},
    organizer:{'@id':'https://weareailabs.com/#organization'},
    url:'https://weareailabs.com/#early',
    description:'Two-day, in-person AI business workshop for founders, CXOs and business leaders.',
  };
}

export const WORKSHOP_FORMAT_TITLE='Format';
export const WORKSHOP_FAQ_QUESTION='When and where? What happens after I apply?';

export function workshopFormatCopy(event) {
  return `Two-day, in-person workshop on ${formatWorkshopDates(event)} at ${event.venueName}.`;
}
export function workshopFaqCopy(event) {
  return `The workshop is on ${formatWorkshopDates(event)} at ${event.venueName}. Apply to attend. Our team will contact you regarding the next steps.`;
}

export function workshopSeo(seo,event,previousEvent=event) {
  const prefix='Stop learning about AI. Start building with it. ';
  const generated=`${prefix}${formatWorkshopDates(event)} · ${event.venueName}.`;
  // Preserve authored social copy; refresh the built-in announcement (including
  // older default text). Event fields are the single source for generated copy.
  const previous=resolveWorkshopEvent(previousEvent);
  const previousGenerated=`${prefix}${formatWorkshopDates(previous)} · ${previous.venueName}.`;
  const result={...seo};
  if (!seo?.og_description || seo.og_description===prefix+'Mumbai — dates to be announced.' || seo.og_description===previousGenerated) result.og_description=generated;
  for(const key of ['seo_title','meta_description','og_title','og_description']) {
    if(typeof result[key]==='string') result[key]=refreshFormerWorkshopDates(result[key],event);
  }
  return result;
}
