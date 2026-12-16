'use strict';

// Use a muted loop for the background and inline previews.
function start(video) {
  if (!video.isConnected || document.hidden || video.error) return;
  if (video.ended) video.currentTime = 0;
  if (!video.paused) return;
  video.play().catch(() => {}); // Retry on the next gesture if autoplay is blocked.
}
function keepLooping(video) {
  video.defaultMuted = video.muted = true;
  video.autoplay = video.loop = video.playsInline = true;
  video.preload = 'auto';
  for (const event of ['canplay', 'pause', 'ended']) {
    video.addEventListener(event, () => start(video));
  }
  start(video);
}
function startAll() {
  document.querySelectorAll('video:not([controls])').forEach(start);
}
const visible = new IntersectionObserver(entries => {
  for (const {target: video, isIntersecting} of entries) {
    if (!isIntersecting) continue;
    // Autoplay can advance the clip before the visitor first scrolls to it.
    if (video.hasAttribute('data-restart-on-view')) {
      video.currentTime = 0;
      video.removeAttribute('data-restart-on-view');
    }
    start(video);
  }
});
for (const video of document.querySelectorAll('video:not([controls])')) {
  keepLooping(video);
  visible.observe(video);
}
window.addEventListener('pageshow', startAll);
document.addEventListener('visibilitychange', startAll);
document.addEventListener('pointerdown', startAll);
document.addEventListener('keydown', startAll);

const dialog = document.querySelector('dialog');
const player = document.querySelector('#player');
const original = document.querySelector('#original');
const title = document.querySelector('#media-title');

function showMedia(link, startTime = 0) {
  const isVideo = link.hasAttribute('data-video');
  const media = document.createElement(isVideo ? 'video' : 'img');
  const label = link.textContent.trim() || link.querySelector('img').alt;
  title.textContent = label;
  original.href = link.href;
  if (isVideo) {
    media.setAttribute('aria-label', label);
    media.controls = media.playsInline = media.loop = true;
    media.muted = true;
  } else {
    media.alt = label;
  }
  media.src = link.href;
  if (isVideo && startTime > 0) media.currentTime = startTime;
  player.replaceChildren(media);
  dialog.showModal();
  if (isVideo) start(media);
}

for (const preview of document.querySelectorAll('article video')) {
  const links = preview.closest('article').querySelectorAll('a[data-video]');
  const link = [...links].find(link => link.href === preview.src);
  if (link) preview.onclick = () => showMedia(link, preview.hasAttribute('data-continue') ? preview.currentTime : 0);
}
for (const link of document.querySelectorAll('[data-photo],[data-video]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || !dialog.showModal) return;
    event.preventDefault();
    showMedia(link);
  });
}
document.querySelector('#close').onclick = () => dialog.close();
dialog.onclick = e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
};
dialog.onclose = () => {
  if (dialog.open) return;
  player.querySelector('video')?.pause();
  player.replaceChildren();
};


const $ = selector => document.querySelector(selector);
const arm = $('#arm'), x = $('#x'), y = $('#y');

// Equal, 210-unit links. Solve the elbow-up branch from the wrist midpoint.
function pose(){
  const wx = +x.value, wy = 389 - y.value - 70;
  const dx = wx - 403, dy = wy - 313;
  const k = Math.sqrt(210 ** 2 / (dx*dx + dy*dy) - .25);
  const ex = 403 + dx/2 - k*dy, ey = 313 + dy/2 + k*dx;
  function link(id, ax, ay, bx, by){
    const degrees = Math.atan2(by-ay,bx-ax)*180/Math.PI;
    $(id).setAttribute('transform','translate('+ax+' '+ay+') rotate('+degrees+')');
  }
  link('#upper',403,313,ex,ey);
  link('#lower',ex,ey,wx,wy);
  $('#elbow').setAttribute('transform','translate('+ex+' '+ey+')');
  $('#hand').setAttribute('transform','translate('+wx+' '+wy+')');
  $('#coords').textContent='X '+x.value+'  /  Y '+y.value;
}
function move(event){
  const p = new DOMPoint(event.clientX,event.clientY).matrixTransform(arm.getScreenCTM().inverse());
  x.value=Math.round(p.x);
  y.value=Math.round(389-p.y);
  pose();
}
arm.onpointerdown=e=>{arm.setPointerCapture(e.pointerId);move(e)};
arm.onpointermove=e=>{if(arm.hasPointerCapture(e.pointerId))move(e)};
x.oninput=y.oninput=pose;
$('#reset').onclick=()=>{x.value=x.defaultValue;y.value=y.defaultValue;pose()};
pose();



const cap = document.querySelector('#graduation video');
cap.defaultPlaybackRate = cap.playbackRate = 0.125;
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const reveal = new IntersectionObserver(([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    cap.play().catch(() => {});
  }, {threshold: 0.25});
  reveal.observe(cap);
}
