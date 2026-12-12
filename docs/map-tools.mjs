/** Map pins use 0..100 across the unzoomed image. */
// Rift artwork: Riot Games, 2024 render via League of Legends Wiki (FrostFist).
// https://wiki.leagueoflegends.com/en-us/File:Summoner%27s_Rift_map_s14.png
export const MAPS = Object.freeze({
 world: Object.freeze({name:'Weltkarte',src:'./world-map.svg',width:1000,height:500,resetLabel:'Weltübersicht'}),
 rift: Object.freeze({name:'Kluft der Beschwörer',src:'./summoners-rift.webp',width:3840,height:2552,resetLabel:'Kluftübersicht'})
});
export const normalizeMapId = value => value === 'rift' ? 'rift' : 'world';
export const mapDefinition = value => MAPS[normalizeMapId(value)];
export const mapToleranceLimit = value => normalizeMapId(value) === 'rift' ? 100 : 20100;
const finite=v=>v!==null&&v!==undefined&&v!==''&&Number.isFinite(Number(v));
const clamp=(v,low,high)=>Math.min(high,Math.max(low,v));
export function normalizePoint(point){
 if(!point||typeof point!=='object'||!finite(point.x)||!finite(point.y))return null;
 const x=Number(point.x),y=Number(point.y);
 if(x<0||x>100||y<0||y>100)return null;
 return {x:Math.round(x*1000)/1000,y:Math.round(y*1000)/1000};
}
export function encodePoint(point){const p=normalizePoint(point);if(!p)throw Error('Ungültiger Kartenpunkt.');return `@map:${p.x},${p.y}`;}
export function decodePoint(text){const match=/^@map:(\d+(?:\.\d+)?),(\d+(?:\.\d+)?)$/.exec(String(text||''));return match?normalizePoint({x:Number(match[1]),y:Number(match[2])}):null;}
export function worldLatLon(point){const p=normalizePoint(point);return p?{lat:90-1.8*p.y,lon:3.6*p.x-180}:null;}
export const DEFAULT_MAP_VIEW=Object.freeze({zoom:1,x:50,y:50});
export const MAX_MAP_ZOOM=32;
export function normalizeMapView(raw=DEFAULT_MAP_VIEW){
 const zoom=clamp(finite(raw?.zoom)?Number(raw.zoom):1,1,MAX_MAP_ZOOM);
 const edge=50/zoom;
 return {zoom:Math.round(zoom*10000)/10000,x:clamp(finite(raw?.x)?Number(raw.x):50,edge,100-edge),y:clamp(finite(raw?.y)?Number(raw.y):50,edge,100-edge)};
}
/** Percent of the interactive viewport, not pixels of the zoomed image. */
export function mapScreenPosition(point,view=DEFAULT_MAP_VIEW){
 const p=normalizePoint(point);if(!p)return null;const v=normalizeMapView(view);
 return {x:50+(p.x-v.x)*v.zoom,y:50+(p.y-v.y)*v.zoom};
}
export function mapWorldPosition(screenPercent,view=DEFAULT_MAP_VIEW){
 if(!screenPercent||!finite(screenPercent.x)||!finite(screenPercent.y))return null;
 const v=normalizeMapView(view);
 return normalizePoint({x:v.x+(Number(screenPercent.x)-50)/v.zoom,y:v.y+(Number(screenPercent.y)-50)/v.zoom});
}
export function mapZoomAt(view,newZoom,screenPercent={x:50,y:50}){
 const v=normalizeMapView(view);
 const focus=mapWorldPosition(screenPercent,v);
 if(!focus)return v;
 const z=clamp(Number(newZoom)||v.zoom,1,MAX_MAP_ZOOM);
 return normalizeMapView({zoom:z,x:focus.x-(screenPercent.x-50)/z,y:focus.y-(screenPercent.y-50)/z});
}
export function mapPanBy(view,dxPercent,dyPercent){
 const v=normalizeMapView(view);
 return normalizeMapView({zoom:v.zoom,x:v.x-Number(dxPercent)/v.zoom,y:v.y-Number(dyPercent)/v.zoom});
}
export function mapViewCss(view){
 const v=normalizeMapView(view);
 return {left:50-v.x*v.zoom,top:50-v.y*v.zoom,width:100*v.zoom,height:100*v.zoom};
}


/** Spherical great-circle distance in km, independent of zoom or projection.
 * Atlas coordinates x/y span longitude -180..180, latitude +90..-90.
 * Mean Earth radius: 6371 km. This is approximate air-line distance.
 */
export function mapDistanceKm(from,to){
 const a=worldLatLon(from),b=worldLatLon(to);
 if(!a||!b)return null;
 const rad=Math.PI/180,lat1=a.lat*rad,lat2=b.lat*rad;
 const dLat=(b.lat-a.lat)*rad,dLon=(b.lon-a.lon)*rad;
 const hav=Math.sin(dLat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2;
 return 2*6371*Math.asin(Math.sqrt(clamp(hav,0,1)));
}
export function mapDistance(from,to,mapId){
 if(normalizeMapId(mapId)==='world')return mapDistanceKm(from,to);
 const a=normalizePoint(from),b=normalizePoint(to);
 if(!a||!b)return null;
 const {width,height}=MAPS.rift;
 return Math.hypot((a.x-b.x)*width,(a.y-b.y)*height)/Math.hypot(width,height);
}
export function formatMapDistance(value,mapId){
 if(normalizeMapId(mapId)==='world')return formatMapDistanceKm(value);
 if(typeof value!=='number'||!Number.isFinite(value)||value<0)return '';
 return new Intl.NumberFormat('de-DE',{maximumFractionDigits:2}).format(value)+' % der Kartendiagonale';
}
export function formatMapDistanceKm(km){
 if(typeof km!=='number'||!Number.isFinite(km)||km<0)return '';
 return new Intl.NumberFormat('de-DE',{maximumFractionDigits:1}).format(km)+' km';
}
export function formatMapCoordinates(point,mapId){
 if(normalizeMapId(mapId)==='rift'){
  const pos=normalizePoint(point);
  const decimal=new Intl.NumberFormat('de-DE',{maximumFractionDigits:1});
  return pos?`${decimal.format(pos.x)} % von links, ${decimal.format(pos.y)} % von oben`:'';
 }
 const position=worldLatLon(point);
 if(!position)return '';
 const decimal=new Intl.NumberFormat('de-DE',{minimumFractionDigits:2,maximumFractionDigits:3});
 const label=(n,negative,positive)=>decimal.format(Math.abs(n))+'° '+(n<0?negative:positive);
 return label(position.lat,'S','N')+' · '+label(position.lon,'W','O');
}
/** Only published, valid map pins can contribute to public distance rows.
 * Distances are informational: winner and scoring stay entirely with the host.
 */
export function mapAnswerDistances(review,target,mapId){
 if(!normalizePoint(target))return [];
 const field=normalizeMapId(mapId)==='rift'?'distancePercent':'distanceKm';
 const rows=[];
 for(const [id,entry] of Object.entries(review?.entries||{})){
  if(!entry?.revealed)continue;
  const point=decodePoint(entry.value);
  if(!point)continue;
  const distance=mapDistance(point,target,mapId);
  if(distance!==null)rows.push({id,name:String(entry.name||'Spieler').slice(0,28),point,[field]:distance});
 }
 return rows.sort((a,b)=>a[field]-b[field]||a.name.localeCompare(b.name,'de')||a.id.localeCompare(b.id));
}
