import { updateSettings, useSave } from '../state/store.ts';
import { Backup } from '../ui/Backup.tsx';
import { ButtonLink, Options, Toggle } from '../ui/controls.tsx';
import { react } from '../ui/feedback.ts';
import { Screen } from '../ui/Screen.tsx';

export default function Settings() {
  const { settings } = useSave();
  return (
    <Screen title="Settings">
      <div className="space-y-6">
        <Options
          legend="Theme"
          columns="grid-cols-3"
          value={settings.theme}
          onChange={(theme) => updateSettings({ theme })}
          options={[
            { value: 'system', label: 'System' },
            { value: 'light', label: 'Light' },
            { value: 'dark', label: 'Dark' },
          ]}
        />
        <Options
          legend="Colours"
          value={settings.palette}
          onChange={(palette) => updateSettings({ palette })}
          options={[
            { value: 'standard', label: 'Standard' },
            { value: 'colourblind', label: 'Colour-blind friendly' },
          ]}
        />
        <Options
          legend="Distances"
          value={settings.units}
          onChange={(units) => updateSettings({ units })}
          options={[
            { value: 'km', label: 'Kilometres' },
            { value: 'mi', label: 'Miles' },
          ]}
        />
        <div className="divide-y divide-rule border-y border-rule *:py-2">
          <Toggle
            label="Reduce motion"
            note="Always on if your device asks for it"
            checked={settings.motion === 'reduce'}
            onChange={(on) => updateSettings({ motion: on ? 'reduce' : 'system' })}
          />
          <Toggle
            label="Sound effects"
            checked={settings.sound}
            onChange={(sound) => {
              updateSettings({ sound });
              if (sound) react('right');
            }}
          />
          <Toggle
            label="Vibration"
            note="On phones that support it"
            checked={settings.vibration}
            onChange={(vibration) => updateSettings({ vibration })}
          />
        </div>
        <Backup />
        <ButtonLink to="/about" variant="quiet" className="-ml-4">
          About, data and licences
        </ButtonLink>
      </div>
    </Screen>
  );
}
