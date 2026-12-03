(()=>{'use strict';
const video=document.getElementById('liveHlsPlayer');
const host=document.querySelector('#live-broadcast .live-player');
const status=document.getElementById('liveStreamStatus');
if(!video||!host||host.dataset.premiumReady)return;
host.dataset.premiumReady='1';
const source='https://multik-tv-test-stream-yltl.onrender.com/live/multiktv.m3u8';
let hls=null,retryTimer=0,retries=0,qualitySelect=null;
const state=document.createElement('div');state.className='premium-player-top';
state.innerHTML='<span class="premium-player-state"><i></i><span>ПОДКЛЮЧЕНИЕ</span></span>';
host.append(state);
const vignette=document.createElement('div');vignette.className='premium-player-vignette';host.append(vignette);
const error=document.createElement('div');error.className='premium-error';error.innerHTML='<div class="premium-error-card"><div class="error-icon">📡</div><strong>Временно нет сигнала</strong><p>Плеер продолжит попытки подключения. Можно попробовать ещё раз вручную.</p><button type="button">Повторить подключение</button></div>';host.append(error);
const bar=document.createElement('div');bar.className='premium-player-controls';
bar.innerHTML='<button class="pp-main" type="button" aria-label="Воспроизвести" title="Воспроизвести"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></button><div class="pp-volume"><button class="pp-mute" type="button" aria-label="Выключить звук" title="Звук"><svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a3.5 3.5 0 0 0-2-3.16v6.32a3.5 3.5 0 0 0 2-3.16zM14.5 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54z"/></svg></button><input class="pp-volume-range" aria-label="Громкость" type="range" min="0" max="1" step=".05" value=".85"></div><span class="pp-spacer"></span><select class="pp-quality" aria-label="Качество видео"><option value="-1">Авто</option></select><button class="pp-fullscreen" type="button" aria-label="На весь экран" title="На весь экран"><svg viewBox="0 0 24 24"><path d="M4 4h6v2H6v4H4V4zm10 0h6v6h-2V6h-4V4zM4 14h2v4h4v2H4v-6zm14 4v-4h2v6h-6v-2h4z"/></svg></button>';
host.append(bar);
const main=bar.querySelector('.pp-main'),mute=bar.querySelector('.pp-mute'),volume=bar.querySelector('.pp-volume-range'),full=bar.querySelector('.pp-fullscreen');
qualitySelect=bar.querySelector('.pp-quality');
const foot=document.createElement('div');foot.className='premium-player-foot';
foot.innerHTML='<div class="pp-program"><div class="pp-program-mark">▶</div><div class="pp-program-copy"><small>ТЕЛЕВИЗИОННЫЙ КАНАЛ</small><strong>Прямой эфир</strong></div></div><div class="pp-foot-meta">16:9 · HD PLAYER</div>';
const screen=host.closest('.screen');if(screen)screen.append(foot);
function setState(label,kind=''){
 const badge=state.querySelector('.premium-player-state');badge.className='premium-player-state'+(kind?' '+kind:'');badge.querySelector('span').textContent=label;
}
function say(message){if(status)status.textContent=message;}
function syncPlay(){const playing=!video.paused&&!video.ended;main.innerHTML=playing?'<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';main.setAttribute('aria-label',playing?'Пауза':'Воспроизвести');}
function syncMute(){const off=video.muted||video.volume===0;mute.innerHTML=off?'<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9H3zm13.6 0-1.4 1.4 2.1 2.1-2.1 2.1 1.4 1.4 2.1-2.1 2.1 2.1 1.4-1.4-2.1-2.1 2.1-2.1-1.4-1.4-2.1 2.1z"/></svg>':'<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9H3zm13.5 3a3.5 3.5 0 0 0-2-3.16v6.32a3.5 3.5 0 0 0 2-3.16zM14.5 3.23v2.06a7 7 0 0 1 0 13.42v2.06a9 9 0 0 0 0-17.54z"/></svg>';mute.setAttribute('aria-label',off?'Включить звук':'Выключить звук');}
function fillQuality(){if(!hls||!hls.levels)return;const old=qualitySelect.value;qualitySelect.innerHTML='<option value="-1">Авто</option>';hls.levels.forEach((level,i)=>{const o=document.createElement('option');o.value=String(i);o.textContent=level.height?level.height+'p':Math.round((level.bitrate||0)/1000)+' кбит/с';qualitySelect.append(o)});qualitySelect.value=[...qualitySelect.options].some(o=>o.value===old)?old:'-1';qualitySelect.disabled=hls.levels.length<2;}
function destroy(){if(hls){hls.destroy();hls=null}video.pause();video.removeAttribute('src');video.load();}
function scheduleRetry(){clearTimeout(retryTimer);retries++;const wait=Math.min(30000,Math.max(2000,2000*Math.pow(1.7,Math.min(retries-1,5))));setState('ПОВТОРНОЕ ПОДКЛЮЧЕНИЕ','is-error');say('Сигнал недоступен. Повторная попытка через '+Math.round(wait/1000)+' сек.');error.classList.remove('show');retryTimer=setTimeout(connect,wait);}
function connect(){
 clearTimeout(retryTimer);error.classList.remove('show');destroy();setState('ПОДКЛЮЧЕНИЕ');say('Подключаемся к эфирному серверу…');
 if(window.Hls&&Hls.isSupported()){
  hls=new Hls({enableWorker:true,lowLatencyMode:false,liveSyncDurationCount:4,maxLiveSyncPlaybackRate:1.15,manifestLoadingMaxRetry:5,levelLoadingMaxRetry:6,fragLoadingMaxRetry:8,manifestLoadingRetryDelay:1000,levelLoadingRetryDelay:1000,fragLoadingRetryDelay:1000,backBufferLength:30});
  hls.on(Hls.Events.MANIFEST_LOADING,()=>setState('ПОИСК СИГНАЛА'));
  hls.on(Hls.Events.MANIFEST_PARSED,()=>{fillQuality();say('Сигнал найден. Запускаем воспроизведение…');video.play().catch(()=>say('Нажми кнопку воспроизведения для запуска эфира.'))});
  hls.on(Hls.Events.LEVELS_UPDATED,fillQuality);
  hls.on(Hls.Events.FRAG_LOADED,()=>{retries=0;error.classList.remove('show')});
  hls.on(Hls.Events.ERROR,(_,data)=>{if(!data.fatal)return;if(data.type===Hls.ErrorTypes.NETWORK_ERROR){say('Восстанавливаем сетевое соединение…');try{hls.startLoad()}catch(e){scheduleRetry()}}else if(data.type===Hls.ErrorTypes.MEDIA_ERROR){say('Восстанавливаем декодирование видео…');try{hls.recoverMediaError()}catch(e){scheduleRetry()}}else scheduleRetry()});
  hls.loadSource(source);hls.attachMedia(video);
 }else if(video.canPlayType('application/vnd.apple.mpegurl')){video.src=source;video.load();video.play().catch(()=>say('Нажми кнопку воспроизведения для запуска эфира.'))}
 else{setState('ФОРМАТ НЕ ПОДДЕРЖИВАЕТСЯ','is-error');error.classList.add('show');say('Браузер не поддерживает HLS-воспроизведение.');}
}
main.addEventListener('click',()=>{if(video.paused)video.play().catch(()=>{});else video.pause()});
mute.addEventListener('click',()=>{video.muted=!video.muted;if(!video.muted&&video.volume===0)video.volume=.85;volume.value=String(video.volume);syncMute()});
volume.addEventListener('input',()=>{video.volume=Number(volume.value);video.muted=video.volume===0;syncMute()});
qualitySelect.addEventListener('change',()=>{if(hls)hls.currentLevel=Number(qualitySelect.value)});
full.addEventListener('click',()=>{const target=screen||host;if(!document.fullscreenElement){if(target.requestFullscreen)target.requestFullscreen().catch(()=>{});else if(video.webkitEnterFullscreen)video.webkitEnterFullscreen()}else document.exitFullscreen?.()});
error.querySelector('button').addEventListener('click',()=>{retries=0;connect()});
['playing','pause','ended'].forEach(event=>video.addEventListener(event,syncPlay));
video.addEventListener('playing',()=>{retries=0;setState('СИГНАЛ ПОЛУЧЕН','is-playing');say('Видеосигнал поступает. Если нет звука, включи его кнопкой плеера.')});
video.addEventListener('waiting',()=>{setState('ЗАГРУЗКА');say('Получаем следующий фрагмент эфира…')});
video.addEventListener('stalled',()=>{setState('ОЖИДАНИЕ СИГНАЛА','is-error');say('Поток временно задерживается. Плеер пытается восстановить соединение.')});
video.addEventListener('error',()=>{setState('ОШИБКА СИГНАЛА','is-error');say('Не удалось получить видео. Пробуем подключиться снова…');if(!retryTimer)scheduleRetry()});
video.addEventListener('volumechange',syncMute);
syncPlay();syncMute();connect();
})();