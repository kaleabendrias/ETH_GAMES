import { cx } from '../lib/cx';

export interface ScoreboardPlayer {
  readonly id: string;
  readonly label: string;
  readonly score: number | string;
  readonly detail?: string;
  readonly active?: boolean;
}

export interface ScoreboardProps {
  readonly label: string;
  readonly players: readonly ScoreboardPlayer[];
  readonly className?: string;
}

export function Scoreboard({ label, players, className }: ScoreboardProps) {
  return (
    <table className={cx('scoreboard', className)} data-testid="scoreboard">
      <caption>{label}</caption>
      <thead>
        <tr>
          <th scope="col">Player</th>
          <th scope="col">Score</th>
        </tr>
      </thead>
      <tbody>
        {players.map((player) => (
          <tr
            key={player.id}
            className={player.active ? 'scoreboard__row--active' : undefined}
            aria-current={player.active ? 'true' : undefined}
          >
            <th scope="row">
              <span>{player.label}</span>
              {player.active ? <span className="scoreboard__turn">Current turn</span> : null}
              {player.detail === undefined ? null : (
                <span className="scoreboard__detail">{player.detail}</span>
              )}
            </th>
            <td><span key={player.score}>{player.score}</span></td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
