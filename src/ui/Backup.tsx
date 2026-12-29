import { useRef, useState } from 'react';
import { parseSave, type Save } from '../game/save.ts';
import { levelCounts } from '../game/stats.ts';
import { getSave, updateSave } from '../state/store.ts';
import { announce } from './announce.tsx';
import { Button } from './controls.tsx';

/** Far larger than any real backup. */
const MAX_BYTES = 2_000_000;

export function Backup() {
  const input = useRef<HTMLInputElement>(null);
  const [message, setMessage] = useState('');
  const [pending, setPending] = useState<Save>();

  const say = (text: string) => {
    setMessage(text);
    announce(text);
  };

  const download = () => {
    const href = URL.createObjectURL(new Blob([JSON.stringify(getSave(), null, 1)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = href;
    link.download = 'shape-guesser-progress.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(href), 10_000);
    say('Progress saved to a file.');
  };

  const read = async (file: File) => {
    setPending(undefined);
    if (file.size > MAX_BYTES) return say('That file is too large to be a backup. Nothing has changed.');
    const result = parseSave(await file.text());
    if (!result.ok) return say(`That file cannot be used: ${result.reason}. Nothing has changed.`);
    setPending(result.save);
    setMessage('');
  };

  return (
    <section>
      <h2 className="text-xl">Backup</h2>
      <p className="mt-1 mb-3">Your progress is only on this device. Save it to a file to keep it safe or move it.
        On an iPhone or iPad, the browser and the Home Screen app each keep their own progress: export from one and import
        into the other.</p>
      <div className="flex gap-2 *:flex-1">
        <Button variant="secondary" onClick={download}>
          Export
        </Button>
        <Button variant="secondary" onClick={() => input.current?.click()}>
          Import
        </Button>
      </div>
      <input
        ref={input}
        type="file"
        accept="application/json,.json"
        className="hidden"
        data-testid="import-file"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void read(file).catch(() => say('That file could not be read. Nothing has changed.'));
        }}
      />
      {pending && (
        <div className="mt-3 border-l-4 border-coral pl-3">
          <p>
            This backup has {193 - levelCounts(pending)[0]!} countries collected. Importing it replaces what is on this
            device, where you have {193 - levelCounts(getSave())[0]!}.
          </p>
          <div className="mt-2 flex gap-2 *:flex-1">
            <Button variant="secondary" onClick={() => setPending(undefined)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                updateSave(() => pending);
                setPending(undefined);
                say('Progress imported.');
              }}
            >
              Replace my progress
            </Button>
          </div>
        </div>
      )}
      <p className="mt-2 min-h-6 font-medium" data-testid="backup-message">
        {message}
      </p>
    </section>
  );
}
