// Sample data for standalone EDS preview (no bridge).
// In production, data comes dynamically from bridge.toolResult.
const SAMPLE_DATA = [];

// Brand palette from BuildWidgetRequest — empty, so fallback colors are used.
const PALETTE = [];

function getThemedCardBg(palette) {
  if (!palette || !palette[0]) return null;
  let hex = palette[0].replace('#', '');
  if (hex.length === 3) hex = hex[0]+hex[0]+hex[1]+hex[1]+hex[2]+hex[2];
  if (hex.length !== 6) return null;
  let [r, g, b] = [parseInt(hex.slice(0,2),16), parseInt(hex.slice(2,4),16), parseInt(hex.slice(4,6),16)];
  if (isNaN(r) || isNaN(g) || isNaN(b)) return null;
  const lum = (c) => { const s=c/255; return s<=0.03928?s/12.92:Math.pow((s+0.055)/1.055,2.4); };
  const relLum = (r,g,b) => 0.2126*lum(r)+0.7152*lum(g)+0.0722*lum(b);
  if (relLum(r,g,b) <= 0.12) return { bg: `#${hex}`, fg: '#ffffff' };
  let lo=0, hi=1;
  for (let i=0; i<20; i++) {
    const m=(lo+hi)/2;
    if (relLum(Math.round(r*m),Math.round(g*m),Math.round(b*m)) > 0.12) hi=m; else lo=m;
  }
  const dr=Math.round(r*lo), dg=Math.round(g*lo), db=Math.round(b*lo);
  return { bg:`#${dr.toString(16).padStart(2,'0')}${dg.toString(16).padStart(2,'0')}${db.toString(16).padStart(2,'0')}`, fg:'#ffffff' };
}

const theme = getThemedCardBg(PALETTE);

export default async function decorate(block, bridge) {
  let stores;

  if (bridge) {
    bridge.applyHostStyles();
    const isPreview = bridge.hostContext?.preview === true;
    if (isPreview) {
      stores = SAMPLE_DATA;
    } else {
      const _result = await bridge.toolResult;
      const structuredContent = _result?.structuredContent || _result;
      // structuredContent.stores — bare array outputSchema; key derived from actionName "find_store"
      stores = structuredContent?.stores || [];
    }
  } else {
    stores = SAMPLE_DATA;
  }

  block.textContent = '';
  renderStores(block, stores, bridge);

  if (bridge) {
    bridge.reportSize(block.offsetWidth, block.offsetHeight);
    let resizeTimer;
    const ro = new ResizeObserver(() => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => bridge.reportSize(block.offsetWidth, block.offsetHeight), 150);
    });
    ro.observe(block);
  }
}

function renderStores(block, stores, bridge) {
  if (!stores || stores.length === 0) {
    renderEmptyState(block, bridge);
  } else {
    renderStoreCards(block, stores, bridge);
  }
}

function renderEmptyState(block, bridge) {
  const container = document.createElement('div');
  container.className = 'find-store-empty';
  container.style.cssText = `background:${theme?.bg ?? '#1a3a5c'};color:${theme?.fg ?? '#fff'}`;

  const icon = document.createElement('div');
  icon.className = 'pin-icon';
  icon.innerHTML = '<svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>';
  container.appendChild(icon);

  const heading = document.createElement('h2');
  heading.textContent = 'Find a store near you';
  container.appendChild(heading);

  const form = document.createElement('form');
  form.className = 'store-search-form';

  const cityInput = document.createElement('input');
  cityInput.type = 'text';
  cityInput.placeholder = 'Enter city (optional)';
  cityInput.className = 'city-input';
  cityInput.name = 'city';
  form.appendChild(cityInput);

  const countrySelect = document.createElement('select');
  countrySelect.className = 'country-select';
  countrySelect.name = 'country';
  const countries = [
    'United Kingdom',
    'Germany',
    'France',
    'Italy',
    'Netherlands',
    'Austria',
    'Spain',
    'Switzerland',
    'Ireland',
    'Denmark',
    'Sweden'
  ];
  const defaultOption = document.createElement('option');
  defaultOption.value = '';
  defaultOption.textContent = 'Select country';
  countrySelect.appendChild(defaultOption);
  countries.forEach(country => {
    const option = document.createElement('option');
    option.value = country;
    option.textContent = country;
    countrySelect.appendChild(option);
  });
  form.appendChild(countrySelect);

  const searchBtn = document.createElement('button');
  searchBtn.type = 'submit';
  searchBtn.textContent = 'Find Stores';
  searchBtn.className = 'search-btn';
  form.appendChild(searchBtn);

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const city = cityInput.value.trim();
    const country = countrySelect.value;
    if (!country) {
      alert('Please select a country');
      return;
    }
    if (bridge) {
      const message = city
        ? `Find stores in ${city}, ${country}`
        : `Find stores in ${country}`;
      bridge.sendMessage(message);
    }
  });

  container.appendChild(form);
  block.appendChild(container);
}

function renderStoreCards(block, stores, bridge) {
  const wrapper = document.createElement('div');
  wrapper.className = 'store-cards-wrapper';
  wrapper.style.position = 'relative';

  const container = document.createElement('div');
  container.className = 'store-cards';

  stores.slice(0, 4).forEach((store) => {
    const card = document.createElement('div');
    card.className = 'store-card';
    card.style.cssText = `background:${theme?.bg ?? '#1a3a5c'};color:${theme?.fg ?? '#fff'}`;

    const iconCircle = document.createElement('div');
    iconCircle.className = 'store-pin';
    iconCircle.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>';
    card.appendChild(iconCircle);

    const name = document.createElement('div');
    name.className = 'store-name';
    name.textContent = store.name || '';
    card.appendChild(name);

    const address = document.createElement('div');
    address.className = 'store-address';
    address.textContent = store.address || '';
    card.appendChild(address);

    if (store.phone) {
      const phone = document.createElement('div');
      phone.className = 'store-phone';
      phone.textContent = store.phone;
      card.appendChild(phone);
    }

    if (store.hours) {
      const hours = document.createElement('div');
      hours.className = 'store-hours';
      hours.textContent = store.hours;
      card.appendChild(hours);
    }

    container.appendChild(card);
  });

  wrapper.appendChild(container);

  if (stores.length > 2) {
    const fade = document.createElement('div');
    const fadeColor = theme?.bg ?? '#1a3a5c';
    fade.style.cssText = `position:absolute;top:0;right:0;height:100%;width:60px;background:linear-gradient(to right,transparent,${fadeColor}cc);pointer-events:none;border-radius:0 10px 10px 0;`;
    wrapper.appendChild(fade);
  }

  block.appendChild(wrapper);
}