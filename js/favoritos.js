const favoritesStorageKey = 'panteao.favorites.v1';

export function readFavoriteIds() {
  try {
    const stored = localStorage.getItem(favoritesStorageKey);
    if (stored === null) return [];

    const ids = JSON.parse(stored);
    if (!Array.isArray(ids) || !ids.every((id) => typeof id === 'string')) {
      throw new TypeError('O valor salvo precisa ser uma lista de IDs.');
    }

    return [...new Set(ids)];
  } catch (error) {
    console.error('Não foi possível ler os favoritos do LocalStorage.', error);
    throw new Error('Não foi possível ler os favoritos salvos neste navegador.');
  }
}

export function toggleFavoriteId(playerId) {
  if (typeof playerId !== 'string' || playerId.length === 0) {
    throw new TypeError('O ID do jogador é inválido.');
  }

  const favoriteIds = readFavoriteIds();
  const updatedIds = favoriteIds.includes(playerId)
    ? favoriteIds.filter((id) => id !== playerId)
    : [...favoriteIds, playerId];

  try {
    localStorage.setItem(favoritesStorageKey, JSON.stringify(updatedIds));
  } catch (error) {
    console.error('Não foi possível salvar os favoritos no LocalStorage.', error);
    throw new Error('Não foi possível salvar os favoritos neste navegador.');
  }

  return updatedIds;
}
