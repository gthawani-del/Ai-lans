import { cache } from 'react';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './supabase-browser';
import { HOMEPAGE_DEFAULT_SEO, prepareHomepageDocument, workshopSeo } from './homepage-content';

export const getPublishedHomepage=cache(async function getPublishedHomepage(){
  let published=null;
  try{
    const supabase=createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{auth:{persistSession:false,autoRefreshToken:false},global:{fetch:(input,init={})=>fetch(input,{...init,cache:'no-store'})}});
    const {data,error}=await supabase.rpc('cms_public_get_homepage');
    if(!error)published=data;
  }catch{}
  const document=prepareHomepageDocument(published?.document);
  return {document,seo:workshopSeo(published?.seo||HOMEPAGE_DEFAULT_SEO,document.homepage.event)};
});
