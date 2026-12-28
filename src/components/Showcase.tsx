import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { GameMeta } from '../types/game';
import { Icon } from './Icon';

const highlights: Record<string, string> = {
  gebeta: 'A handful of seeds. Twelve carved pits. Outthink your opponent in a game of counting and capture.',
  genna: 'Strike the rur across the highlands. Lead your team in Ethiopia’s festive stick-and-ball game.',
  lamlameta: 'Count each relay in this Konso game. One landing can capture every opposing pair of seeds.',
  leyla: 'Sow clockwise to claim two holes at once. Play across rounds in this game from near Jigjiga.',
  tapata: 'Open from the right. Send your last stone across the board, then hunt for captures in this Konso game.',
  senterej: 'Mobilise freely in the opening, then take turns after the first capture in this reconstruction of Ethiopian chess.',
};

export function Showcase({ games }: { games: readonly GameMeta[] }) {
  const [index, setIndex] = useState(0);
  const start = useRef<{ x: number; y: number } | null>(null);
  const current = games[index];
  if (!current) return null;
  const [name, script] = current.title.split(' (');
  const step = (direction: number) => setIndex((n) => (n + games.length + direction) % games.length);

  return (
    <section className="panorama" aria-label="Featured games" aria-roledescription="carousel"
      onTouchStart={({ touches }) => {
        const touch = touches[0];
        start.current = touch && touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null;
      }}
      onTouchEnd={({ changedTouches }) => {
        const touch = changedTouches[0];
        if (!start.current || !touch) return;
        const dx = touch.clientX - start.current.x;
        if (Math.abs(dx) > Math.max(50, Math.abs(touch.clientY - start.current.y) * 1.5)) step(dx < 0 ? 1 : -1);
        start.current = null;
      }}>
      <div className="scenery" aria-hidden="true">
        {games.map(({ id }, i) => (
          <img key={id} data-game={id} data-current={index === i} src={`/art/${id === 'gebeta' ? 'highlands' : id + '-scene'}.webp`}
            fetchPriority={index === i ? 'high' : 'low'} alt="" />
        ))}
        <div className="dust">
          {Array.from({ length: 24 }, (_, i) => <i key={i} style={{
            left: (i * 37 % 99) + '%', bottom: (i * 43 % 60) + '%',
            animationDelay: -(i * .67) + 's', animationDuration: (7 + i % 6) + 's',
          }} />)}
        </div>
      </div>
      <div className="container feature">
        <div className="feature-copy" aria-live="polite" aria-atomic="true">
          <div key={current.id}>
            <p className="feature-kicker">Ethiopian traditional games</p>
            <h1>{name} {script && <span lang="am">{script.replace(')', '')}</span>}</h1>
            <p className="feature-intro">{highlights[current.id] ?? current.summary}</p>
          </div>
        </div>
        <div className="feature-links">
          <Link to={`/games/${current.id}`} className="play-now" aria-label={`Play ${name} now`}>
            <Icon name="play" size={17} filled /> Play now
          </Link>
          <Link to="/research"><Icon name="book" size={19} /> Explore the archive</Link>
        </div>
        <div className="feature-nav">
          <div className="feature-tracks">
            {games.map((game, i) => (
              <button type="button" key={game.id} aria-label={`Feature ${game.title}`}
                aria-pressed={index === i} onClick={() => setIndex(i)} />
            ))}
          </div>
          <div className="feature-arrows">
            <span aria-hidden="true"><b>{String(index + 1).padStart(2, '0')}</b> / {String(games.length).padStart(2, '0')}</span>
            <button type="button" aria-label="Previous game" onClick={() => step(-1)}><Icon name="left" /></button>
            <button type="button" aria-label="Next game" onClick={() => step(1)}><Icon name="right" /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
