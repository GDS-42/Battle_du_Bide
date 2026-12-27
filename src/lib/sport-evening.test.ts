import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('./db', () => ({ db: {} }));
import { afterBell, sportEvening } from './battles';

const B = { fightTime: '21:00', timezone: 'Europe/Paris', startDate: '2027-01-04', rounds: 1 }; // du 4 au 10 janvier
const at = (iso: string) => new Date(iso);

describe('le combat où frappe une séance de sport', () => {
  it('avant la cloche : le soir même ; après : le lendemain', () => {
    expect(sportEvening(B, { date: '2027-01-05', createdAt: at('2027-01-05T18:00:00Z') })).toBe('2027-01-05');
    expect(sportEvening(B, { date: '2027-01-05', createdAt: at('2027-01-05T20:30:00Z') })).toBe('2027-01-06');
  });

  it('la veille du départ : elle attend le premier combat, quelle que soit l’heure', () => {
    expect(sportEvening(B, { date: '2027-01-03', createdAt: at('2027-01-03T10:00:00Z') })).toBe('2027-01-04');
    expect(sportEvening(B, { date: '2027-01-03', createdAt: at('2027-01-03T21:30:00Z') })).toBe('2027-01-04');
    expect(sportEvening(B, { date: '2027-01-02', createdAt: at('2027-01-02T10:00:00Z') })).toBeNull();
  });

  it('après la toute dernière cloche, il n’y a plus de combat', () => {
    expect(sportEvening(B, { date: '2027-01-10', createdAt: at('2027-01-10T19:00:00Z') })).toBe('2027-01-10');
    expect(sportEvening(B, { date: '2027-01-10', createdAt: at('2027-01-10T20:30:00Z') })).toBeNull();
    expect(sportEvening(B, { date: '2027-01-11', createdAt: at('2027-01-11T08:00:00Z') })).toBeNull();
  });

  it('jamais un combat déjà révélé, même très loin du fuseau de la battle', () => {
    // Joueur à Honolulu, battle à Paris avec une cloche à 1 h du matin.
    const b = { ...B, fightTime: '01:00' };
    for (let h = 0; h < 72; h++) {
      const createdAt = new Date(Date.UTC(2027, 0, 5, h)), date = new Date(createdAt.getTime() - 10 * 3600e3).toISOString().slice(0, 10);
      const d = sportEvening(b, { date, createdAt });
      if (d) expect(afterBell(b, d, createdAt), `${createdAt.toISOString()} → ${d}`).toBe(false);
    }
  });
});
