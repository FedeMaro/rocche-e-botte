// Memoria locale del browser: setup, nome, torneo in corso.
const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem('rb-' + k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('rb-' + k, JSON.stringify(v)); } catch {} }
};
