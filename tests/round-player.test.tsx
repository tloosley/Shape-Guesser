// @vitest-environment jsdom
import { act, cleanup, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it } from 'vitest';
import { newRound, type Round } from '../src/game/round.ts';
import { Announcer } from '../src/ui/announce.tsx';
import { RoundPlayer } from '../src/ui/RoundPlayer.tsx';

let latest: Round;
function Harness({ start, autocomplete = true }: { start: Round; autocomplete?: boolean }) {
  const [round, setRound] = useState(start);
  latest = round;
  return (
    <>
      <RoundPlayer round={round} onChange={setRound} autocomplete={autocomplete} next={<button>Next</button>} />
      <Announcer />
    </>
  );
}
const type = async (text: string) => {
  const user = userEvent.setup();
  await user.type(screen.getByRole('combobox'), text);
  return user;
};

afterEach(cleanup);

describe('answering by typing', () => {
  it('does not spend a guess on an unknown name', async () => {
    render(<Harness start={newRound('FRA')} />);
    await type('Atlantis{Enter}');
    expect(screen.getByTestId('answer-note')).toHaveTextContent('Not a country I recognise');
    expect(latest.guesses).toEqual([]);
  });

  it('refuses the same guess twice', async () => {
    render(<Harness start={newRound('FRA')} />);
    await type('Spain{Enter}');
    await type('spain{Enter}');
    expect(screen.getByTestId('answer-note')).toHaveTextContent('You have already guessed Spain');
    expect(latest.guesses).toEqual(['ESP']);
  });

  it('asks which Congo', async () => {
    render(<Harness start={newRound('FRA')} />);
    await type('Congo{Enter}');
    expect(screen.getByTestId('answer-note')).toHaveTextContent('Which one?');
    await userEvent.click(screen.getByRole('option', { name: 'DR Congo' }));
    expect(latest.guesses).toEqual(['COD']);
  });

  it('offers suggestions that can be picked with the arrow keys', async () => {
    render(<Harness start={newRound('NGA')} />);
    const user = await type('n');
    expect(screen.queryByRole('listbox')).toBeNull();
    await user.type(screen.getByRole('combobox'), 'ig');
    expect(within(screen.getByRole('listbox')).getAllByRole('option')).toHaveLength(2);
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(latest.status).toBe('won');
  });

  it('has no suggestions in Expert', async () => {
    render(<Harness start={newRound('NGA')} autocomplete={false} />);
    await type('nig');
    expect(screen.queryByRole('listbox')).toBeNull();
  });

  it('announces feedback with distance and direction in words', async () => {
    render(<Harness start={newRound('FRA')} />);
    await type('Spain{Enter}');
    expect(screen.getByTestId('announcer')).toHaveTextContent(/Wrong\. Spain: [\d,]+ km north-east, \d+% close, shares a border\. 5 guesses left\./);
  });
});

describe('the round', () => {
  it('never names the answer before the end', async () => {
    const { container } = render(<Harness start={newRound('FRA')} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Describe this shape/ }));
    expect(container.innerHTML).not.toContain('France');
    expect(screen.getByRole('img', { name: 'Outline of a country' })).toBeInTheDocument();
  });

  it('reveals hints in order, then the answer', async () => {
    render(<Harness start={newRound('FRA')} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Hint/ }));
    expect(screen.getByTestId('hints')).toHaveTextContent('Continent: Europe');
    await act(async () => type('France{Enter}'));
    expect(screen.getByTestId('answer')).toHaveTextContent('France');
    expect(screen.getByTestId('answer')).toHaveFocus();
    expect(screen.getByText(/Belgium, Germany/)).toBeInTheDocument();
  });

  it('works with four choices and the number keys', async () => {
    render(<Harness start={newRound('FRA', ['ESP', 'FRA', 'ITA', 'DEU'])} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: 'Spain' }));
    expect(screen.getByRole('button', { name: /Spain/ })).toBeDisabled();
    await user.keyboard('2');
    expect(latest.status).toBe('won');
  });

  it('asks before giving up', async () => {
    render(<Harness start={newRound('FRA')} />);
    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /Give up/ }));
    expect(latest.status).toBe('playing');
    await user.click(screen.getByRole('button', { name: 'Show the answer' }));
    expect(latest.status).toBe('lost');
  });
});
