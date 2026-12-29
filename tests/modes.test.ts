import { describe, expect, it } from 'vitest';
import { country } from '../src/game/countries.ts';
import { decodeDuel, duelSeries, encodeDuel, type Duel } from '../src/game/duel.ts';
import { recordOutcome, type CountryRecord, type Outcome } from '../src/game/mastery.ts';
import { nextPractice } from '../src/game/practice.ts';
import { addGame, addRound } from '../src/game/progress.ts';
import { createRng } from '../src/game/rng.ts';
import { giveUp, guess, newRound, takeHint } from '../src/game/round.ts';
import { emptySave, parseSave, SAVE_VERSION } from '../src/game/save.ts';
import { nextSurvival, playSurvival, startSurvival, survivalOver } from '../src/game/survival.ts';
import { answerTimeAttack, currentChoices, currentTarget, startTimeAttack, timeAttackScore, timeLeft } from '../src/game/time-attack.ts';
import { CONTINENTS, TIERS } from '../src/game/types.ts';

const run = (steps: [Outcome, number][]) =>
  steps.reduce<CountryRecord | undefined>((r, [outcome, day]) => recordOutcome(r, outcome, day), undefined)!;

describe('mastery', () => {
  it('climbs one level for each right answer', () => {
    expect([1, 2, 3].map((n) => run(Array.from({ length: n }, () => ['right', 1] as [Outcome, number])).level)).toEqual([1, 2, 3]);
  });
  it('needs three different days to reach Mastered', () => {
    expect(run([['right', 1], ['right', 1], ['right', 1], ['right', 1], ['right', 2]]).level).toBe(3);
    expect(run([['right', 1], ['right', 1], ['right', 2], ['right', 3]]).level).toBe(4);
  });
  it('treats an answer with hints as Seen, without lowering a level', () => {
    expect(run([['hinted', 1]]).level).toBe(1);
    expect(run([['hinted', 1], ['hinted', 2]]).level).toBe(1);
    expect(run([['right', 1], ['right', 1], ['right', 1], ['hinted', 2]]).level).toBe(3);
    expect(run([['hinted', 1]]).days).toEqual([]);
  });
  it('drops one level when wrong, never below Seen', () => {
    expect(run([['right', 1], ['right', 1], ['right', 1], ['wrong', 1]]).level).toBe(2);
    expect(run([['wrong', 1]]).level).toBe(1);
    expect(run([['wrong', 1], ['wrong', 1]]).level).toBe(1);
  });
  it('schedules reviews after 1, 3, 7 and 21 days', () => {
    let r = run([['right', 100]]);
    expect(r.due).toBe(101);
    for (const wait of [3, 7, 21, 21]) {
      const day = r.due;
      r = recordOutcome(r, 'right', day);
      expect(r.due - day).toBe(wait);
    }
  });
  it('does not move up a box for repeating before the review is due', () => {
    expect(run([['right', 100], ['right', 100]])).toMatchObject({ box: 1, due: 101 });
  });
  it('goes back to the first box when wrong', () => {
    expect(run([['right', 1], ['right', 2], ['right', 5], ['wrong', 12]])).toMatchObject({ box: 1, due: 13, missed: true });
  });
});

describe('practice', () => {
  const records = {
    FRA: run([['wrong', 10]]), // missed
    ESP: run([['right', 5]]), // due since day 6
    ITA: run([['right', 10]]), // due on day 11
  };
  const pool = ['FRA', 'ESP', 'ITA', 'DEU', 'POL', 'SWE'];
  const next = (recent: string[]) => nextPractice(pool, records, recent, 10, createRng('p'));
  it('puts missed countries first, then due reviews, then new ones', () => {
    expect(next([])).toBe('FRA');
    expect(next(['FRA'])).toBe('ESP');
    expect(['DEU', 'POL', 'SWE']).toContain(next(['FRA', 'ESP']));
    expect(next(['DEU', 'POL', 'SWE', 'FRA'])).toBe('ESP');
    expect(nextPractice(['ITA', 'FRA', 'ESP'], records, ['FRA', 'ESP'], 10, createRng('p'))).toBe('ITA');
  });
  it('works with a pool of one', () => expect(nextPractice(['FRA'], records, ['FRA'], 10, createRng('p'))).toBe('FRA'));
});

describe('Time Attack', () => {
  it('adds two seconds when right and takes three when wrong', () => {
    let game = startTimeAttack('a', 1000);
    expect(timeLeft(game, 1000)).toBe(60_000);
    game = answerTimeAttack(game, currentTarget(game), 1000);
    expect(timeLeft(game, 1000)).toBe(62_000);
    game = answerTimeAttack(game, currentChoices(game).find((id) => id !== currentTarget(game))!, 1000);
    expect(timeLeft(game, 1000)).toBe(59_000);
    expect(timeAttackScore(game)).toBe(1);
  });
  it('ignores answers after the end', () => {
    const game = startTimeAttack('a', 0);
    expect(answerTimeAttack(game, currentTarget(game), 60_000)).toBe(game);
  });
  it('offers four choices including the answer, and keeps them still', () => {
    const game = startTimeAttack('a', 0);
    expect(currentChoices(game)).toContain(currentTarget(game));
    expect(currentChoices(game)).toEqual(currentChoices(game));
  });
});

describe('Survival', () => {
  it('gets harder', () => {
    const { order } = startSurvival('s');
    expect(new Set(order).size).toBe(193);
    const tiers = order.slice(0, 25).map((id) => TIERS.indexOf(country(id).tier));
    expect(tiers).toEqual([...tiers].sort());
    expect(tiers.at(-1)).toBe(3);
  });
  it('ends after three wrong answers', () => {
    let game = startSurvival('s');
    game = nextSurvival(playSurvival(game, guess(game.round, game.round.answer)));
    expect(game).toMatchObject({ score: 1, lives: 3, index: 1 });
    for (let i = 0; i < 3; i++) {
      expect(survivalOver(game)).toBe(false);
      game = nextSurvival(playSurvival(game, giveUp(game.round)));
    }
    expect(survivalOver(game)).toBe(true);
    expect(game).toMatchObject({ score: 1, lives: 0 });
  });
  it('allows one guess for each country', () => {
    const { round } = startSurvival('s');
    expect(guess(round, round.choices!.find((id) => id !== round.answer)!).status).toBe('lost');
  });
});

describe('Duel links', () => {
  const duel: Duel = { seed: 'k3x9', tier: 'Medium', continent: 'Europe', score: 735 };
  it('survive the round trip', () => {
    for (const tier of TIERS) {
      for (const continent of ['World', ...CONTINENTS] as const) {
        const d = { ...duel, tier, continent };
        expect(decodeDuel(encodeDuel(d))).toEqual(d);
      }
    }
  });
  it('reproduce the same rounds', () => {
    const again = decodeDuel(encodeDuel(duel))!;
    expect(duelSeries(again)).toEqual(duelSeries(duel));
    expect(new Set(duelSeries(duel).rounds.map((r) => r.answer)).size).toBe(10);
    expect(duelSeries({ ...duel, seed: 'k3xa' })).not.toEqual(duelSeries(duel));
  });
  it('still give the rounds that version 1 gave when it was published', () => {
    // If these fail, links already sent would break. Restore the old code; do not update the test.
    expect(duelSeries(duel).rounds.map((r) => r.answer).join()).toMatchInlineSnapshot(`"BEL,UKR,CHE,BGR,POL,HUN,AUT,CZE,ROU,CYP"`);
    expect(
      duelSeries({ seed: 'abc', tier: 'Easy', continent: 'World' }).rounds.map((r) => `${r.answer}:${r.choices!.join('/')}`).join(' '),
    ).toMatchInlineSnapshot(`"PRT:CYP/PRT/IRN/BLR CHN:THA/BGD/LKA/CHN GRC:FIN/SUR/EST/GRC NZL:FJI/NZL/CAN/TUV ITA:ITA/ROU/TZA/HUN ISL:PRT/AND/ARM/ISL HRV:UZB/HRV/LVA/MKD BRA:LUX/VEN/BRA/CHL IDN:YEM/IDN/TKM/ARE ARG:ECU/ARG/URY/CHL"`);
  });
  it('work for every continent and level', () => {
    for (const tier of TIERS) {
      for (const continent of CONTINENTS) expect(duelSeries({ seed: 'z', tier, continent }).rounds).toHaveLength(10);
    }
  });
  it('fail safely when altered or malformed', () => {
    const code = encodeDuel(duel);
    for (let i = 0; i < code.length; i++) {
      const altered = code.slice(0, i) + (code[i] === '1' ? '2' : '1') + code.slice(i + 1);
      expect(decodeDuel(altered), altered).toBeUndefined();
    }
    for (const bad of ['', 'x', '1', code + 'x', ` ${code}`, code.toUpperCase(), '1-<img src=x>-00-1-aaaa', '2-abc-00-1-aaaa', '1-abc-99-1-aaaa', '1-abc-00-99999-aaaa', 'constructor', '%00']) {
      expect(decodeDuel(bad), bad).toBeUndefined();
    }
  });
});

describe('progress', () => {
  it('records a finished round once, with the mix-ups', () => {
    const save = emptySave();
    const playing = guess(newRound('ROU'), 'BGR');
    expect(addRound(save, playing, 5)).toBe(save);
    const after = addRound(save, guess(playing, 'ROU'), 5);
    expect(after.countries.ROU).toMatchObject({ right: 1, level: 1 });
    expect(after.confusions).toEqual({ 'BGR-ROU': 1 });
    expect(addRound(after, guess(takeHint(newRound('ROU')), 'ROU'), 6).countries.ROU).toMatchObject({ right: 2, level: 1 });
  });
  it('keeps the best score for each mode', () => {
    const save = [300, 900, 500].reduce((s, score) => addGame(s, 'classic', score), emptySave());
    expect(save.modes.classic).toEqual({ played: 3, best: 900 });
  });
  it('is accepted back by the checker', () => {
    const save = addGame(addRound(emptySave(), giveUp(guess(newRound('ROU'), 'BGR')), 5), 'survival', 4);
    expect(parseSave(JSON.stringify(save))).toEqual({ ok: true, save });
  });
});

describe('moving from version 1', () => {
  it('keeps settings and Daily results, and rebuilds country records from them', () => {
    const old = {
      version: 1,
      settings: { ...emptySave().settings, units: 'mi' },
      daily: {
        1: { guesses: ['FRA'], hints: 0, status: 'lost', startedOn: 1, finishedOn: 1 },
        2: { guesses: [], hints: 1, status: 'playing', startedOn: 2 },
      },
    };
    const result = parseSave(JSON.stringify(old));
    if (!result.ok) throw new Error(result.reason);
    expect(result.save.version).toBe(SAVE_VERSION);
    expect(result.save.settings.units).toBe('mi');
    expect(result.save.daily).toEqual(old.daily);
    expect(Object.values(result.save.countries)).toHaveLength(1);
    expect(Object.values(result.save.countries)[0]).toMatchObject({ wrong: 1, missed: true });
  });
  it('rejects a damaged old file', () => {
    expect(parseSave(JSON.stringify({ version: 1, settings: emptySave().settings, daily: 'x' })).ok).toBe(false);
  });
});
