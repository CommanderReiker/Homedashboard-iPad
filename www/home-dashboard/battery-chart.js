import {escapeHTML as escape} from './data.js?v=2.9.0';

/* Adapted from Home_Assistant_Ecoflow, EcoFlow energy chart.
 * Local Home Assistant card. No CDN, libraries, services or control calls.
 * History: authenticated HA REST API; forecast: existing V3 sensor attributes.
 */
const HOUR = 3600000;
const ECOFLOW_CHART_VERSION = '3.8.0';
// Phase tint of the plots. Dark themes need more opacity for
// the same visible strength. Lines carry a halo, so they stay readable on top.
export const PHASE_OPACITY = {light: .45, dark: .6};
export const DEFAULTS = {
  soc_entity: null,
  price_entity: null,
  status_entity: null,
  prices_entity: null,
  assumed_load_entity: null,
  assumed_grid_entity: null,
  actual_load_entity: null,
  profile_entity: null,
  base_load_entity: null,
  morning_load_entity: null,
  evening_load_entity: null,
  load_buffer_entity: null,
  grid_entity: null,
  pv_entity: null,
  battery_entity: null,
  socket_entity: null,
  price_factor: 100,
  history_hours: 24,
};
const ENTITY_OPTIONS = Object.keys(DEFAULTS).filter(key => key.endsWith('_entity'));
const HISTORY_ENTITIES = [
  'soc_entity', 'price_entity', 'status_entity', 'assumed_load_entity', 'actual_load_entity',
  'assumed_grid_entity', 'grid_entity', 'pv_entity', 'battery_entity', 'socket_entity',
];
export const MODES = {
  laden: ['Laden', '#28a768'], entladen: ['Entladen', '#e35764'],
  halten: ['Halten', '#478ce0'], aus: ['Aus', '#64748b'],
  vorlauf: ['Vorlauf', '#c9b20e'], solar: ['Solar', '#f07d1a'],
  warten: ['Warten', '#a78bca'], unbekannt: ['Preise fehlen', '#9ca3af'],
  deaktiviert: ['Deaktiviert', '#858585'],
};
const mode = value => Object.hasOwn(MODES, value) ? MODES[value] : ['Unbekannt', '#9ca3af'];
const numeric = value => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function historyGroup(response, id) {
  if (!id) return [];
  return Array.isArray(response)
    ? response.find(group => Array.isArray(group) && group.some(row => row.entity_id === id)) || []
    : response?.[id] || [];
}

export function historyRows(response, id) {
  return historyGroup(response, id).map(row => ({
    time: Date.parse(row.last_changed || row.last_updated), value: row.state,
  })).filter(row => Number.isFinite(row.time)).sort((a, b) => a.time - b.time);
}

// HA states remain valid until the next state change. Unknown/unavailable
// states deliberately cut the line instead of becoming zero or being bridged.
export function historySegments(rows, start, end, factor = 1, isMode = false) {
  return rows.flatMap((row, index) => {
    const a = Math.max(start, row.time), b = Math.min(end, rows[index + 1]?.time ?? end);
    if (b <= a || (!isMode && !numeric(row.value))) return [];
    if (isMode && !MODES[row.value]) return [];
    return [{start: a, end: b, value: isMode ? row.value : Number(row.value) * factor}];
  });
}

// Retrospective reconstruction from recorded raw state changes, not a meter
// measurement. SOC direction requires two close valid observations. Off-socket
// periods have zero battery house flow even when the SOC integration sleeps.
export function reconstructLoad(history, cfg, start, end) {
  const series = Object.fromEntries(['grid','pv','battery','socket','soc'].map(k=>[k,historyRows(history,cfg[k+'_entity'])]));
  const indexAt = (rows,t) => {
    let a=0,b=rows.length;
    while(a<b) {const m=(a+b)>>1;if(rows[m].time<=t)a=m+1;else b=m;}
    return a-1;
  };
  const at=(k,t)=>series[k][indexAt(series[k],t)];
  const result=[];
  let evUntil=0;
  for(let t=Math.ceil((start-1200000)/30000)*30000;t<end;t+=30000) {
    const grid=at('grid',t),pv=at('pv',t),battery=at('battery',t),socket=at('socket',t);
    if(grid&&numeric(grid.value)&&Number(grid.value)>10000)evUntil=t+1200000;
    if(t<start||t<evUntil||!grid||!numeric(grid.value)||t-grid.time>120000||!pv||!numeric(pv.value))continue;
    let load=null;
    const base=Number(grid.value)+Number(pv.value);
    if(socket?.value==='off'&&t-socket.time>=30000)load=base;
    else if(battery&&numeric(battery.value)&&Number(battery.value)>=0&&Number(battery.value)<=3)load=base;
    else if(socket?.value==='on'&&battery&&numeric(battery.value)&&Number(battery.value)>=0&&t-battery.time<=120000) {
      const i=indexAt(series.soc,t),a=series.soc[i],b=series.soc[i+1];
      if(a&&b&&numeric(a.value)&&numeric(b.value)&&b.time<=end&&b.time-a.time<=180000) {
        const delta=Number(b.value)-Number(a.value);
        if(Math.abs(delta)>=.02&&Math.abs(delta)<5)load=base+(delta>0?-1:1)*Number(battery.value);
      }
    }
    if(load!==null&&load>=0&&load<=8000)result.push({start:t,end:Math.min(end,t+30000),value:load});
  }
  return result;
}

// Time-weighted overlap only. Missing actual/assumed data is not zero and never
// contributes to an error metric. Both inputs are ordered, disjoint segments.
export function compareLoad(actual, assumed) {
  let i=0,j=0,covered=0,absolute=0,signed=0;
  const segments=[];
  while(i<actual.length&&j<assumed.length) {
    const a=actual[i],b=assumed[j],start=Math.max(a.start,b.start),end=Math.min(a.end,b.end);
    if(end>start) {
      const value=a.value-b.value,ms=end-start;
      segments.push({start,end,value,actual:a.value,assumed:b.value});
      covered+=ms;absolute+=Math.abs(value)*ms;signed+=value*ms;
    }
    if(a.end<=b.end)i++;else j++;
  }
  return {segments,hours:covered/HOUR,mae:covered?absolute/covered:null,
    bias:covered?signed/covered:null,delta_kwh:covered?signed/HOUR/1000:null};
}

export function profileReference(states,cfg,start,end,zone) {
  const profile=states[cfg.profile_entity]?.attributes?.profile;
  if(!profile)return [];
  const value=(key,fallback)=>numeric(states[cfg[key]]?.state)?Number(states[cfg[key]].state):fallback;
  const base=value('base_load_entity',140),morning=value('morning_load_entity',350),evening=value('evening_load_entity',500);
  const buffer=clamp(value('load_buffer_entity',10),0,50)/100;
  const formatter=new Intl.DateTimeFormat('en-US',{timeZone:zone,weekday:'short',hour:'2-digit',hourCycle:'h23'});
  const result=[];
  for(let t=start;t<end;) {
    // 15-minute UTC boundaries also handle non-whole-hour zones and DST changes.
    const stop=Math.min(end,(Math.floor(t/900000)+1)*900000);
    const parts=Object.fromEntries(formatter.formatToParts(t).map(p=>[p.type,p.value]));
    const hour=Number(parts.hour),kind=['Sat','Sun'].includes(parts.weekday)?'weekend':'weekday';
    const points=profile[kind+'_w'];
    const watts=points?.length===24&&numeric(points[hour])?Math.max(10,Number(points[hour])):
      hour>=6&&hour<9?Math.max(base,morning):hour>=17&&hour<20?Math.max(base,evening):base;
    result.push({start:t,end:stop,value:watts*(1+buffer)});t=stop;
  }
  return result;
}

export function buildModel(states, history, config, now, historyEnd = now) {
  const cfg = {...DEFAULTS, ...config};
  const start = now - cfg.history_hours * HOUR;
  const details = states[cfg.status_entity]?.attributes?.details || {};
  const cache = states[cfg.prices_entity]?.attributes?.daten || {};
  const stale = !numeric(details.computed_at) || now - details.computed_at * 1000 > 180000;
  const validSpan = s => numeric(s.start) && numeric(s.end) && s.end > s.start;
  const prices = (cache.intervals || []).filter(s => validSpan(s) && numeric(s.price))
    .map(s => ({start: Math.max(now, s.start * 1000), end: Math.min(now + 48 * HOUR, s.end * 1000), value: Number(s.price)}))
    .filter(s => s.end > s.start).sort((a,b) => a.start-b.start);
  const planned = details.version === 3 && !stale ? (details.timeline || []).filter(validSpan) : [];
  const forecast = planned.filter(s => numeric(s.soc_start) && numeric(s.soc_end))
    .map(s => {
      const start = Math.max(now, s.start * 1000), end = Math.min(now + 48 * HOUR, s.end * 1000);
      const at = t => Number(s.soc_start) + (s.soc_end - s.soc_start) * (t/1000 - s.start)/(s.end-s.start);
      return {start, end, from: at(start), to: at(end), mode: s.mode};
    }).filter(s => s.end > s.start);
  const end = Math.max(now + HOUR, ...prices.map(s => s.end), ...forecast.map(s => s.end));
  const historyStop=Math.min(now,historyEnd);
  const recordedLoadRows=historyRows(history,cfg.actual_load_entity);
  const recordedLoad=historySegments(recordedLoadRows,start,historyStop);
  // Once the numeric sensor exists, respect its unavailable states instead of
  // filling those gaps with a different reconstruction algorithm.
  const rawStop=recordedLoadRows.length?Math.min(historyStop,recordedLoadRows[0].time):historyStop;
  const reconstructed=cfg.grid_entity&&cfg.pv_entity?reconstructLoad(history,cfg,start,rawStop):[];
  const actualLoad=[...reconstructed,...recordedLoad];
  const assumedLoad=historySegments(historyRows(history,cfg.assumed_load_entity),start,historyStop);
  const futureLoad=planned.filter(s=>numeric(s.load_w)).map(s=>({start:Math.max(now,s.start*1000),end:Math.min(now+48*HOUR,s.end*1000),value:Number(s.load_w)})).filter(s=>s.end>s.start);
  const actualGrid=historySegments(historyRows(history,cfg.grid_entity),start,historyStop);
  const assumedGrid=historySegments(historyRows(history,cfg.assumed_grid_entity),start,historyStop);
  const futureGrid=planned.filter(s=>numeric(s.grid_w)).map(s=>({start:Math.max(now,s.start*1000),end:Math.min(now+48*HOUR,s.end*1000),value:Number(s.grid_w)})).filter(s=>s.end>s.start);
  const reference=profileReference(states,cfg,start,historyStop,config?.time_zone||'Europe/Berlin');
  return {
    start, end, now, stale, preview: !details.controls_enabled,
    prices, forecast,
    actualLoad, assumedLoad, futureLoad,
    actualGrid, assumedGrid, futureGrid, reference,
    comparison:compareLoad(actualLoad,assumedLoad),gridComparison:compareLoad(actualGrid,assumedGrid),
    historicalPrice: historySegments(historyRows(history, cfg.price_entity), start, historyStop, cfg.price_factor),
    historicalSoc: historySegments(historyRows(history, cfg.soc_entity), start, historyStop),
    historicalModes: historySegments(historyRows(history, cfg.status_entity), start, historyStop, 1, true),
  };
}

export class HomeDashboardBatteryChart extends (globalThis.HTMLElement || class {}) {
  constructor() {
    super();
    this.attachShadow({mode: 'open'});
    this._chart = this.shadowRoot.appendChild(document.createElement('div'));
    this._history = [];
    this._lastFetch = 0;
    this._generation = 0;
  }
  setConfig(config) {
    const settings = {...DEFAULTS, ...config};
    if (![12,24,48].includes(settings.history_hours)) settings.history_hours = 24;
    if (!numeric(settings.price_factor)) throw new Error('price_factor muss eine Zahl sein.');
    for (const key of ENTITY_OPTIONS) {
      if (settings[key] != null && !/^[a-z0-9_]+\.[a-z0-9_]+$/.test(settings[key])) {
        throw new Error(`${key} muss eine Home-Assistant-Entität sein.`);
      }
    }
    this._config = settings;
    this._generation++;
    this._history = [];
    this._historyEnd = undefined;
    this._error = '';
    this._lastFetch = 0;
    this._render();
    this._fetchHistory();
  }
  set hass(hass) {
    const changed = !this._hass || this._hass.themes?.darkMode !== hass.themes?.darkMode
      || this._hass.config?.time_zone !== hass.config?.time_zone || ENTITY_OPTIONS
      .some(k => this._hass.states[this._config?.[k]] !== hass.states[this._config?.[k]]);
    this._hass = hass;
    if (changed) this._render();
    this._fetchHistory();
  }
  connectedCallback() {
    this._observer = new ResizeObserver(() => {
      if(this.clientWidth!==this._observedWidth) {
        this._observedWidth=this.clientWidth;
        this._render();
      }
    });
    this._observer.observe(this);
    this._timer = setInterval(() => {this._render(); this._fetchHistory();}, 60000);
    this._render();
    this._fetchHistory();
  }
  disconnectedCallback() {
    this._observer?.disconnect();
    clearInterval(this._timer);
  }
  getCardSize() { return 16; }
  async _fetchHistory() {
    if (!this.isConnected || !this._hass || !this._config || this._loading || Date.now()-this._lastFetch < 300000) return;
    const ids = [...new Set(HISTORY_ENTITIES.map(key => this._config[key]).filter(Boolean))];
    if (!ids.length) return;
    const generation = this._generation;
    this._loading = true;
    this._lastFetch = Date.now();
    const now = new Date(), start = new Date(now - this._config.history_hours * HOUR - 1200000);
    const query = new URLSearchParams({filter_entity_id: ids.join(','), end_time: now.toISOString(), minimal_response: 'true', no_attributes: 'true'});
    try {
      const history = await this._hass.callApi('GET', `history/period/${start.toISOString()}?${query}`);
      if (generation === this._generation) {this._history = history; this._historyEnd = now.getTime(); this._error = '';}
    } catch (_) {
      if (generation === this._generation) this._error = 'Historie nicht abrufbar. History/Recorder und Zugriffsrechte prüfen.';
    } finally {
      this._loading = false;
      this._render();
      if (generation !== this._generation) this._fetchHistory();
    }
  }
  _render() {
    if (!this.isConnected || !this._hass || !this._config) return;
    if (!ENTITY_OPTIONS.some(key => this._config[key])) {
      this._chart.innerHTML = '<ha-card><div class="card-content">Entitäten für Preis, SOC und Speicherphasen konfigurieren.</div></ha-card>';
      return;
    }
    const model = buildModel(this._hass.states, this._history, {...this._config,time_zone:this._hass.config?.time_zone}, Date.now(), this._historyEnd);
    const zone = this._hass.config?.time_zone || 'Europe/Berlin';
    const format = new Intl.DateTimeFormat('de-DE', {timeZone: zone, day:'2-digit', month:'2-digit', hour:'2-digit', minute:'2-digit'});
    const time = t => format.format(t);
    const dateLabel = new Intl.DateTimeFormat('de-DE', {timeZone:zone, day:'2-digit', month:'2-digit'});
    const hourLabel = new Intl.DateTimeFormat('de-DE', {timeZone:zone, hour:'2-digit', minute:'2-digit'});
    const width = Math.max(300, this.clientWidth - 32), left = 49, right = width - 12;
    const plotHeight = 155, plotGap = 35;
    const priceTop = 50, socTop = priceTop + plotHeight + plotGap, loadTop = socTop + plotHeight + plotGap;
    const plotTops = [priceTop, socTop, loadTop];
    const plotBottom = loadTop + plotHeight, plotAreaHeight = plotBottom - priceTop;
    const x = t => left + (t-model.start)/(model.end-model.start)*(right-left);
    const priceValues = [...model.historicalPrice, ...model.prices].map(s => s.value);
    let low = Math.min(0, ...priceValues), high = Math.max(10, ...priceValues);
    const pad = Math.max(2, (high-low)*.08); low -= pad; high += pad;
    const py = v => priceTop + plotHeight - (v-low)/(high-low)*plotHeight;
    const sy = v => socTop + plotHeight - v/100*plotHeight;
    const network=this._loadView==='grid';
    const actual=network?model.actualGrid:model.actualLoad,assumed=network?model.assumedGrid:model.assumedLoad,future=network?model.futureGrid:model.futureLoad;
    const reference=!network&&this._showReference?model.reference:[];
    const comparison=network?model.gridComparison:model.comparison;
    const loadValues=[...actual,...assumed,...future,...reference].map(s=>s.value);
    const loadMax=Math.max(500,Math.ceil(Math.max(0,...loadValues)/500)*500);
    const loadMin=network?Math.floor(Math.min(0,...loadValues)/500)*500:0;
    const ly = v => plotBottom - (v-loadMin)/(loadMax-loadMin)*plotHeight;
    const signed=(v,digits=0)=>(v>=0?'+':'')+v.toFixed(digits);
    const rect = (s, y, height, color, opacity) => `<rect x="${x(s.start)}" y="${y}" width="${Math.max(0,x(s.end)-x(s.start))}" height="${height}" fill="${color}" opacity="${opacity}"/>`;
    const modes = [...model.historicalModes.map(s => ({...s, mode:s.value})), ...model.forecast];
    const bands = modes.reduce((result, span) => {
      const last = result.at(-1);
      if (last && last.mode === span.mode && last.end === span.start && span.start !== model.now) last.end = span.end;
      else result.push({...span});
      return result;
    }, []);
    // Phase backgrounds: strong enough that neighbouring phases stay distinguishable;
    // a thin card-coloured separator marks every phase change.
    const tint = this._hass.themes?.darkMode ? PHASE_OPACITY.dark : PHASE_OPACITY.light;
    const backgrounds = bands.map(s => plotTops
      .map(top => rect(s, top, plotHeight, mode(s.mode)[1], tint)).join('')).join('');
    // Separators only between phases wide enough to keep their colour visible;
    // a run of one-minute phases would otherwise turn into dark stripes.
    const wide = s => x(s.end) - x(s.start) >= 6;
    const separators = bands.slice(1).filter((s, i) => wide(s) && wide(bands[i]))
      .map(s => `<line x1="${x(s.start)}" x2="${x(s.start)}" y1="${priceTop}" y2="${plotBottom}" class="separator"/>`).join('');
    const stepPath = (spans, y) => {
      let previous;
      return spans.map(s => {
        const join = previous && previous.end === s.start;
        previous = s;
        return `${join?'L':'M'} ${x(s.start)} ${y(s.value)} H ${x(s.end)}`;
      }).join(' ');
    };
    const differenceAreas=[true,false].map(above=>{
      const path=comparison.segments.filter(s=>Math.abs(s.value)>.01&&(s.value>0)===above)
        .map(s=>`M ${x(s.start)} ${ly(s.assumed)} H ${x(s.end)} V ${ly(s.actual)} H ${x(s.start)} Z`).join(' ');
      return path?`<path data-difference="${above?'above':'below'}" d="${path}" fill="${above?'#dc3545':'#0891b2'}" opacity=".22"/>`:'';
    }).join('');
    const forecastPath = model.forecast.map(s => `M ${x(s.start)} ${sy(s.from)} L ${x(s.end)} ${sy(s.to)}`).join(' ');
    const count = width < 550 ? 3 : 6;
    let grid = '';
    for (let i=0;i<=count;i++) {
      const t = model.start+(model.end-model.start)*i/count, xx=x(t);
      grid += `<line x1="${xx}" x2="${xx}" y1="${priceTop}" y2="${plotBottom}" class="grid" clip-path="url(#plots)"/><text x="${xx}" y="${plotBottom+25}" text-anchor="${i===0?'start':i===count?'end':'middle'}"><tspan x="${xx}">${escape(dateLabel.format(t))}</tspan><tspan x="${xx}" dy="13">${escape(hourLabel.format(t))}</tspan></text>`;
    }
    for (let i=0;i<=4;i++) {
      const price=low+(high-low)*i/4, soc=i*25, load=loadMin+(loadMax-loadMin)*i/4;
      grid += `<line x1="${left}" x2="${right}" y1="${py(price)}" y2="${py(price)}" class="grid"/><text x="${left-7}" y="${py(price)+4}" text-anchor="end">${price.toFixed(0)}</text>`;
      grid += `<line x1="${left}" x2="${right}" y1="${sy(soc)}" y2="${sy(soc)}" class="grid"/><text x="${left-7}" y="${sy(soc)+4}" text-anchor="end">${soc}</text>`;
      grid += `<line x1="${left}" x2="${right}" y1="${ly(load)}" y2="${ly(load)}" class="grid"/><text x="${left-7}" y="${ly(load)+4}" text-anchor="end">${load.toFixed(0)}</text>`;
    }
    const nowX = x(model.now);
    const messages = [];
    if (this._error) messages.push(this._error);
    if (!model.historicalPrice.length || !model.historicalSoc.length) messages.push('Historie fehlt teilweise oder wird noch geladen.');
    if (!model.historicalModes.length) messages.push('Noch keine aufgezeichneten Steuerungsphasen.');
    if (!model.prices.length) messages.push('Keine zukünftigen Preise verfügbar.');
    if (model.stale) messages.push('Plan fehlt oder ist veraltet – zukünftige Phasen und SOC ausgeblendet.');
    else if (!model.forecast.length) messages.push('Aktuell kein SOC-/Ablaufplan verfügbar.');
    if(!assumed.length)messages.push(network?'Frühere Netzleistungsannahmen fehlen; Aufzeichnung beginnt mit dem aktualisierten Verbrauchs-Package.':'Frühere Verbrauchsannahmen fehlen. Mit „Profilrückblick“ lässt sich das heutige Stundenprofil nachträglich vergleichen; das ist keine damalige Prognose.');
    if(!actual.length)messages.push('Kein eindeutiger Ist-Hausverbrauch rekonstruierbar. Rohsensoren und Verbrauchs-Package prüfen.');
    if(!network&&this._showReference&&!model.reference.length)messages.push('Profilrückblick nicht verfügbar: Verbrauchsprofil-Sensor prüfen.');
    if(network&&!model.stale&&!model.futureGrid.length)messages.push('Netzleistungsprognose fehlt: aktualisierten Planer übernehmen und nächste Berechnung abwarten.');
    const latestPrice = model.prices.at(-1);
    const currentMode = model.stale ? undefined : this._hass.states[this._config.status_entity]?.state;
    const [phaseLabel, phaseColor] = mode(currentMode);
    this._chart.innerHTML = `<style>
      :host {display:block} ha-card {display:block;padding:20px 16px 14px;box-sizing:border-box;color:var(--primary-text-color,#243042);background:var(--ha-card-background,var(--card-background-color,#fff));border-radius:var(--ha-card-border-radius,12px);border:1px solid var(--divider-color,#ddd)}
      h2 {font-size:20px;font-weight:500;margin:0 0 6px} .sub,.notes {font-size:12px;color:var(--secondary-text-color,#687386);line-height:1.5} .controls {display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:12px 0 4px;font-size:12px}
      .card-heading {display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;gap:12px}
      .current-phase {display:inline-flex;align-items:center;white-space:nowrap;font-size:14px;font-weight:600}
      .current-phase .dot {width:12px;height:12px;margin-right:6px}
      button {cursor:pointer;background:transparent;color:inherit;border:1px solid var(--divider-color,#cbd5e1);border-radius:6px;padding:6px 10px;font:inherit} button[aria-pressed=true] {background:#27639d;color:white;border-color:#27639d}
      svg {display:block;width:100%;height:auto;touch-action:pan-y} text {font:11px sans-serif;fill:var(--secondary-text-color,#687386)} .label {font-size:13px;font-weight:600;fill:var(--primary-text-color,#243042)} .grid {stroke:var(--divider-color,#9aa6b5);stroke-width:.6;opacity:.35} .separator {stroke:var(--ha-card-background,var(--card-background-color,#fff));stroke-width:1.5} .halo path {fill:none;stroke:var(--ha-card-background,var(--card-background-color,#fff));stroke-width:5.5;stroke-linejoin:round;opacity:.9}
      .legend {display:flex;flex-wrap:wrap;gap:5px 14px;margin:4px 0 12px;font-size:12px} .legend span {white-space:nowrap} .dot {display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px} .tip {min-height:42px;padding:8px 10px;margin:4px 0 10px;background:var(--secondary-background-color,#f2f5f9);border-radius:6px;font-size:12px;line-height:1.5} .warning {margin:6px 0;color:var(--warning-color,#a46400);font-size:12px}
      #hit {cursor:crosshair;user-select:none;-webkit-touch-callout:none}
      @media (max-width:500px) and (orientation:portrait){
        :host {-webkit-text-size-adjust:100%}
        ha-card {padding:14px 12px;overflow-wrap:anywhere}
        .card-heading {grid-template-columns:minmax(0,1fr);gap:0;margin-bottom:8px}
        h2 {font-size:18px}
        .controls {font-size:13px;gap:6px}
        button {flex:1;min-height:44px;min-width:44px;padding:6px}
        button[data-refresh] {flex-basis:100%}
        .legend {display:grid;grid-template-columns:repeat(auto-fit,minmax(135px,1fr));gap:8px 10px}
        .legend span {white-space:normal;line-height:1.4}
        text {font-size:12px}
      }
    </style><ha-card>
      <header class="card-heading">
        <h2>Preis, SOC und Speicherphasen</h2>
        <span class="current-phase" title="Aktuelle Steuerungsphase"><i class="dot" style="background:${phaseColor}" aria-hidden="true"></i>${escape(phaseLabel)}</span>
      </header>
      <div class="sub">${this._config.history_hours} h Historie · ${latestPrice ? `Preise bekannt bis ${escape(time(latestPrice.end))}` : 'Zukünftige Preise fehlen'}<br>Rechts von „Jetzt“: ${model.preview?'Vorschau – V3 steuert nicht':'geplanter Ablauf'} · Zeitzone ${escape(zone)}</div>
      <div class="controls">Rückblick ${[12,24,48].map(h=>`<button data-hours="${h}" aria-pressed="${h===this._config.history_hours}">${h} h</button>`).join('')}<button data-refresh>Aktualisieren</button></div>
      <div class="controls"><button data-view="house" aria-pressed="${!network}">Hauslast</button><button data-view="grid" aria-pressed="${network}">Netzleistung</button>${network?'':`<button data-reference aria-pressed="${!!this._showReference}">Profilrückblick</button>`}</div>
      <svg viewBox="0 0 ${width} ${plotBottom+53}" role="img" aria-label="Strompreis, SOC und Leistung auf einer Zeitachse. Die Hintergrundfarben zeigen die Speicherphasen.">
        <defs><clipPath id="plots">${plotTops.map(top => `<rect x="${left}" y="${top}" width="${right-left}" height="${plotHeight}"/>`).join('')}</clipPath></defs>
        <text x="${left}" y="28" class="label">Preis · ct/kWh</text><text x="${left}" y="${socTop-12}" class="label">SOC · %</text><text x="${left}" y="${loadTop-12}" class="label">${network?'Netzleistung · W (+ Bezug / − Einspeisung)':'Hauslast ohne Batterie · W'}</text>
        <g clip-path="url(#plots)">${backgrounds}${separators}${differenceAreas}</g>${grid}<g clip-path="url(#plots)">
          <g class="halo"><path d="${stepPath(model.historicalPrice,py)}"/><path d="${stepPath(model.prices,py)}"/><path d="${stepPath(model.historicalSoc,sy)}"/><path d="${forecastPath}"/><path d="${stepPath(actual,ly)}"/><path d="${stepPath(assumed,ly)}"/><path d="${stepPath(future,ly)}"/></g>
          <path d="${stepPath(model.historicalPrice,py)}" fill="none" stroke="#b37512" stroke-width="2.2"/>
          <path d="${stepPath(model.prices,py)}" fill="none" stroke="#b37512" stroke-width="2.2" stroke-dasharray="6 3"/>
          <path d="${stepPath(model.historicalSoc,sy)}" fill="none" stroke="#237cc4" stroke-width="2.5"/>
          <path d="${forecastPath}" data-series="soc-forecast" fill="none" stroke="#237cc4" stroke-width="2.5" stroke-dasharray="6 4"/>
          <path d="${stepPath(reference,ly)}" data-series="load-reference" fill="none" stroke="var(--primary-text-color,#475569)" stroke-width="1.8" stroke-dasharray="2 5"/>
          <path d="${stepPath(actual,ly)}" data-series="load-actual" fill="none" stroke="#198c72" stroke-width="2"/>
          <path d="${stepPath(assumed,ly)}" data-series="load-assumed" fill="none" stroke="#bd6a26" stroke-width="2"/>
          <path d="${stepPath(future,ly)}" data-series="load-forecast" fill="none" stroke="#bd6a26" stroke-width="2" stroke-dasharray="6 4"/>
        </g>
        <line x1="${nowX}" x2="${nowX}" y1="${priceTop}" y2="${plotBottom}" clip-path="url(#plots)" stroke="var(--primary-text-color,#243042)" stroke-width="1.2" stroke-dasharray="3 3"/><text x="${nowX}" y="14" text-anchor="middle">Jetzt</text>
        <line id="cursor" y1="${priceTop}" y2="${plotBottom}" clip-path="url(#plots)" stroke="var(--primary-text-color,#243042)" visibility="hidden"/>
        <rect x="${left}" y="${priceTop}" width="${right-left}" height="${plotAreaHeight}" fill="transparent" id="hit"/>
      </svg>
      <div class="tip" role="status" aria-live="polite">Diagramm berühren oder mit der Maus überfahren, um Werte und Phase zu sehen.</div>
      <div class="legend"><span><i class="dot" style="background:#198c72"></i>${network?'Netzleistung gemessen':'Ist-Hauslast (rekonstruiert)'}</span><span><i class="dot" style="background:#bd6a26"></i>Damals verwendete Annahme / Prognose</span>${reference.length?'<span>Gepunktet: heutiges Startprofil rückgerechnet</span>':''}</div>
      <div class="notes" data-comparison>${comparison.hours?`Vergangenheit · ${comparison.hours.toFixed(2)} h gemeinsame Daten · mittlere absolute Abweichung ${comparison.mae.toFixed(0)} W · mittlere Abweichung Ist − Annahme ${signed(comparison.bias)} W · Energiedifferenz ${signed(comparison.delta_kwh,3)} kWh.`:'Abweichung zur damaligen Annahme noch nicht bestimmbar: keine gemeinsamen aufgezeichneten Werte.'} Rot: Ist höher, türkis: Ist niedriger als die aufgezeichnete Annahme. Lücken werden nicht bewertet.</div>
      ${reference.length?'<div class="warning">Profilrückblick: heutiges Startprofil und heutige Parameter rückgerechnet. Keine damalige Prognose, kein unabhängiger Prognosetest; nicht in den Abweichungskennzahlen enthalten.</div>':''}
      <div class="legend">${Object.entries(MODES).map(([,v])=>`<span><i class="dot" style="background:${v[1]}"></i>${v[0]}</span>`).join('')}</div>
      <div class="notes">Durchgezogen: aufgezeichneter Preis / SOC. Gestrichelt: bekannter zukünftiger Preis / geschätzter SOC. Farben zeigen Steuerungsentscheidungen und Planung, keine gemessene Stromrichtung. Verbrauch: grün = rekonstruiert, orange = damals angenommener Bedarf bzw. zukünftige Prognose. ${network?'Netz-Istwerte enthalten auch ungeplante Autoladungen.':'Keine sichere Batterierichtung oder erkannte Autoladung: Lücke.'} Vor Installation kann Ist-Verbrauch rückblickend aus Rohsensoren rekonstruiert werden (30-s-Raster); frühere Prognosen werden nicht erfunden. Netzleistung: Haus − PV + Batterieladung − Batterieabgabe. Die Ladezeitreserve kann die mittlere Modell-Ladeleistung unter 1,05 kW senken. Die damalige Hauslastannahme enthält einen Live-Anteil und ist keine unabhängige Vorhersage. Historie wird alle fünf Minuten abgerufen. EcoFlow-Diagrammbasis ${ECOFLOW_CHART_VERSION}.</div>
      ${messages.map(message=>`<div class="warning">${escape(message)}</div>`).join('')}
    </ha-card>`;
    this.shadowRoot.querySelectorAll('[data-hours]').forEach(button => button.onclick = () => {
      this._config.history_hours = Number(button.dataset.hours); this._generation++; this._lastFetch=0;
      this._render(); this._fetchHistory();
    });
    this.shadowRoot.querySelector('[data-refresh]').onclick=()=>{this._lastFetch=0;this._fetchHistory();};
    this.shadowRoot.querySelectorAll('[data-view]').forEach(button=>button.onclick=()=>{this._loadView=button.dataset.view;this._render();});
    const referenceButton=this.shadowRoot.querySelector('[data-reference]');
    if(referenceButton)referenceButton.onclick=()=>{this._showReference=!this._showReference;this._render();};
    const futureSeries=future;
    const svg = this.shadowRoot.querySelector('svg');
    const point = event => {
      const xx=clamp((event.clientX-svg.getBoundingClientRect().left)/svg.getBoundingClientRect().width*width,left,right);
      return {x: xx, time: model.start+(xx-left)/(right-left)*(model.end-model.start)};
    };
    const inspect = event => {
      const {x: xx, time: t} = point(event);
      const future=t>=model.now;
      const find=rows=>rows.find(s=>t>=s.start&&t<s.end);
      const p=find(future?model.prices:model.historicalPrice), soc=find(future?model.forecast:model.historicalSoc);
      const phase=find(future?model.forecast:model.historicalModes);
      const actualValue=find(actual),assumedValue=find(future?futureSeries:assumed),ref=find(reference);
      const delta=actualValue&&assumedValue?actualValue.value-assumedValue.value:null;
      const value=soc?(future?soc.from+(soc.to-soc.from)*(t-soc.start)/(soc.end-soc.start):soc.value):null;
      this.shadowRoot.querySelector('.tip').textContent=`${time(t)} · ${future?'Planung':'Historie'} · Preis: ${p?p.value.toFixed(2)+' ct/kWh':'keine Daten'} · SOC${future?' geschätzt':''}: ${value!==null?value.toFixed(1)+' %':'keine Daten'} · ${phase?mode(future?phase.mode:phase.value)[0]:'Phase unbekannt'} · Ist: ${actualValue?actualValue.value.toFixed(0)+' W':'keine eindeutigen Daten'} · Annahme${future?' (Prognose)':''}: ${assumedValue?assumedValue.value.toFixed(0)+' W':'keine Daten'} · Δ Ist − Annahme: ${delta!==null?signed(delta)+' W':'nicht bestimmbar'}${ref?' · heutige Startprofil-Referenz: '+ref.value.toFixed(0)+' W (rückgerechnet) · Δ Ist − heutige Referenz: '+(actualValue?signed(actualValue.value-ref.value)+' W':'nicht bestimmbar'):''}`;
      const cursor=this.shadowRoot.querySelector('#cursor');cursor.setAttribute('x1',xx);cursor.setAttribute('x2',xx);cursor.setAttribute('visibility','visible');
    };
    const hit = this.shadowRoot.querySelector('#hit');
    hit.addEventListener('pointerdown', inspect);
    hit.addEventListener('pointermove', inspect);
  }
}
if (globalThis.customElements && !customElements.get('home-dashboard-battery-chart')) {
  customElements.define('home-dashboard-battery-chart', HomeDashboardBatteryChart);
  window.customCards = window.customCards || [];
  window.customCards.push({type:'home-dashboard-battery-chart', name:'Home Dashboard Batterie', description:'Historie und V3-Plan für Preise, SOC und Speicherphasen.'});
}
