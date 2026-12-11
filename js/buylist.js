// buylist.js — Phase 1 buy list + the first Rp 60 jt plan, shown in a drawer that only opens
// from the "Buy list" button (index.html #buyBtn). Prices: 2026 estimates in rupiah, mid-range,
// Jabodetabek, installation included where needed. Kept in sync with the Sheet:
// https://claude.ai/artifact/HbZGRTnYGtociFxEf1HHVZ

const BUDGET = 60_000_000;

// The first Rp 60 jt (decided 2026-12-06): what to buy first, at budget picks.
export const FIRST60 = [
  { item: 'Carport canopy', pick: 'Alderon twin wall on galvanised hollow steel, tie rods, no posts', price: 12_000_000 },
  { item: 'Backyard roof, solid part only', pick: 'Spandek pasir on baja ringan + foil insulation + gutter, ~3.7–4.4 × 5 m (~20 m², from the Lantai 2 overhang to the skylight); last 1.2 m left open for the skylight and grille later', price: 8_000_000 },
  { item: 'Curtains: front window + master', pick: 'Custom blackout full coating, ceiling rail + install', price: 5_000_000 },
  { item: 'Master bed', pick: 'Mid-range king mattress + simple platform/divan', price: 8_000_000 },
  { item: 'Refrigerator', pick: '2-door, ~250–300 L', price: 4_500_000 },
  { item: 'Basic kitchen set', pick: 'Minimal oak-top set with sink + 2-burner gas hob', price: 5_500_000 },
  { item: 'Dining table + 4 chairs', pick: 'Simple wood set', price: 3_000_000 },
  { item: 'Washing machine + waterproof socket', pick: 'Top-load 8 kg', price: 3_800_000, added: true },
  { item: 'AC 1 PK, master bedroom', pick: 'Installed', price: 4_500_000, added: true },
  { item: 'King bedding', pick: 'Sheets, pillows, duvet', price: 1_500_000, added: true },
];

// The full Phase 1 list by priority: [item, room, low, high].
export const FULL = [
  { tier: '1 Move-in', note: 'Needed before you live there', items: [
    ['King mattress 180×200, pocket spring', 'Master', 6e6, 10e6],
    ['King bed frame, low oak platform', 'Master', 3e6, 5.5e6],
    ['Built-in sliding wardrobe, 1.87 m + 0.5 m column', 'Master', 10e6, 15e6],
    ['AC 1 PK inverter + installation', 'Master', 5e6, 7e6],
    ['Refrigerator, 2-door ~300 L', 'Kitchen', 4.5e6, 7.5e6],
    ['Minimal kitchen set 1.7 m', 'Kitchen', 4e6, 7e6],
    ['Stainless kitchen sink + faucet', 'Kitchen', 0.8e6, 1.5e6],
    ['2-burner gas hob + regulator + LPG', 'Kitchen', 1e6, 2.5e6],
    ['Front-load washing machine 8 kg', 'Backyard', 4.5e6, 7.5e6],
    ['IP44 socket + ELCB + wiring', 'Backyard', 0.8e6, 1.5e6],
    ['Backyard roof works: concrete slab, walls raised', 'Backyard', 35e6, 50e6],
    ['Skylight: solar polycarbonate 5 × 0.6 m', 'Backyard', 2e6, 3.5e6],
    ['Teralis grille over the void', 'Backyard', 1.5e6, 3e6],
    ['Slot drain + floor fall + waterproofing', 'Backyard', 2e6, 4e6],
    ['Hand-wash utility sink + faucet', 'Backyard', 0.8e6, 1.5e6],
    ['Rolling stainless jemuran 2.5 m', 'Backyard', 0.5e6, 1.2e6],
    ['Curtains, master window', 'Master', 1.2e6, 2.5e6],
    ['Curtains, living front window', 'Living', 1e6, 2e6],
    ['King bedding set', 'Master', 2e6, 3.5e6],
    ['Dining set: table + 4 rattan chairs', 'Backyard', 3e6, 5.5e6],
    ['Water heater', 'Bathroom', 2e6, 3.5e6],
    ['Carport canopy (~5 × 2.5 m)', 'Facade', 10e6, 25e6],
  ] },
  { tier: '2 First month', note: 'Comfort and work', items: [
    ['L-sofa, dark charcoal performance fabric', 'Living', 7e6, 12e6],
    ['Work desk 140×60', 'Ruang Kerja', 2e6, 3.5e6],
    ['Ergonomic office chair', 'Ruang Kerja', 2e6, 4.5e6],
    ['Monitor arm + laptop stand', 'Ruang Kerja', 0.6e6, 1.2e6],
    ['AC ½ PK inverter + installation', 'Ruang Kerja', 4e6, 5.5e6],
    ['Storage cabinet behind the bed, 2.0 m', 'Master', 4e6, 6.5e6],
    ['Gudang 1.5×1.5 m', 'Backyard', 7e6, 11e6],
    ['Gudang shelving + storage bins', 'Backyard', 1.5e6, 3e6],
    ['Under-stair cabinet', 'Kitchen', 3e6, 5e6],
    ['Oak coffee table', 'Living', 1.2e6, 2.5e6],
    ['Round jute rug 220 cm', 'Living', 1.2e6, 2.5e6],
    ['Makeup table + LED mirror + stool', 'Master', 1.8e6, 3.5e6],
    ['Laundry baskets + shelf above the washer', 'Backyard', 0.5e6, 1e6],
    ['Backyard LED ceiling lights ×2', 'Backyard', 0.3e6, 0.6e6],
  ] },
  { tier: '3 Finishing', note: 'Lighting and styling', items: [
    ['Cove ceiling + LED, master', 'Master', 3.5e6, 6e6],
    ['Cove ceiling + LED, Ruang Kerja', 'Ruang Kerja', 3e6, 5e6],
    ['Cove ceiling + LED, living', 'Living', 4e6, 6.5e6],
    ['Opal wall sconces ×2', 'Master', 0.8e6, 1.6e6],
    ['Abstract canvas, master', 'Master', 0.7e6, 1.5e6],
    ['Abstract canvas + botanical print, living', 'Living', 0.9e6, 2e6],
    ['Rattan sideboard 130 cm', 'Living', 2.5e6, 4.5e6],
    ['Floating shelves + LED strips', 'Living', 0.6e6, 1.2e6],
    ['Rattan dome pendant', 'Living', 0.5e6, 1.2e6],
    ['Black arc floor lamp', 'Living', 0.6e6, 1.3e6],
    ['Library cabinet 1.1×1.9 m', 'Ruang Kerja', 3e6, 5.5e6],
    ['Floating LED shelf over the desk', 'Ruang Kerja', 0.5e6, 1e6],
    ['Wooden blinds', 'Ruang Kerja', 0.8e6, 1.6e6],
    ['Desk lamp', 'Ruang Kerja', 0.3e6, 0.7e6],
    ['Rug 230×230', 'Master', 1e6, 2.2e6],
    ['Small rug under the desk chair', 'Ruang Kerja', 0.4e6, 0.8e6],
    ['Snake plants ×2 + pots', 'Backyard', 0.3e6, 0.7e6],
    ['Family photo frames ×4', 'Living', 0.2e6, 0.5e6],
    ['Cushions + throws', 'Living', 0.6e6, 1.5e6],
  ] },
  { tier: '4 Later', note: 'Can wait', items: [
    ['Kamar Tidur 2: bed + mattress', 'Kamar Tidur 2', 4e6, 7e6],
    ['Kamar Tidur 2: wardrobe 1.2 m', 'Kamar Tidur 2', 3e6, 5e6],
    ['AC 1½ PK, living room', 'Living', 6e6, 8e6],
    ['27" monitor + PC (if not owned)', 'Ruang Kerja', 3e6, 12e6],
  ] },
];

// "Rp 11 jt", "Rp 4,5 jt", "Rp 800 rb"
const jt = n => n >= 1e6 ? `${(n / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} jt` : `${Math.round(n / 1e3)} rb`;
const rp = n => `Rp ${jt(n)}`;
const range = (a, b) => `Rp ${jt(a)} – ${jt(b)}`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function renderFirst() {
  const total = FIRST60.reduce((s, r) => s + r.price, 0), left = BUDGET - total;
  const pct = Math.min(100, total / BUDGET * 100);
  return `
    <div class="bl-sum">
      <div><span>Planned</span><b>${rp(total)}</b></div>
      <div><span>Budget</span><b>${rp(BUDGET)}</b></div>
      <div><span>Buffer left</span><b class="${left < 0 ? 'neg' : 'pos'}">${rp(Math.abs(left))}${left < 0 ? ' over' : ''}</b></div>
    </div>
    <div class="bl-bar" role="img" aria-label="${pct.toFixed(0)}% of the budget planned"><i style="width:${pct}%"></i></div>
    <ol class="bl-list">
      ${FIRST60.map(r => `<li><div class="bl-row"><span class="bl-item">${esc(r.item)}${r.added ? ' <em>added</em>' : ''}</span><b>${rp(r.price)}</b></div><div class="bl-pick">${esc(r.pick)}</div></li>`).join('')}
    </ol>
    <p class="bl-note">Waits for later: built-in wardrobe, sofa, work desk and chair, gudang, cove lighting, skylight and grille, Ruang Kerja AC. A light roof is hotter and louder in heavy rain than concrete, so it gets foil insulation; it can be upgraded later.</p>`;
}

function renderFull() {
  let low = 0, high = 0;
  const tiers = FULL.map(t => {
    const l = t.items.reduce((s, r) => s + r[2], 0), h = t.items.reduce((s, r) => s + r[3], 0);
    low += l; high += h;
    return `
      <details class="bl-tier" ${t.tier.startsWith('1') ? 'open' : ''}>
        <summary><span class="bl-tag t${t.tier[0]}">${esc(t.tier)}</span><span class="bl-tnote">${esc(t.note)}</span><b>${range(l, h)}</b></summary>
        <table><tbody>${t.items.map(r => `<tr><td>${esc(r[0])}<small>${esc(r[1])}</small></td><td>${range(r[2], r[3])}</td></tr>`).join('')}</tbody></table>
      </details>`;
  }).join('');
  return `
    <div class="bl-sum"><div><span>Whole Phase 1</span><b>${range(low, high)}</b></div></div>
    ${tiers}
    <p class="bl-note">2026 estimates, mid-range, Jabodetabek, installation included where needed. Excludes what the developer hands over (toilets, basins, doors, basic lights), cookware and delivery. Get real quotes for the custom furniture and the backyard roof.</p>`;
}

export function initBuyList() {
  const btn = document.getElementById('buyBtn'), box = document.getElementById('buylist');
  if (!btn || !box) return;
  const body = box.querySelector('.bl-body'), tabs = box.querySelectorAll('.bl-tabs button');
  let tab = 'first';
  const draw = () => {
    body.innerHTML = tab === 'first' ? renderFirst() : renderFull();
    tabs.forEach(b => b.classList.toggle('on', b.dataset.tab === tab));
  };
  tabs.forEach(b => b.onclick = () => { tab = b.dataset.tab; draw(); });
  const open = () => { draw(); box.hidden = false; btn.setAttribute('aria-expanded', 'true'); };
  const close = () => { box.hidden = true; btn.setAttribute('aria-expanded', 'false'); };
  btn.onclick = () => (box.hidden ? open() : close());
  box.querySelector('.bl-close').onclick = close;
  addEventListener('keydown', e => { if (e.code === 'Escape' && !box.hidden) close(); });
  // keep clicks/scrolls/keys inside the drawer from steering the 3D camera
  ['pointerdown', 'wheel', 'keydown'].forEach(ev => box.addEventListener(ev, e => e.stopPropagation()));
}
