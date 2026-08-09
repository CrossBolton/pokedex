const API = 'https://pokeapi.co/api/v2';
const pageSize = 12;
let page = 0;
let total = 0;

const grid = document.querySelector('#pokemon-grid');
const status = document.querySelector('#status');
const form = document.querySelector('#search-form');
const search = document.querySelector('#search');
const prev = document.querySelector('#prev');
const next = document.querySelector('#next');
const pageNumber = document.querySelector('#page-number');
const modal = document.querySelector('#pokemon-modal');
const modalContent = document.querySelector('#modal-content');

const titleCase = value => value.replaceAll('-', ' ').replace(/\b\w/g, char => char.toUpperCase());
const pad = number => String(number).padStart(3, '0');

function cardTemplate(pokemon) {
  const artwork = pokemon.sprites.other?.['official-artwork']?.front_default || pokemon.sprites.front_default;
  return `<button class="pokemon-card" type="button" data-name="${pokemon.name}" aria-label="Ver detalhes de ${titleCase(pokemon.name)}">
    <p class="pokemon-number">Nº ${pad(pokemon.id)}</p>
    <img src="${artwork}" alt="" loading="lazy" />
    <p class="pokemon-name">${titleCase(pokemon.name)}</p>
    <div class="types">${pokemon.types.map(({ type }) => `<span class="type type-${type.name}">${titleCase(type.name)}</span>`).join('')}</div>
  </button>`;
}

async function getPokemon(name) {
  const response = await fetch(`${API}/pokemon/${encodeURIComponent(name.toLowerCase())}`);
  if (!response.ok) throw new Error('Pokémon não encontrado');
  return response.json();
}

async function showList() {
  status.textContent = 'SINTONIZANDO SINAL...';
  grid.innerHTML = '';
  prev.disabled = page === 0;
  next.disabled = true;
  try {
    const listResponse = await fetch(`${API}/pokemon?limit=${pageSize}&offset=${page * pageSize}`);
    if (!listResponse.ok) throw new Error();
    const list = await listResponse.json();
    total = list.count;
    const pokemon = await Promise.all(list.results.map(({ name }) => getPokemon(name)));
    grid.innerHTML = pokemon.map(cardTemplate).join('');
    pageNumber.textContent = `PÁGINA ${page + 1}`;
    status.textContent = `${total} REGISTROS DISPONÍVEIS`;
    next.disabled = (page + 1) * pageSize >= total;
  } catch {
    status.textContent = 'FALHA NO SINAL. TENTE NOVAMENTE.';
  }
}

async function findPokemon(query) {
  if (!query.trim()) return showList();
  status.textContent = 'PROCURANDO NO ARQUIVO...';
  grid.innerHTML = '';
  try {
    const pokemon = await getPokemon(query.trim());
    grid.innerHTML = cardTemplate(pokemon);
    status.textContent = '1 REGISTRO ENCONTRADO';
    prev.disabled = true;
    next.disabled = true;
    pageNumber.textContent = 'RESULTADO';
  } catch {
    status.textContent = 'REGISTRO NÃO ENCONTRADO. TENTE OUTRO NOME OU NÚMERO.';
  }
}

async function showDetail(name) {
  modalContent.innerHTML = '<div class="detail">CARREGANDO DADOS...</div>';
  modal.showModal();
  try {
    const pokemon = await getPokemon(name);
    const artwork = pokemon.sprites.other?.['official-artwork']?.front_default || pokemon.sprites.front_default;
    const cryUrl = pokemon.cries?.latest || pokemon.cries?.legacy;
    modalContent.innerHTML = `<article class="detail">
      <div class="detail-head"><img src="${artwork}" alt="${titleCase(pokemon.name)}" /><div><p class="detail-number">Nº ${pad(pokemon.id)}</p><h2>${titleCase(pokemon.name)}</h2><div class="types">${pokemon.types.map(({ type }) => `<span class="type type-${type.name}">${titleCase(type.name)}</span>`).join('')}</div></div></div>
      <div class="stat-list">${pokemon.stats.map(({ stat, base_stat }) => `<div class="stat"><strong>${titleCase(stat.name)}</strong>${base_stat}</div>`).join('')}<div class="stat"><strong>ALTURA</strong>${pokemon.height / 10} m</div><div class="stat"><strong>PESO</strong>${pokemon.weight / 10} kg</div></div>
      ${cryUrl ? `<button class="cry-button" type="button" data-cry="${cryUrl}">▶ OUVIR GRITO</button>` : '<p class="cry-unavailable">GRITO NÃO DISPONÍVEL NESTE REGISTRO.</p>'}
    </article>`;
  } catch { modalContent.innerHTML = '<div class="detail">ERRO AO CARREGAR DADOS.</div>'; }
}

form.addEventListener('submit', event => { event.preventDefault(); findPokemon(search.value); });
prev.addEventListener('click', () => { page -= 1; showList(); });
next.addEventListener('click', () => { page += 1; showList(); });
grid.addEventListener('click', event => { const card = event.target.closest('.pokemon-card'); if (card) showDetail(card.dataset.name); });
document.querySelector('#close-modal').addEventListener('click', () => modal.close());
modal.addEventListener('click', event => { if (event.target === modal) modal.close(); });
modalContent.addEventListener('click', event => {
  const button = event.target.closest('.cry-button');
  if (!button) return;
  const cry = new Audio(button.dataset.cry);
  cry.play().catch(() => {
    button.textContent = 'ÁUDIO INDISPONÍVEL';
  });
});
showList();
