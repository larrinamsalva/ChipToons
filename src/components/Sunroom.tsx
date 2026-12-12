import type { CameraValues } from "../animation-model";
import type { SunroomLight } from "../model";

const tags = ["#e65d4e", "#ffc454", "#327675", "#ee8b56", "#86b99b"];
function Sprig({ x, y, angle, color, size }: { x: number; y: number; angle: number; color: string; size: number }) {
  return <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${size})`}>
    <path d="M0 0Q-4-40 2-73" fill="none" stroke="#32776b" strokeWidth="3" />
    <path d="M-1-17Q-32-16-31-44Q-1-40-1-17M-1-31Q0-60 24-58Q24-34-1-31" fill="#60a784" />
    <g transform="translate(2 -73)" fill={color}>
      {[0,60,120,180,240,300].map(turn => <ellipse key={turn} cy="-13" rx="8" ry="12" transform={`rotate(${turn})`} />)}
      <circle r="9" fill="#f4a330" /><circle r="3" cx="-2" cy="-2" fill="#ffe58a" />
    </g>
  </g>;
}

/** All particles and plant movement use scene time. No SVG timers or external images. */
export function Sunroom({ prefix, time, camera, light, front = false }: {
  prefix: string; time: number; camera: CameraValues; light: SunroomLight; front?: boolean;
}) {
  const night = light === "night";
  const blue = light === "rain" || light === "snow";
  const swing = Math.sin(time * 1.9) * (blue ? 4 : 2);
  const dx = (camera.x - 400) * .12;
  const url = (id: string) => "url(#" + prefix + "-" + id + ")";
  if (front) return <g data-sunroom="foreground" transform={`translate(${-dx} 0)`} pointerEvents="none">
    {[0, 1].map(side => <g key={side} transform={side ? "translate(800 0) scale(-1 1)" : ""}>
      <path d="M-80 320Q0 325 32 397Q55 363 75 407Q91 374 107 443L122 490H-80Z" fill="#235952"/>
      <Sprig x={77} y={469} color={side ? "#ed816f" : "#ffe187"} size={.85} angle={18+swing} />
      <Sprig x={30} y={445} color="#fff1dd" size={.76} angle={-7-swing} />
      <path d="M-50 374Q12 382 25 447Q40 396 85 412L69 450Q125 411 145 469H-60Z" fill="#317666" />
    </g>)}
  </g>;
  return <g data-sunroom={light} pointerEvents="none">
    <defs>
      <linearGradient id={prefix+"-sky"} x2="0" y2="1">
        <stop stopColor={night ? "#303761" : blue ? "#80a8bb" : "#70cdd4"}/>
        <stop offset="1" stopColor={night ? "#8c80af" : "#ffefc3"}/>
      </linearGradient>
      <linearGradient id={prefix+"-floor"} x2=".14" y2="1">
        <stop stopColor="#d59564"/><stop offset=".32" stopColor="#ffcf8c"/><stop offset="1" stopColor="#d58256"/>
      </linearGradient>
      <clipPath id={prefix+"-glass"}><rect x="142" y="24" width="516" height="234" rx="53"/></clipPath>
    </defs>
    <path d="M-60-40H860V340H-60Z" fill="#f7c978" />
    {Array.from({ length: 19 }, (_, i) => <path key={i} d={`M${i*46-10} 0V287`} stroke="#e4a864" opacity=".52" strokeWidth="3" />)}
    <rect x="126" y="14" width="548" height="266" rx="68" fill="#ad6649" opacity=".55"/>
    <rect x="125" y="5" width="550" height="267" rx="68" fill="#fff2d5"/>
    <g clipPath={url("glass")}>
      <rect x="120" width="560" height="280" fill={url("sky")}/>
      <g transform={`translate(${dx} 0)`}>
        <circle cx="543" cy="83" r="37" fill={night ? "#fffcdf" : "#ffe06f"}/>
        {night ? Array.from({ length: 20 }, (_, i) => <circle key={i} cx={150+(i*83)%492} cy={34+(i*23)%112} r={1.5} fill="white" opacity={.75+.25*Math.sin(i+time)}/>) :
          [150,346,584].map((x,i) => <path key={x} transform={`translate(${x+Math.sin(time*.18+i)*26} ${85+i%2*33})`}
            d="M-48 0Q-55-17-32-18C-28-55 22-49 21-24Q46-32 47-11Q60-13 64 0Z" fill="#fffcf2" opacity=".84"/>)}
        <path d="M58 210Q185 60 348 175T726 147V272H58Z" fill="#86bda1"/>
        <path d="M39 215Q247 252 408 174T733 196V280H39Z" fill="#509c86"/>
        {[187,283,477,588].map((x,i) => <g key={x} transform={`translate(${x} 252) rotate(${swing}) scale(${i%2 ? .64 : .86})`}>
          <circle cy="-100" r="54" fill={i%2 ? "#458872" : "#72ae69"} />
          <path d="M0 0V-123M0-65L-29-95M0-82L23-109" stroke="#416862" strokeWidth="6" strokeLinecap="round"/>
          <circle cx="-23" cy="-122" r="12" fill="#bed779" opacity=".6"/>
        </g>)}
        <path d="M90 230Q260 191 372 222T700 205V280H90Z" fill={light === "snow" ? "#f7fbff" : "#a5cb74"}/>
      </g>
      {blue && Array.from({length: 52}, (_, i) => {
        const x = 148+(i*107)%500, y = (time*(light === "snow" ? 27 : 166)+i*39)%273;
        return light === "snow" ? <circle key={i} cx={x+Math.sin(i+time)*6} cy={y} r={2+i%2} fill="white"/> :
          <path key={i} d={`M${x} ${y}l-5 12`} stroke="#e9f8ff" strokeWidth="2"/>;
      })}
      <path d="M219 0L128 265H173L267 0ZM510 0L429 265H446L537 0Z" fill="white" opacity=".15"/>
      <path d="M292 0V275M507 0V275M129 149H669" stroke="#fff1d6" strokeWidth="13" />
    </g>
    <rect x="109" y="253" width="582" height="18" rx="8" fill="#b96843"/>
    <rect x="109" y="251" width="582" height="10" rx="5" fill="#ffebba"/>
    <path d="M-40 286H850V492H-40Z" fill={url("floor")}/>
    <path d="M0 294H800M0 326H800M0 395H800M96 294L4 450M249 294L202 450M398 294V450M544 294L591 450M704 294L794 450"
      stroke="#995237" opacity=".25" strokeWidth="2"/>
    <ellipse cx="400" cy="355" rx="288" ry="61" fill="#a5553e" opacity=".5"/>
    <ellipse cx="400" cy="350" rx="288" ry="61" fill="#278c89"/>
    <ellipse cx="400" cy="350" rx="272" ry="55" stroke="#f7dc95" strokeWidth="3" fill="#62b5a3"/>
    <ellipse cx="400" cy="350" rx="255" ry="50" stroke="#d7e3a8" strokeWidth="2" strokeDasharray="9 7" fill="none"/>
    {[0,1].map(i => <g key={i} transform={i ? "translate(800 0) scale(-1 1)" : ""}>
      <path d="M4 130H126V301H4Z" fill="#98543d" stroke="#a75d3c" strokeWidth="7"/>
      {[147,221].map((y,k) => <g key={y} transform={`translate(0 ${y})`}>
        {tags.map((color,n) => <g key={color} transform={`translate(${13+n*21} ${n%2?10:2})`}>
          <rect width="16" height={58-(n%2?8:0)} rx="3" fill={tags[(n+i+k)%tags.length]}/>
          <rect y="10" width="16" height="5" fill="#ffedb6"/>
        </g>)}
        <rect x="-6" y="59" width="142" height="14" rx="4" fill="#dc8b55"/>
      </g>)}
      <rect x="-6" y="121" width="142" height="16" rx="4" fill="#bb6846"/>
      <Sprig x={62} y={110} color="#e85a56" angle={-24+swing} size={.86}/>
      <Sprig x={54} y={126} color="#fff7e0" angle={16+swing} size={.84}/>
      <path d="M28 86H91L81 122H38Z" fill="#388580"/>
      <rect x="24" y="80" width="71" height="12" rx="4" fill="#245b65"/>
    </g>)}
    <path d="M66-8Q395 109 734-8" stroke="#694835" strokeWidth="3" fill="none"/>
    {Array.from({length: 11}, (_,i) => <g key={i} transform={`translate(${124+i*55} ${50-1.22*(i-5)**2*1.3}) rotate(${(5-i)*3+swing})`}>
      <path d="M-19-2H19L0 29Z" fill={tags[i%5]}/><circle cy="7" r="3.5" fill="#fff3c1"/>
    </g>)}
    {night && <rect width="800" height="450" fill="#2f2758" opacity=".34"/>}
  </g>;
}
