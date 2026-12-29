import { useState } from 'react';
import { COUNTRIES } from '../game/countries.ts';
import { calendarDay } from '../game/daily.ts';
import { LEVELS } from '../game/mastery.ts';
import { nextPractice } from '../game/practice.ts';
import { createRng } from '../game/rng.ts';
import { newRound, type Round } from '../game/round.ts';
import { pickChoices, type ContinentChoice } from '../game/rounds.ts';
import { twistById } from '../game/twists.ts';
import { recordGame, recordRound } from '../state/record.ts';
import { newSeed } from '../state/seed.ts';
import { getSave, useSave } from '../state/store.ts';
import { Button, Options } from '../ui/controls.tsx';
import { RoundPlayer } from '../ui/RoundPlayer.tsx';
import { Screen } from '../ui/Screen.tsx';
import { PlaceOptions, TwistOptions } from '../ui/setup.tsx';

type Style = 'choices' | 'type';

export default function Practice() {
  const { countries } = useSave();
  const [style, setStyle] = useState<Style>('choices');
  const [continent, setContinent] = useState<ContinentChoice>('World');
  const [twistId, setTwist] = useState('none');
  const twist = twistById(twistId);
  const [round, setRound] = useState<Round>();
  const [seen, setSeen] = useState<string[]>([]);

  const today = calendarDay(new Date());
  const inPlace = COUNTRIES.filter((c) => continent === 'World' || c.continent === continent);
  const suited = twist ? inPlace.filter(twist.suits) : inPlace;
  // Oceania has one country that suits Neighbours; practise the whole world instead.
  const pool = (suited.length >= 5 ? suited : COUNTRIES.filter((c) => !twist || twist.suits(c))).map((c) => c.id);
  const waiting = pool.filter((id) => countries[id] && (countries[id].missed || countries[id].due <= today)).length;

  const next = (recent: string[]) => {
    const rng = createRng(newSeed());
    const id = nextPractice(pool, getSave().countries, recent, today, rng);
    setSeen([...recent, id]);
    setRound(newRound(id, style === 'choices' || twistId === 'impostor' ? pickChoices(id, rng) : undefined));
  };

  if (!round) {
    return (
      <Screen title="Practice">
        <p className="mb-4">
          No score, no clock. Countries you missed come first, then reviews that are due after 1, 3, 7 and 21 days.
        </p>
        <div className="space-y-5">
          <Button
            className="min-h-14 w-full text-lg"
            onClick={() => {
              recordGame('practice', 0);
              next([]);
            }}
          >
            Start
          </Button>
          <p className="font-medium" data-testid="waiting">
            {waiting === 0 ? 'No reviews are waiting, so you will get new countries.' : `${waiting} ${waiting === 1 ? 'country is' : 'countries are'} waiting for review.`}
          </p>
          <Options
            legend="Answer by"
            value={style}
            onChange={setStyle}
            options={[
              { value: 'choices', label: 'Four choices' },
              { value: 'type', label: 'Typing' },
            ]}
          />
          <TwistOptions value={twistId} onChange={setTwist} bonus={false} />
          <PlaceOptions value={continent} onChange={setContinent} />
        </div>
      </Screen>
    );
  }

  const record = countries[round.answer];
  return (
    <Screen
      title="Practice"
      fixed
      wide
      onBack={() => {
        setRound(undefined);
        setSeen([]);
      }}
      aside={<p className="text-muted">{seen.length} seen</p>}
    >
      <RoundPlayer
        key={seen.length}
        round={round}
        {...(twist ? { twist: twist.id, seed: `${round.answer}:${seen.length}` } : {})}
        onChange={(after) => {
          recordRound(after, twist?.id);
          setRound(after);
        }}
        result={
          record && (
            <p className="shrink-0 text-right text-sm text-muted">
              <span className="block font-display text-lg text-ink">{LEVELS[record.level]}</span>
              again in {record.due - today} {record.due - today === 1 ? 'day' : 'days'}
            </p>
          )
        }
        next={
          <>
            <Button onClick={() => next(seen)}>Next country</Button>
            <Button variant="secondary" className="max-w-28" onClick={() => { setRound(undefined); setSeen([]); }}>
              Finish
            </Button>
          </>
        }
      />
    </Screen>
  );
}
