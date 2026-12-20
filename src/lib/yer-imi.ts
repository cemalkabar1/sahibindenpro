import { topluGovde } from './toplu'

export const SITE = process.env.NEXT_PUBLIC_SITE || 'https://sahibindenpro.vercel.app'
export const KOD_ADRESI = `${SITE}/api/kod`
export const ISARET = '__sbProYerImi'
export const YER_IMI_ADI = '+sahibindenPro'

/** Yer imi: basınca güncel kodu siteden alır; alınamazsa içine gömülü kopya çalışır. */
export const yerImi = () =>
  `javascript:(function(){window.${ISARET}=0;var g=function(){${topluGovde()}};var y=function(){if(!window.${ISARET})g();};try{fetch(${JSON.stringify(KOD_ADRESI)}+'?s='+Date.now(),{cache:'no-store',credentials:'omit'}).then(function(r){if(!r.ok)throw 0;return r.text();}).then(function(k){window.${ISARET}=0;try{(0,eval)(k);}catch(e){y();}},function(){g();});}catch(e){g();}})();void 0`
