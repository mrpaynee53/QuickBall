// QuickBall vector marks. One shared 64-unit grid for every card size.
export function leagueMark(id: string) {
  switch (id) {
    case "PL":
      return <>
        <circle cx="32" cy="32" r="30" fill="#390456" stroke="#fff" strokeWidth="2"/>
        <path d="M12 24L25 20L38 21L51 33L45 37L44 44L37 42L33 54L16 46L22 42L12 38L20 33L11 31ZM19 16L16 8L25 12L31 5L36 12L45 9L41 17Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M31 26L40 29L34 31ZM20 33L30 37L27 39Z" fill="#390456" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "SL":
      return <>
        <path d="M11 2H53Q62 2 62 11V53Q62 62 53 62H11Q2 62 2 53V11Q2 2 11 2Z" fill="#da002a" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M11 16Q31 8 46 12L40 19Q19 16 23 25Q25 29 41 31Q58 35 49 48Q42 59 14 52L21 45Q43 49 41 40L21 35Q8 32 11 16Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M48.0 8.0L50.6 14.4L57.5 14.9L52.2 19.4L53.9 26.1L48.0 22.4L42.1 26.1L43.8 19.4L38.5 14.9L45.4 14.4Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "LL":
      return <>
        <path d="M11 2H53Q62 2 62 11V53Q62 62 53 62H11Q2 62 2 53V11Q2 2 11 2Z" fill="#ff423e" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M10 16H21V40H26V50H10ZM27 10H38V36L51 24V39L38 50H27Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "SA":
      return <>
        <path d="M11 2H53Q62 2 62 11V53Q62 62 53 62H11Q2 62 2 53V11Q2 2 11 2Z" fill="#06369c" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M8 53L25 10H39L56 53H43L32 23L21 53Z" fill="#70cefa" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M25 10H39L56 53H43Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M21 53L32 39H39L44 53Z" fill="#158aff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "BL":
      return <>
        <path d="M11 2H53Q62 2 62 11V53Q62 62 53 62H11Q2 62 2 53V11Q2 2 11 2Z" fill="#dc0017" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <circle cx="23" cy="13" r="5" fill="#fff" stroke="none" strokeWidth="0"/>
        <path d="M19 19L28 18L35 29L48 18L52 21L34 40L24 40L11 55L7 52L23 31L20 24L10 31L7 28Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <circle cx="54" cy="13" r="5" fill="#fff" stroke="none" strokeWidth="0"/>
      </>;
    case "L1":
      return <>
        <path d="M11 2H53Q62 2 62 11V53Q62 62 53 62H11Q2 62 2 53V11Q2 2 11 2Z" fill="#091d33" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M11 17L22 10L23 40L32 35V48L11 57ZM29 20L51 8V48L40 55V26L29 33Z" fill="#dbff21" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "ED":
      return <>
        <circle cx="32" cy="32" r="30" fill="#10275c" stroke="#fff" strokeWidth="2"/>
        <path d="M50 35H15C12 11 47 7 50 32M15 35Q20 55 43 46" fill="none" stroke="#fff" strokeWidth="7" strokeLinejoin="round"/>
      </>;
    case "MLS":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#10275c" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M8 9H55L10 40Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M6 47L57 6" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round"/>
        <path d="M19.0 12.0L20.6 15.9L24.7 16.1L21.5 18.8L22.5 22.9L19.0 20.6L15.5 22.9L16.5 18.8L13.3 16.1L17.4 15.9Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M31.0 11.0L32.3 14.2L35.8 14.5L33.1 16.7L33.9 20.0L31.0 18.2L28.1 20.0L28.9 16.7L26.2 14.5L29.7 14.2Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "WORLD":
      return <>
        <circle cx="32" cy="32" r="30" fill="#0d4570" stroke="#ffc634" strokeWidth="3"/>
        <path d="M3 32H61M8 19H56M8 45H56M32 2Q4 32 32 62Q60 32 32 2Z" fill="none" stroke="#70cefa" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M32.0 16.0L35.9 25.7L46.3 26.4L38.3 33.0L40.8 43.1L32.0 37.6L23.2 43.1L25.7 33.0L17.7 26.4L28.1 25.7Z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "PT":
      return <>
        <path d="M11 2H53Q62 2 62 11V53Q62 62 53 62H11Q2 62 2 53V11Q2 2 11 2Z" fill="#10275c" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M12 11H35L21 42H12ZM22 53L43 11H52L40 53Z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "SPL":
      return <>
        <circle cx="32" cy="32" r="30" fill="#009b61" stroke="#fff" strokeWidth="2"/>
        <circle cx="32" cy="32" r="21" fill="none" stroke="#fff" strokeWidth="5"/>
        <circle cx="32" cy="32" r="11" fill="none" stroke="#fff" strokeWidth="4"/>
      </>;
    case "SCO":
      return <>
        <path d="M11 2H53Q62 2 62 11V53Q62 62 53 62H11Q2 62 2 53V11Q2 2 11 2Z" fill="#10275c" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M21 19L28 21L34 16L43 22L48 28L41 30L40 39L32 47L21 43L24 37L16 36L21 31L15 27L23 26Z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "EFL":
      return <>
        <circle cx="32" cy="32" r="30" fill="#0061c3" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#fff" strokeWidth="2"/>
        <text x="32" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="17" fill="#10275c" letterSpacing="-.6">EFL</text>
      </>;
    default: return null;
  }
}
