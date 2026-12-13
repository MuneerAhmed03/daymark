export function Landscape() {
  let seed = 153
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const trees = (num: number, start: number, base: number, slope: number, height: number) =>
    Array.from({ length: num }, (_, index) => {
      const left = start + ((900 - start) * index) / num,
        top = base - (left - start) * slope + random() * 12,
        scale = height * (0.22 + random() * 0.85) * (0.4 + index / num)
      return (
        <use key={index} href="#pine" transform={`translate(${left},${top}) scale(${scale / 100})`} />
      )
    })
  const ridge = (points: number[]) => {
    let path = 'M0 245'
    for (let index = 0; index < points.length - 1; index++) {
      for (let step = 0; step < 50; step += 2)
        path += `L${index * 50 + step} ${(points[index] + ((points[index + 1] - points[index]) * step) / 50 + random() * 2).toFixed(1)}`
    }
    return path + 'L900 245Z'
  }
  return (
    <svg
      className="landscape"
      viewBox="0 0 900 240"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stopColor="#ffdfbd" />
          <stop offset=".69" stopColor="#ffedc5" />
        </linearGradient>
        <linearGradient id="mist">
          <stop stopColor="#fff3e3" />
          <stop offset=".32" stopColor="#fff3e3" stopOpacity=".98" />
          <stop offset=".7" stopColor="#fff3e3" stopOpacity="0" />
        </linearGradient>
        <filter id="paper">
          <feTurbulence type="fractalNoise" baseFrequency=".56" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <path
          id="pine"
          d="M0 -100L-5 -74L-2 -76L-9 -60L-5 -62L-13 -44L-8 -46L-17 -28L-11 -31L-21 -11L-2 -15V1H2V-15L21 -10L12 -31L17 -27L8 -47L13 -43L5 -62L9 -59L2 -76L5 -74Z"
        />
      </defs>
      <path fill="url(#sky)" d="M0 0H900V240H0Z" />
      <circle cx="703" cy="84" r="49" fill="#fff8db" />
      <path
        fill="#fff4d9"
        opacity=".78"
        d="M473 65q21-5 41-4q9-13 30-8q23-19 43 3l41 5zM743 43l43-5q20-15 37-3l39 6zM611 99l72-5 43 4z"
      />
      <path
        fill="#f4bc86"
        d={ridge([
          150, 120, 140, 150, 140, 130, 140, 115, 123, 100, 123, 91, 116, 132, 124, 98, 114, 81, 91,
        ])}
      />
      <path
        fill="#e89967"
        d={ridge([
          160, 150, 160, 150, 140, 120, 140, 155, 126, 140, 112, 139, 153, 143, 159, 130, 109, 125, 98,
        ])}
      />
      <path
        fill="#c87554"
        d={ridge([
          200, 180, 200, 179, 160, 169, 150, 165, 150, 168, 154, 163, 145, 157, 178, 161, 149, 127, 132,
        ])}
      />
      <path fill="#fff0bd" d="M447 175H779L715 240H421Z" />
      <path stroke="#efb280" strokeWidth="2" d="M564 181h114m-49 9h95m-120 8h88m-13-13h47m-61 20h58" />
      <g fill="#6c7060">
        <path d="M300 151L463 150Q552 163 651 192H300Z" />
        {trees(58, 425, 160, -0.15, 15)}
      </g>
      <g fill="#47625a">
        <path d="M900 115Q817 140 736 179L656 202H900Z" />
        {trees(86, 680, 199, 0.36, 36)}
      </g>
      <g fill="#274942">
        <path d="M900 149L787 192L677 224L559 240H900Z" />
        {trees(100, 625, 244, 0.31, 53)}
      </g>
      <g fill="#163832">
        {trees(24, 723, 259, 0.23, 94)}
        <use href="#pine" transform="translate(859 228) scale(1.62)" />
        <use href="#pine" transform="translate(819 232) scale(1.22)" />
      </g>
      <path fill="#426057" d="M252 188L463 175L549 196L650 240H256Z" />
      <g fill="#294c44">{trees(48, 388, 207, -0.23, 29)}</g>
      <path
        stroke="#794b39"
        strokeWidth="1.7"
        fill="none"
        strokeLinecap="round"
        d="M599 77q5-1 8 4 2-6 8-7m-35 14q4 0 6 3 1-4 5-5m32-23q3 0 6 3 1-4 5-5"
      />
      <path filter="url(#paper)" opacity=".22" d="M0 0H900V240H0Z" />
      <path fill="url(#mist)" d="M0 0H900V240H0Z" />
    </svg>
  )
}
