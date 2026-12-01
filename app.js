const seedPlayers = [
  { id: 'messi', name: 'Lionel Messi', country: 'Argentina', flag: '🇦🇷', era: 'Em atividade', votes: 9824, initials: 'LM', color: '#315b73', image: 'https://upload.wikimedia.org/wikipedia/commons/b/b8/Messi_vs_Nigeria_2018.jpg' },
  { id: 'pele', name: 'Pelé', country: 'Brasil', flag: '🇧🇷', era: 'Lenda', votes: 8742, initials: 'P', color: '#847145', image: 'https://upload.wikimedia.org/wikipedia/commons/5/54/Pel%C3%A9_con_brasil_%28cropped%29.jpg' },
  { id: 'cristiano', name: 'Cristiano Ronaldo', country: 'Portugal', flag: '🇵🇹', era: 'Em atividade', votes: 8291, initials: 'CR', color: '#74463e', image: 'https://upload.wikimedia.org/wikipedia/commons/8/8c/Cristiano_Ronaldo_2018.jpg' },
  { id: 'maradona', name: 'Diego Maradona', country: 'Argentina', flag: '🇦🇷', era: 'Lenda', votes: 7015, initials: 'DM', color: '#604b73', image: 'https://upload.wikimedia.org/wikipedia/commons/2/21/Diego_Maradona_2012.jpg' },
  { id: 'ronaldo', name: 'Ronaldo Nazário', country: 'Brasil', flag: '🇧🇷', era: 'Lenda', votes: 6438, initials: 'RN', color: '#4d6249', image: 'https://upload.wikimedia.org/wikipedia/commons/5/5e/Ronaldo_in_2019.jpg' },
  { id: 'zidane', name: 'Zinédine Zidane', country: 'França', flag: '🇫🇷', era: 'Lenda', votes: 5710, initials: 'ZZ', color: '#435c75', image: 'https://upload.wikimedia.org/wikipedia/commons/9/9a/Zinedine_Zidane_by_Tasnim_03.jpg' },
  { id: 'ronaldinho', name: 'Ronaldinho Gaúcho', country: 'Brasil', flag: '🇧🇷', era: 'Lenda', votes: 5081, initials: 'RG', color: '#655b3b', image: 'https://upload.wikimedia.org/wikipedia/commons/2/2f/Ronaldinho_Ga%C3%BAcho_in_2019.jpg' },
  { id: 'cruyff', name: 'Johan Cruyff', country: 'Países Baixos', flag: '🇳🇱', era: 'Lenda', votes: 4367, initials: 'JC', color: '#775347' },
  { id: 'mbappe', name: 'Kylian Mbappé', country: 'França', flag: '🇫🇷', era: 'Em atividade', votes: 3982, initials: 'KM', color: '#475f86', image: 'https://upload.wikimedia.org/wikipedia/commons/a/a8/Kylian_Mbapp%C3%A9_2022.jpg' },
  { id: 'marta', name: 'Marta', country: 'Brasil', flag: '🇧🇷', era: 'Em atividade', votes: 3544, initials: 'M', color: '#74516a', image: 'https://upload.wikimedia.org/wikipedia/commons/8/8f/Marta_Vieira_da_Silva_2019.jpg' }
];

const seedDebates = [
  { text: 'Messi ou Pelé: quem teve o auge mais impressionante?', author: 'BolaDePrata', comments: 248, initials: 'BP' },
  { text: 'O futebol feminino também merece espaço no top 10.', author: 'LiaFut', comments: 186, initials: 'LF' }
];
const storageKeys = { players: 'panteao.players.v1', votes: 'panteao.votes.v1', debates: 'panteao.debates.v1' };
const playerList = document.querySelector('#player-list');
const debateList = document.querySelector('#debate-list');
const toast = document.querySelector('#toast');
let filter = 'all';
let query = '';
let toastTimer;

function readStorage(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : fallback;
  } catch {
    return fallback;
  }
}

function getPlayers() {
  return readStorage(storageKeys.players, seedPlayers);
}

function getVotes() {
  return readStorage(storageKeys.votes, {});
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('visible'), 2300);
}

function renderPlayers() {
  const players = getPlayers();
  const voted = getVotes();
  const sortBy = document.querySelector('#sort-select').value;
  const visible = players.filter((player) => {
    const matchesFilter = filter === 'all' || (filter === 'active' ? player.era === 'Em atividade' : player.era === 'Lenda');
    return matchesFilter && `${player.name} ${player.country}`.toLocaleLowerCase('pt-BR').includes(query);
  });
  visible.sort(sortBy === 'name' ? (a, b) => a.name.localeCompare(b.name, 'pt-BR') : (a, b) => b.votes - a.votes);
  const maxVotes = Math.max(...players.map((player) => player.votes), 1);
  document.querySelector('#player-count').textContent = `${visible.length} ${visible.length === 1 ? 'jogador' : 'jogadores'}`;
  document.querySelector('#empty-state').hidden = visible.length > 0;
  playerList.innerHTML = visible.map((player, index) => `
    <article class="player-row" style="animation-delay:${Math.min(index * 35, 280)}ms">
      <span class="rank-number">${String(index + 1).padStart(2, '0')}</span>
      <div class="player-identity">
        <div class="player-photo" style="--portrait-bg:${player.color}">${player.initials}${player.image ? `<img src="${player.image}" alt="" loading="lazy" onerror="this.remove()">` : ''}</div>
        <div class="player-text"><div class="player-name">${escapeHtml(player.name)}</div><div class="player-detail"><span class="flag">${player.flag || '⚽'}</span>${escapeHtml(player.country)}</div></div>
      </div>
      <span class="player-era">${player.era}</span>
      <div class="vote-metric"><div class="vote-track"><span style="width:${Math.max(4, Math.round(player.votes / maxVotes * 100))}%"></span></div><span class="vote-count">${formatVotes(player.votes)}</span></div>
      <button class="vote-button${voted[player.id] ? ' voted' : ''}" data-vote="${escapeHtml(player.id)}" aria-pressed="${Boolean(voted[player.id])}" aria-label="${voted[player.id] ? 'Remover voto de' : 'Votar em'} ${escapeHtml(player.name)}"><span>${voted[player.id] ? '✓' : '↑'}</span>${voted[player.id] ? 'Votou' : 'Votar'}</button>
    </article>`).join('');
}

function renderDebates() {
  const debates = readStorage(storageKeys.debates, seedDebates);
  debateList.innerHTML = debates.slice(0, 4).map((debate) => `
    <article class="debate-card"><p class="debate-topic">${escapeHtml(debate.text)}</p><div class="debate-meta"><span class="mini-avatar">${escapeHtml(debate.initials || 'FC')}</span><span>${escapeHtml(debate.author || 'Torcedor')}</span><span class="debate-comments">◌ ${debate.comments || 0} comentários</span></div></article>`).join('');
}

function formatVotes(votes) {
  return new Intl.NumberFormat('pt-BR').format(votes);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

playerList.addEventListener('click', (event) => {
  const button = event.target.closest('[data-vote]');
  if (!button) return;
  const playerId = button.dataset.vote;
  const votes = getVotes();
  const players = getPlayers();
  const player = players.find((candidate) => candidate.id === playerId);
  if (!player) return;
  if (votes[playerId]) {
    player.votes = Math.max(0, player.votes - 1);
    delete votes[playerId];
    showToast(`Voto removido de ${player.name}`);
  } else {
    player.votes += 1;
    votes[playerId] = true;
    showToast(`Seu voto em ${player.name} foi registrado`);
  }
  localStorage.setItem(storageKeys.players, JSON.stringify(players));
  localStorage.setItem(storageKeys.votes, JSON.stringify(votes));
  renderPlayers();
});

document.querySelectorAll('.filter-tab').forEach((tab) => tab.addEventListener('click', () => {
  filter = tab.dataset.filter;
  document.querySelectorAll('.filter-tab').forEach((item) => {
    item.classList.toggle('selected', item === tab);
    item.setAttribute('aria-selected', String(item === tab));
  });
  renderPlayers();
}));
document.querySelector('#sort-select').addEventListener('change', renderPlayers);

document.querySelector('#search-toggle').addEventListener('click', () => {
  const existing = document.querySelector('#player-search');
  if (existing) {
    existing.remove();
    query = '';
    renderPlayers();
    return;
  }
  const input = document.createElement('input');
  input.id = 'player-search';
  input.type = 'search';
  input.placeholder = 'Buscar jogador';
  input.setAttribute('aria-label', 'Buscar jogador');
  input.style.cssText = 'position:fixed;z-index:4;right:84px;top:17px;width:min(230px,55vw);height:34px;padding:0 10px;border:1px solid #536443;background:#151d19;color:#f3f4ed;font:11px Manrope,sans-serif';
  document.body.append(input);
  input.addEventListener('input', () => { query = input.value.toLocaleLowerCase('pt-BR'); renderPlayers(); });
  input.addEventListener('keydown', (event) => { if (event.key === 'Escape') document.querySelector('#search-toggle').click(); });
  input.focus();
});

const nominationModal = document.querySelector('#nominate-modal');
document.querySelector('#nominate-open').addEventListener('click', () => nominationModal.showModal());
document.querySelector('#modal-close').addEventListener('click', () => nominationModal.close());
nominationModal.addEventListener('click', (event) => { if (event.target === nominationModal) nominationModal.close(); });
document.querySelector('#nominate-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const name = document.querySelector('#nominee-name').value.trim();
  const country = document.querySelector('#nominee-country').value.trim();
  if (!name || !country) return;
  const players = getPlayers();
  if (players.some((player) => player.name.toLocaleLowerCase('pt-BR') === name.toLocaleLowerCase('pt-BR'))) {
    showToast('Esse jogador já está no ranking');
    return;
  }
  const initials = name.split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase();
  players.push({ id: `fan-${Date.now()}`, name, country, flag: '⚽', era: 'Lenda', votes: 1, initials, color: '#465643' });
  localStorage.setItem(storageKeys.players, JSON.stringify(players));
  nominationModal.close();
  event.target.reset();
  renderPlayers();
  showToast(`${name} entrou no ranking`);
});

document.querySelector('#debate-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const input = document.querySelector('#debate-input');
  const text = input.value.trim();
  if (!text) return;
  const debates = readStorage(storageKeys.debates, seedDebates);
  debates.unshift({ text, author: 'Você', comments: 0, initials: 'JD' });
  localStorage.setItem(storageKeys.debates, JSON.stringify(debates));
  input.value = '';
  renderDebates();
  showToast('Debate publicado');
});

document.querySelector('#profile-button').addEventListener('click', () => showToast('Seu perfil: João, torcedor desde sempre'));
document.querySelectorAll('.club-link').forEach((button) => button.addEventListener('click', () => {
  const country = button.dataset.club;
  query = country.toLocaleLowerCase('pt-BR');
  document.querySelectorAll('.filter-tab').forEach((tab) => {
    tab.classList.toggle('selected', tab.dataset.filter === 'all');
    tab.setAttribute('aria-selected', String(tab.dataset.filter === 'all'));
  });
  filter = 'all';
  renderPlayers();
  document.querySelector('#ranking').scrollIntoView({ behavior: 'smooth' });
}));

window.addEventListener('storage', (event) => {
  if (Object.values(storageKeys).includes(event.key)) {
    renderPlayers();
    renderDebates();
  }
});

renderPlayers();
renderDebates();