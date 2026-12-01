/* The displayed count follows the same library refresh that updates the rack. */
(() => {
  const count = byId('brand-count');
  function syncCount() {
    count.textContent = String(dishes.length).padStart(2, '0');
  }
  document.addEventListener('gallery-cards-updated', syncCount);
  syncCount();
  byId('c2-book').addEventListener('click', () => byId('notes-open').click());
})();
