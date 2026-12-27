import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
vi.mock('./db', () => ({ db: {} }));
import { afterBell, boostFrom } from './battles';
import { AGES, boostPct, DAYS, isAge, isDay } from './boost';
import { playerDayPreview, simulateBattle } from './engine/battle';
import { RULES } from './engine/rules';
import type { EngineBattle, EngineBoost, EngineWeighIn } from './engine/types';
import { addDays } from './time';

const START = '2027-01-04';
const battle: EngineBattle = { format: 'duel', startDate: START, rounds: 1, members: [{ userId: 'm', team: null }, { userId: 'j', team: null }] };
const line = (userId: string, perDay: number): EngineWeighIn[] => Array.from({ length: 10 }, (_, i) => ({ userId, date: addDays(START, i - 3), weight: 90 - perDay * i }));
const weighIns = [...line('m', 0.1), ...line('j', 0.1)];
const fight = (boosts?: EngineBoost[]) => simulateBattle({ battle, weighIns, supers: [], boosts }, addDays(START, 6)).days.map((d) => d.pairings[0]);
const hook = (p: ReturnType<typeof fight>[number], id: 'm' | 'j') => (p.a === id ? p.attacks.a : p.attacks.b).crochet;

describe('coup de pouce : les réponses', () => {
  it('un bonus de 0 à 20 %, jamais une pénalité ; sans réponse, rien', () => {
    expect(boostPct({ age: null, day: null })).toBe(0);
    for (const a of [null, ...AGES.map((x) => x.key)]) for (const d of [null, ...DAYS.map((x) => x.key)]) {
      expect(boostPct({ age: a, day: d })).toBeGreaterThanOrEqual(0);
      expect(boostPct({ age: a, day: d })).toBeLessThanOrEqual(20);
    }
    expect(boostPct({ age: 'de40a59', day: 'assis' })).toBe(15);
  });
  it('refuse une réponse inconnue', () => {
    expect([isAge('toString'), isAge('30'), isDay(null), isDay('assis')]).toEqual([false, false, false, true]);
  });
});

describe('coup de pouce : au combat', () => {
  it('renforce le crochet, et rien d’autre', () => {
    const sans = fight(), avec = fight([{ userId: 'm', from: '2027-01-01', pct: 20 }]);
    avec.forEach((p, i) => {
      expect(hook(p, 'm')).toBeCloseTo(hook(sans[i], 'm') * 1.2, 0);
      expect(hook(p, 'j')).toBe(hook(sans[i], 'j'));
      expect((p.a === 'm' ? p.attacks.a : p.attacks.b).jab).toBe((sans[i].a === 'm' ? sans[i].attacks.a : sans[i].attacks.b).jab);
    });
    expect(hook(avec[3], 'm')).toBeGreaterThan(0);
  });

  it('un changement en cours de battle ne touche pas les combats déjà joués, et le dernier l’emporte', () => {
    const sans = fight(), from = addDays(START, 4);
    const avec = fight([{ userId: 'm', from, pct: 10 }, { userId: 'm', from, pct: 20 }]);
    expect(avec.slice(0, 4)).toEqual(sans.slice(0, 4));
    expect(hook(avec[4], 'm')).toBeCloseTo(hook(sans[4], 'm') * 1.2, 0);
    expect(playerDayPreview({ battle, weighIns, supers: [], boosts: [{ userId: 'm', from, pct: 20 }] }, 'm', from)!.attack.boost).toBe(20);
  });

  it('compte dès le premier combat dont la cloche n’a pas sonné, partout dans le monde', () => {
    const b = { fightTime: '21:00', timezone: 'Europe/Paris' };
    expect(boostFrom(b, new Date('2027-01-05T10:00:00Z'))).toBe('2027-01-05');
    expect(boostFrom(b, new Date('2027-01-05T20:00:00Z'))).toBe('2027-01-06');
    for (const timezone of ['Pacific/Auckland', 'Pacific/Honolulu', 'Indian/Reunion', 'Europe/Paris']) for (let h = 0; h < 48; h++) {
      const at = new Date(Date.UTC(2027, 0, 5, h)), z = { fightTime: '01:00', timezone };
      expect(afterBell(z, boostFrom(z, at), at)).toBe(false);
      expect(afterBell(z, addDays(boostFrom(z, at), -1), at)).toBe(true);
    }
  });

  it('pèse moins qu’un vrai effort : +20 % vaut deux dixièmes de point sur une perte de 1 %', () => {
    expect(RULES.CROCHET_PER_PCT * 0.2).toBeLessThan(RULES.HP * 0.1);
  });
});
