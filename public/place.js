// 选地点：搜地名、点地图或用当前位置。地图和搜索来自 OpenStreetMap，用到时才加载。
let mapNow=null,leafletReady;
const loadLeaflet=()=>leafletReady||=new Promise((ok,no)=>{
  const c=document.createElement('link');c.rel='stylesheet';c.href='vendor/leaflet.css';document.head.append(c);
  const s=document.createElement('script');s.src='vendor/leaflet.js';s.onload=ok;s.onerror=()=>{leafletReady=null;no()};document.head.append(s)});
const placeHTML=()=>`<div class="find"><input id="find" type="search" enterkeyhint="search" autocomplete="off" maxlength="80" aria-label="${T('搜地点','Search for a place')}" placeholder="${T('搜地点，例如：鱼尾狮公园','Search, e.g. Merlion Park')}"><button type="button" class="btn" id="find-go">${T('搜索','Search')}</button></div><div id="found" class="sum" role="group" aria-label="${T('搜索结果','Search results')}"></div><div id="map-box" aria-label="${T('地图，点一下选位置','Map. Tap to choose a spot')}"></div><div class="row where"><button type="button" class="btn ghost" id="mine">${T('用我现在的位置','Use my location')}</button><a class="link" id="map" target="_blank" rel="noopener noreferrer" hidden>${T('在 Google 地图核对','Check in Google Maps')}</a></div>`;
// onPick([纬度, 经度]) 在点地图时调用
async function mountMap(spot,onPick){
  mapNow?.remove();mapNow=null;const box=$('map-box');if(!box)return;
  try{await loadLeaflet()}catch{box.textContent=T('地图加载不出来，可以用搜索或当前位置','The map won\'t load. You can use search or your current location');return}
  if(!box.isConnected)return;
  const m=mapNow=L.map(box,{attributionControl:true}),home=/Singapore/.test(Intl.DateTimeFormat().resolvedOptions().timeZone);
  m.attributionControl.setPrefix(false);
  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,referrerPolicy:'origin',attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(m);
  m.setView(home?[1.3521,103.8198]:[25,60],home?11:1);m.on('click',e=>{const p=e.latlng.wrap();onPick([p.lat,p.lng])});
  showSpot(spot,true);
}
function showSpot(spot,move){
  const m=mapNow,p=Core.geo(spot);if(!m)return;
  if(!p){m.pin?.remove();m.pin=null;return}
  if(m.pin)m.pin.setLatLng(p);else m.pin=L.marker(p,{interactive:false,keyboard:false,icon:L.divIcon({className:'pin',html:`<img alt="" src="${icon('place')}">`,iconSize:[52,52],iconAnchor:[26,48]})}).addTo(m);
  if(move)m.setView(p,Math.max(m.getZoom(),16));
}
async function searchPlace(q){
  const u=new URL('https://nominatim.openstreetmap.org/search');u.search=new URLSearchParams({format:'jsonv2',limit:5,'accept-language':T('zh-CN,zh,en','en'),q});
  if(mapNow?.getZoom()>8){const b=mapNow.getBounds();u.searchParams.set('viewbox',[b.getWest(),b.getNorth(),b.getEast(),b.getSouth()].map(x=>x.toFixed(4)).join())}
  const r=await fetch(u,{referrerPolicy:'origin'});if(!r.ok)throw 0;
  return(await r.json()).map(x=>({name:x.name||x.display_name.split(',')[0],full:x.display_name,lat:+x.lat,lng:+x.lon})).filter(x=>Number.isFinite(x.lat)&&Number.isFinite(x.lng));
}
