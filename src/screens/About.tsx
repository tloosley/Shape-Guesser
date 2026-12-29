import type { ReactNode } from 'react';
import { Screen } from '../ui/Screen.tsx';

const Out = ({ href, children }: { href: string; children: ReactNode }) => (
  <a href={href} target="_blank" rel="noreferrer" className="font-medium text-coral-text underline underline-offset-2">
    {children}
  </a>
);

export default function About() {
  return (
    <Screen title="About">
      <div className="space-y-5 leading-relaxed [&_h2]:mb-1 [&_h2]:text-xl [&_p]:my-0">
        <section>
          <h2>The countries</h2>
          <p>
            The game uses the 193 member states of the United Nations. Some shapes leave out distant territories, so that
            the main part is big enough to recognise. North is always up, unless the game says it has been turned.
          </p>
        </section>
        <section>
          <h2>Boundaries</h2>
          <p>
            Boundaries are illustrative and imply no political position. They are Natural Earth&rsquo;s, as supplied, and
            show who controls an area in practice rather than who claims it.
          </p>
        </section>
        <section>
          <h2>Distances</h2>
          <p>
            Distances and arrows run between the centre points of the two main shapes, over the surface of the Earth. The
            arrow is the direction you would set off in, so on long trips it can look surprising on a flat map.
          </p>
        </section>
        <section>
          <h2>Playing offline</h2>
          <p>
            After the first visit everything works without a connection. To keep it with your other apps, choose
            &ldquo;Add to Home Screen&rdquo; in your browser&rsquo;s share menu, or &ldquo;Install&rdquo; in its main menu.
          </p>
        </section>
        <section>
          <h2>Privacy</h2>
          <p>
            There are no accounts, adverts, cookies or tracking. Your progress is stored only on this device, and clearing
            your browser&rsquo;s data deletes it.
          </p>
        </section>
        <section>
          <h2>Data and licences</h2>
          <ul className="my-0 space-y-1 pl-5">
            <li>
              Shapes made with <Out href="https://www.naturalearthdata.com/">Natural Earth</Out> (public domain), packaged by{' '}
              <Out href="https://github.com/topojson/world-atlas">world-atlas</Out> (ISC licence).
            </li>
            <li>
              Country facts contain information from{' '}
              <Out href="https://github.com/mledoze/countries">mledoze/countries</Out>, made available under the{' '}
              <Out href="https://opendatacommons.org/licenses/odbl/1-0/">Open Database License (ODbL)</Out>. Our adapted
              data is offered under the same licence.
            </li>
            <li>
              Headings are set in Young Serif, under the <Out href="https://openfontlicense.org/">SIL Open Font License</Out>.
            </li>
          </ul>
        </section>
      </div>
    </Screen>
  );
}
