import RegistrationCheckoutV3 from './RegistrationCheckoutV3';
import { createPageMetadata } from '../../lib/seo';
import { getPublishedHomepage } from '../../lib/published-homepage';
import { formatWorkshopDates } from '../../lib/homepage-content';

const title='Attendee application | weareailabs';
export const dynamic='force-dynamic';
export async function generateMetadata(){
  const {document}=await getPublishedHomepage();
  const event=document.homepage.event;
  const description=`Apply to attend the weareailabs workshop on ${formatWorkshopDates(event)} at ${event.venueName}. No payment is taken with your application.`;
  return createPageMetadata({title,description,path:'/register',defaultImage:{src:'/brand/weareailabs-home.webp',alt:'weareailabs'},indexable:false,follow:false});
}
export default async function RegisterPage(){
  const {document}=await getPublishedHomepage();
  return <RegistrationCheckoutV3 event={document.homepage.event}/>;
}
