const paths = {
  expand: 'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  shrink: 'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
  restart: 'M4 11a8 8 0 1 1 2 7M4 4v7h7',
  volume: 'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
  mute: 'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m-5 0 5-5',
  book: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  dice: 'M7 3h10q4 0 4 4v10q0 4-4 4H7q-4 0-4-4V7q0-4 4-4ZM8 8h.4m7.2 8h.4M12 12h.4M8 16h.4M16 8h.4',
  left: 'M14.5 6l-6 6 6 6',
  right: 'M9.5 6l6 6-6 6',
  back: 'M20 12H4m7-7-7 7 7 7',
  play: 'M6 4.6Q6 3 7.5 4l12 7q1.6 1 0 2l-12 7Q6 21 6 19.4Z',
  users: 'M14 20v-2q0-4-6-4t-6 4v2M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 1 0 0 7m7-7q6 3.5 0 7m2 3q5 0 5 6',
  user: 'M12 11a4 4 0 1 0 0-8 4 4 0 1 0 0 8M4 21q0-6 8-6t8 6',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  info: 'M12 22a10 10 0 1 0 0-20 10 10 0 1 0 0 20M12 11v5m0-9v.3',
  bookmark: 'M5 21V5q0-2 2-2h10q2 0 2 2v16l-7-5Z',
};

export function Icon({ name, size = 20, filled = false }: {
  name: keyof typeof paths;
  size?: number;
  filled?: boolean;
}) {
  return <svg className="icon" width={size} height={size} aria-hidden="true" viewBox="0 0 24 24"
    stroke="currentColor" strokeWidth="1.8" fill={filled ? 'currentColor' : 'none'}
    strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]} />
  </svg>;
}
