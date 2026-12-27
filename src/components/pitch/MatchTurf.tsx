// The perspective pitch shared by the Team screen and the draft. Display only.
// Project only the display coordinates. Formation and chemistry use the original slots.
export function projectX(x: number, y: number) {
  return 50 + (x - 50) * (0.72 + 0.0035 * y);
}

export function MatchTurf() {
  return (
    <svg className="match-turf" viewBox="0 0 1000 700" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="grass" x2="0" y2="1">
          <stop stopColor="#0b392f"/><stop offset=".55" stopColor="#176148"/><stop offset="1" stopColor="#104335"/>
        </linearGradient>
        <radialGradient id="shade" r=".67"><stop stopColor="#a0ffc3" stopOpacity=".06"/><stop offset="1" stopColor="#03131e" stopOpacity=".54"/></radialGradient>
        <clipPath id="touchlines"><path d="M172 4H828L998 698H2Z"/></clipPath>
      </defs>
      <path d="M172 4H828L998 698H2Z" fill="url(#grass)" stroke="#629e8c" strokeWidth="6"/>
      <g clipPath="url(#touchlines)">
        {[0, 2, 4, 6, 8, 10].map(n => {
          const line = (k:number) => 700*k/(18-k/2);
          return <rect key={n} y={line(n)} width="1000" height={line(n+1)-line(n)} fill="#9effac" opacity=".075"/>;
        })}
        <rect width="1000" height="700" fill="url(#shade)"/>
      </g>
      <g stroke="#c0f5d9" strokeWidth="2" strokeOpacity=".39" fill="none">
        <path d="M184 13H816L977 687H23ZM115 280H885"/>
        <ellipse cx="500" cy="280" rx="105" ry="59"/>
        <path d="M306 13L293 91H707L694 13M412 13L410 39H590L588 13M443 91Q500 124 557 91"/>
        <path d="M217 687L241 537H759L783 687M371 687L375 631H625L629 687M430 537Q500 478 570 537"/>
        <path d="M462 13V4H538V13M446 687V699H554V687"/>
      </g>
      {[63,280,581].map(y=><circle key={y} cx="500" cy={y} r="4" fill="#dcfff0" opacity=".45"/>)}
    </svg>
  );
}
