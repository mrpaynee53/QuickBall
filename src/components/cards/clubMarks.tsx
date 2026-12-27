// QuickBall vector marks. One shared 64-unit grid for every card size.
export function clubMark(id: string) {
  switch (id) {
    case "GS":
      return <>
        <ellipse cx="32" cy="32" rx="23" ry="30" fill="#fff" stroke="#cf9c4b" strokeWidth="2"/>
        <path d="M44 21C43 5 19 5 19 23Q19 33 32 37H45V24H32" fill="none" stroke="#ae002b" strokeWidth="8" strokeLinejoin="round"/>
        <path d="M20 41C21 60 46 56 45 41C45 30 20 34 22 22Q23 14 30 13" fill="none" stroke="#ffac08" strokeWidth="8" strokeLinejoin="round"/>
        <path d="M31 10Q42 10 44 21" fill="none" stroke="#ae002b" strokeWidth="8" strokeLinejoin="round"/>
      </>;
    case "FB":
      return <>
        <circle cx="32" cy="32" r="30" fill="#fff" stroke="#10275c" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#e21932" stroke="#10275c" strokeWidth="2"/>
        <circle cx="32" cy="32" r="18" fill="#10275c" stroke="none" strokeWidth="1"/>
        <path d="M17 22H47V37L32 48L17 37Z" fill="#ffed08" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M31 42V35L22 29L27 28L26 22L31 25L34 17L37 24L42 23L40 29L44 31L35 36V44Z" fill="#078347" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <circle cx="6" cy="32" r="2" fill="#10275c" stroke="none" strokeWidth="0"/>
        <circle cx="58" cy="32" r="2" fill="#10275c" stroke="none" strokeWidth="0"/>
        <text x="32" y="61" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="7" fill="#10275c" letterSpacing="-.6">1907</text>
      </>;
    case "BJK":
      return <>
        <path d="M7 5Q22 10 32 3Q42 10 57 5V37Q57 48 32 62Q7 48 7 37Z" fill="#fff" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M10 24H23V53L10 43ZM41 24H54V43L41 53Z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <text x="32" y="21" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="17" fill="#101321" letterSpacing="-.6">BJK</text>
        <circle cx="32" cy="36" r="10" fill="#e21932" stroke="none" strokeWidth="0"/>
        <circle cx="31" cy="36" r="7" fill="#fff" stroke="none" strokeWidth="0"/>
        <circle cx="34" cy="36" r="6" fill="#e21932" stroke="none" strokeWidth="0"/>
        <path d="M37.0 32.0L38.0 34.6L40.8 34.8L38.7 36.5L39.4 39.2L37.0 37.8L34.6 39.2L35.3 36.5L33.2 34.8L36.0 34.6Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "TS":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#801a43" stroke="#70cefa" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M13 13H51L46 21H35L30 35L22 38L26 21H13Z" fill="#70cefa" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M48 26C52 34 40 35 34 39C21 44 19 48 32 51L45 43" fill="none" stroke="#70cefa" strokeWidth="6" strokeLinejoin="round"/>
        <circle cx="18" cy="29" r="5" fill="#70cefa" stroke="none" strokeWidth="0"/>
      </>;
    case "BAR":
      return <>
        <path d="M5 5L18 7L32 3L46 7L59 5L56 17L61 24L56 30V43Q51 55 32 61Q13 55 8 43V30L3 24L8 17Z" fill="#133c87" stroke="#ffc634" strokeWidth="4" strokeLinejoin="round"/>
        <path d="M10 9H30V26H8ZM33 9H54L56 26H33Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M17 9H22V26H17ZM9 15H30V20H9Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M33 9H54L56 26H33Z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M37 9V26M44 9V26M51 9V26" fill="none" stroke="#e21932" strokeWidth="3.5" strokeLinejoin="round"/>
        <path d="M17 36V48M27 36V55M37 36V55M47 36V48" fill="none" stroke="#be123b" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M7 27H57V36H7Z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <text x="32" y="35" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="10" fill="#101321" letterSpacing="-.6">FCB</text>
        <circle cx="32" cy="46" r="7" fill="#ffc634" stroke="#10275c" strokeWidth="1"/>
      </>;
    case "RM":
      return <>
        <circle cx="32" cy="38" r="23" fill="#fff" stroke="#ffc634" strokeWidth="4"/>
        <path d="M12 28L20 18L52 47L44 56Z" fill="#435cc4" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M18 46V29L32 42L46 29V47M43 29A15 15 0 1 0 43 48" fill="none" stroke="#ffc634" strokeWidth="4" strokeLinejoin="round"/>
        <path d="M13 17L10 5L22 10L32 2L42 10L54 5L51 17Z" fill="#e21932" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M15 19H49" fill="none" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
      </>;
    case "ATM":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#e21932" stroke="#10275c" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M10 11H54L10 43Z" fill="#10275c" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M17 39V47M27 31V55M37 24V55M47 16V48" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M15.0 10.0L16.0 12.6L18.8 12.8L16.7 14.5L17.4 17.2L15.0 15.8L12.6 17.2L13.3 14.5L11.2 12.8L14.0 12.6Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M25.0 10.0L26.0 12.6L28.8 12.8L26.7 14.5L27.4 17.2L25.0 15.8L22.6 17.2L23.3 14.5L21.2 12.8L24.0 12.6Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M35.0 10.0L36.0 12.6L38.8 12.8L36.7 14.5L37.4 17.2L35.0 15.8L32.6 17.2L33.3 14.5L31.2 12.8L34.0 12.6Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M15.0 21.0L16.0 23.6L18.8 23.8L16.7 25.5L17.4 28.2L15.0 26.8L12.6 28.2L13.3 25.5L11.2 23.8L14.0 23.6Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "ARS":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#c99c5b" stroke="#10275c" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M10 11Q32 4 54 11V33Q52 47 32 57Q12 47 10 33Z" fill="#d70829" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <text x="32" y="23" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="12" fill="#fff" letterSpacing="-.6">Arsenal</text>
        <circle cx="26" cy="39" r="10" fill="#e21932" stroke="#ffc634" strokeWidth="4"/>
        <circle cx="26" cy="39" r="3" fill="#ffc634" stroke="none" strokeWidth="1"/>
        <path d="M13 31L50 26V34H13Z" fill="#ffc634" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round"/>
      </>;
    case "MCI":
      return <>
        <circle cx="32" cy="32" r="30" fill="#70cefa" stroke="#10275c" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#10275c" strokeWidth="2"/>
        <path d="M16 34H48V41L32 51L16 41Z" fill="#70cefa" stroke="#10275c" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M15 26H49L44 32H20ZM31 11V25H20ZM34 14L45 25H34Z" fill="#d99d27" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M32.0 34.0L33.8 38.5L38.7 38.8L34.9 42.0L36.1 46.7L32.0 44.1L27.9 46.7L29.1 42.0L25.3 38.8L30.2 38.5Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "MUN":
      return <>
        <path d="M8 7Q32 0 56 7L53 17H11ZM8 56L13 46H51L56 56Q32 64 8 56Z" fill="#d71724" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M15 17H49V43L32 50L15 43Z" fill="#ffc634" stroke="#e21932" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M17 18H47L42 23H22ZM22 25L30 30L37 25L35 33L43 31V40H35L34 46H29L26 40H19L23 37L19 33L25 34Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <circle cx="8" cy="32" r="6" fill="#ffc634" stroke="#e21932" strokeWidth="3"/>
        <circle cx="56" cy="32" r="6" fill="#ffc634" stroke="#e21932" strokeWidth="3"/>
        <text x="32" y="56" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="9" fill="#ffc634" letterSpacing="-.6">UNITED</text>
      </>;
    case "LIV":
      return <>
        <path d="M10 12Q20 15 32 4Q44 15 54 12V42L32 60L10 42Z" fill="#ce0028" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M6 9L23 8L32 2L41 8L58 9M8 50L32 60L56 50" fill="none" stroke="#00a895" strokeWidth="4" strokeLinejoin="round"/>
        <path d="M16 23L32 31L31 21Q33 14 44 18L48 22L39 21L42 32Q42 39 35 40L39 47H25L30 40L16 41L23 35Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M25 22L34 29" fill="none" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
      </>;
    case "CHE":
      return <>
        <circle cx="32" cy="32" r="30" fill="#073a94" stroke="#ffc634" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#ffc634" strokeWidth="2"/>
        <path d="M21 19L28 21L34 16L43 22L48 28L41 30L40 39L32 47L21 43L24 37L16 36L21 31L15 27L23 26Z" fill="#073a94" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M37 21L47 39M23 28L31 35" fill="none" stroke="#0061c3" strokeWidth="3" strokeLinejoin="round"/>
        <circle cx="37" cy="25" r="2" fill="#fff" stroke="none" strokeWidth="0"/>
        <path d="M6.0 28.0L7.0 30.6L9.8 30.8L7.7 32.5L8.4 35.2L6.0 33.8L3.6 35.2L4.3 32.5L2.2 30.8L5.0 30.6Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M58.0 28.0L59.0 30.6L61.8 30.8L59.7 32.5L60.4 35.2L58.0 33.8L55.6 35.2L56.3 32.5L54.2 30.8L57.0 30.6Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "TOT":
      return <>
        <path d="M15 10Q33 9 35 21Q35 7 42 3L48 8L54 11L46 14Q47 32 35 35L33 44H27L28 33L21 26L12 26L23 20Z" fill="#10275c" stroke="#fff" strokeWidth="2.2" strokeLinejoin="round"/>
        <circle cx="32" cy="51" r="10" fill="#10275c" stroke="#fff" strokeWidth="2"/>
        <path d="M23 50Q33 54 37 43" fill="none" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
      </>;
    case "NAP":
      return <>
        <circle cx="32" cy="32" r="30" fill="#059bd4" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#0269b7" stroke="#fff" strokeWidth="2"/>
        <text x="32" y="46" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="38" fill="#fff" letterSpacing="-.6">N</text>
      </>;
    case "MIL":
      return <>
        <ellipse cx="32" cy="32" rx="24" ry="30" fill="white" stroke="#111" strokeWidth="3"/>
        <circle cx="32" cy="32" r="19" fill="#fff" stroke="#101321" strokeWidth="2"/>
        <path d="M32 14A18 18 0 0 0 32 50Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M20 19V45M28 15V49" fill="none" stroke="#101321" strokeWidth="5" strokeLinejoin="round"/>
        <path d="M40 17V47M32 32H50" fill="none" stroke="#e21932" strokeWidth="5" strokeLinejoin="round"/>
        <text x="32" y="12" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="9" fill="#101321" letterSpacing="-.6">ACM</text>
      </>;
    case "LOM":
      return <>
        <circle cx="32" cy="32" r="30" fill="#101321" stroke="#2465de" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#101321" stroke="#2465de" strokeWidth="2"/>
        <path d="M17 44V21L32 36L47 21V44M32 13V51M25 14H39M25 50H39" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round"/>
      </>;
    case "JUV":
      return <>
        <path d="M8 4H34V31Q34 43 20 49L11 41Q23 37 23 30V15H8ZM40 4H52V32Q52 47 32 61L23 54Q40 43 40 31Z" fill="#101321" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
      </>;
    case "FCB":
      return <>
        <circle cx="32" cy="32" r="30" fill="#e20037" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#0878c5" stroke="#fff" strokeWidth="2"/>
        <path d="M13 23L24 25L31 43L19 39ZM21 14L33 17L40 35L28 32ZM34 12L45 17L52 31L41 29ZM29 36L41 39L46 48L35 52Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "BVB":
      return <>
        <circle cx="32" cy="32" r="30" fill="#ffdf00" stroke="#101321" strokeWidth="3"/>
        <text x="32" y="33" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="21" fill="#101321" letterSpacing="-.6">BVB</text>
        <text x="32" y="49" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="17" fill="#101321" letterSpacing="-.6">09</text>
      </>;
    case "PSG":
      return <>
        <circle cx="32" cy="32" r="30" fill="#06245c" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#06245c" stroke="#fff" strokeWidth="2"/>
        <path d="M29 13H35Q35 32 49 45H41Q32 33 23 45H15Q29 32 29 13Z" fill="#e21932" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round"/>
        <path d="M32.0 39.0L33.6 42.9L37.7 43.1L34.5 45.8L35.5 49.9L32.0 47.6L28.5 49.9L29.5 45.8L26.3 43.1L30.4 42.9Z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <text x="32" y="10" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="7" fill="#fff" letterSpacing="-.6">PARIS</text>
      </>;
    case "BET":
      return <>
        <path d="M13 17L10 5L22 10L32 2L42 10L54 5L51 17Z" fill="#e21932" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M15 19H49" fill="none" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M3 21H61L32 61Z" fill="#009b61" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M15 22V34M26 22V50M38 22V50M49 22V34" fill="none" stroke="#fff" strokeWidth="5" strokeLinejoin="round"/>
        <circle cx="32" cy="32" r="12" fill="#009b61" stroke="#ffc634" strokeWidth="2"/>
        <text x="32" y="39" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="19" fill="#fff" letterSpacing="-.6">B</text>
      </>;
    case "ATH":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#e21932" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M17 10V45M27 8V55M37 8V55M47 10V45" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M8 10H55L8 37Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M11 28L21 14L30 20Z" fill="#009b61" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M34 14H48" fill="none" stroke="#101321" strokeWidth="4" strokeLinejoin="round"/>
      </>;
    case "VIL":
      return <>
        <path d="M32 2L57 32L32 62L7 32Z" fill="#ffc634" stroke="#10275c" strokeWidth="3" strokeLinejoin="round"/>
        <circle cx="32" cy="36" r="17" fill="#e21932" stroke="#ffc634" strokeWidth="3"/>
        <path d="M22 23V48M32 19V53M42 23V48" fill="none" stroke="#ffc634" strokeWidth="5" strokeLinejoin="round"/>
        <path d="M13 17L10 5L22 10L32 2L42 10L54 5L51 17Z" fill="#e21932" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M15 19H49" fill="none" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <text x="32" y="47" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="28" fill="#10275c" letterSpacing="-.6">V</text>
      </>;
    case "VAL":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#ffc634" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M17 10V45M27 8V55M37 8V55M47 10V45" fill="none" stroke="#e21932" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M3 4Q21 3 32 11Q43 3 61 4L53 21H11Z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M6 21H58V42H6Z" fill="#0061c3" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <text x="32" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" fill="#fff" letterSpacing="-.6">VCF</text>
      </>;
    case "RAY":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#fff" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M9 14L35 26L28 28L51 46L19 34L25 30Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "RIV":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#fff" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M8 35L48 7L56 11V19L15 46Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <text x="32" y="39" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="21" fill="#101321" letterSpacing="-.6">RP</text>
      </>;
    case "ASM":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#e21932" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M17 10V45M27 8V55M37 8V55M47 10V45" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M10 44L54 23V36Q50 49 32 58Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M13 17L10 5L22 10L32 2L42 10L54 5L51 17Z" fill="#e21932" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M15 19H49" fill="none" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
      </>;
    case "NFO":
      return <>
        <path d="M32 3L47 16H41L55 32H36V42H28V32H9L23 16H17Z" fill="#e21932" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M10 47Q20 41 32 47T54 47M10 56Q20 50 32 56T54 56" fill="none" stroke="#e21932" strokeWidth="5" strokeLinejoin="round"/>
      </>;
    case "FIO":
      return <>
        <path d="M32 2L57 32L32 62L7 32Z" fill="#fff" stroke="#5a268d" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M32 11Q20 23 30 32Q14 18 17 33L24 38L24 32L31 39H26L32 47L38 39H33L40 32V38L47 33Q50 18 34 32Q44 23 32 11Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M20 43H44L32 58Z" fill="#5a268d" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "ROM":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#961734" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M9 12Q32 5 55 12V36H9Z" fill="#ffab24" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M12 29L21 17L30 20L47 16L53 22L47 25L45 34H40V26L28 28L25 35H20L21 26Z" fill="#422834" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <text x="32" y="46" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="11" fill="#ffc634" letterSpacing="-.6">ROMA</text>
      </>;
    case "PAR":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#fff" stroke="#10275c" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M24 8V53M9 26H35" fill="none" stroke="#101321" strokeWidth="7" strokeLinejoin="round"/>
        <path d="M35 7L54 10V41L35 56Z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M36 16H54M36 28H54M36 40H52" fill="none" stroke="#10275c" strokeWidth="6" strokeLinejoin="round"/>
      </>;
    case "BOL":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#192e51" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M14 21V43M26 21V54" fill="none" stroke="#e21932" strokeWidth="7" strokeLinejoin="round"/>
        <path d="M32 22H55V37L32 56Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M41 22V49M32 33H54" fill="none" stroke="#e21932" strokeWidth="5" strokeLinejoin="round"/>
        <text x="32" y="18" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="13" fill="#fff" letterSpacing="-.6">BFC</text>
      </>;
    case "OL":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#10275c" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M8 9H56V21H8Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <text x="32" y="44" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="25" fill="#fff" letterSpacing="-.6">OL</text>
        <path d="M22.0 29.0L23.6 32.9L27.7 33.1L24.5 35.8L25.5 39.9L22.0 37.6L18.5 39.9L19.5 35.8L16.3 33.1L20.4 32.9Z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "OM":
      return <>
        <circle cx="32" cy="37" r="19" fill="none" stroke="#05a6ce" strokeWidth="5"/>
        <path d="M5 51L15 20L32 49L49 20L59 51" fill="none" stroke="#05a6ce" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M32.0 0.0L34.3 5.8L40.6 6.2L35.8 10.2L37.3 16.3L32.0 13.0L26.7 16.3L28.2 10.2L23.4 6.2L29.7 5.8Z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "LIL":
      return <>
        <path d="M3 12L48 5L61 34L33 60L3 45Z" fill="#e21932" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M10 17L25 22L41 14L39 24L53 34L40 42L31 37L14 44Z" fill="#10275c" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <circle cx="33" cy="28" r="3" fill="#fff" stroke="none" strokeWidth="0"/>
      </>;
    case "RBL":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#fff" stroke="#10275c" strokeWidth="3" strokeLinejoin="round"/>
        <circle cx="32" cy="32" r="14" fill="#ffc634" stroke="none" strokeWidth="1"/>
        <path d="M6 16L18 21L25 32L31 25L29 41L14 33L9 40L11 25ZM58 16L46 21L39 32L33 25L35 41L50 33L55 40L53 25Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <text x="32" y="51" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="13" fill="#10275c" letterSpacing="-.6">RB</text>
      </>;
    case "B04":
      return <>
        <path d="M8 7L20 11L12 23L22 35L10 51H3L9 34L3 22ZM56 7L44 11L52 23L42 35L54 51H61L55 34L61 22Z" fill="#e21932" stroke="#101321" strokeWidth="2" strokeLinejoin="round"/>
        <circle cx="32" cy="32" r="17" fill="#fff" stroke="#101321" strokeWidth="2"/>
        <path d="M17 32H47M32 17V47" fill="none" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M15 47H49V60H15Z" fill="#ffc634" stroke="#101321" strokeWidth="2" strokeLinejoin="round"/>
        <text x="32" y="58" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="13" fill="#101321" letterSpacing="-.6">04</text>
      </>;
    case "NEW":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#101321" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M17 10V45M27 8V55M37 8V55M47 10V45" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M5 15L2 32L10 48M59 15L62 32L54 48" fill="none" stroke="#70cefa" strokeWidth="4" strokeLinejoin="round"/>
        <path d="M21 4H43V18H21Z" fill="#637085" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M32.0 5.0L33.6 8.9L37.7 9.1L34.5 11.8L35.5 15.9L32.0 13.6L28.5 15.9L29.5 11.8L26.3 9.1L30.4 8.9Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "AVL":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#98d7fa" stroke="#68173b" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M21 19L28 21L34 16L43 22L48 28L41 30L40 39L32 47L21 43L24 37L16 36L21 31L15 27L23 26Z" fill="#791c44" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M46.0 9.0L47.6 12.9L51.7 13.1L48.5 15.8L49.5 19.9L46.0 17.6L42.5 19.9L43.5 15.8L40.3 13.1L44.4 12.9Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "BHA":
      return <>
        <circle cx="32" cy="32" r="30" fill="#0054aa" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#0054aa" stroke="#fff" strokeWidth="2"/>
        <path d="M10 34Q16 23 32 30Q47 20 56 23L39 34L45 39L31 37L17 42L23 35Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "WHU":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#7d1534" stroke="#70cefa" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M17 16L47 46M47 16L17 46M10 23L24 9M40 9L54 23" fill="none" stroke="#ffc634" strokeWidth="5" strokeLinejoin="round"/>
      </>;
    case "HSV":
      return <>
        <path d="M2 10H62V54H2Z" fill="#0061c3" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M32 11L53 32L32 53L11 32Z" fill="#fff" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M32 20L44 32L32 44L20 32Z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "BMG":
      return <>
        <path d="M32 2L57 32L32 62L7 32Z" fill="#101321" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <text x="32" y="42" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="30" fill="#fff" letterSpacing="-.6">B</text>
      </>;
    case "SVW":
      return <>
        <path d="M32 2L57 32L32 62L7 32Z" fill="#07834a" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <text x="32" y="40" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="25" fill="#fff" letterSpacing="-.6">W</text>
      </>;
    case "S04":
      return <>
        <circle cx="32" cy="32" r="30" fill="#0061c3" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="23" fill="#fff" stroke="none" strokeWidth="1"/>
        <text x="25" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="31" fill="#0061c3" letterSpacing="-.6">S</text>
        <text x="40" y="46" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="16" fill="#0061c3" letterSpacing="-.6">04</text>
      </>;
    case "ICON":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#101321" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M32.0 10.0L37.2 22.9L51.0 23.8L40.4 32.7L43.8 46.2L32.0 38.8L20.2 46.2L23.6 32.7L13.0 23.8L26.8 22.9Z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "SHA":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#fb7516" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M18 22L46 47M46 22L18 47M12 27L24 15M40 15L52 27" fill="none" stroke="#101321" strokeWidth="6" strokeLinejoin="round"/>
      </>;
    case "CLU":
      return <>
        <circle cx="32" cy="32" r="30" fill="#fff" stroke="#ffc634" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#101321" stroke="#ffc634" strokeWidth="2"/>
        <path d="M20 17V47M32 12V52M44 17V47" fill="none" stroke="#0061c3" strokeWidth="7" strokeLinejoin="round"/>
      </>;
    case "RAN":
      return <>
        <circle cx="32" cy="32" r="30" fill="#0061c3" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#fff" strokeWidth="2"/>
        <path d="M21 19L28 21L34 16L43 22L48 28L41 30L40 39L32 47L21 43L24 37L16 36L21 31L15 27L23 26Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "RCD":
      return <>
        <circle cx="32" cy="37" r="23" fill="#e21932" stroke="#ffc634" strokeWidth="3"/>
        <text x="32" y="47" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="27" fill="#ffc634" letterSpacing="-.6">M</text>
        <path d="M13 17L10 5L22 10L32 2L42 10L54 5L51 17Z" fill="#e21932" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M15 19H49" fill="none" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
      </>;
    case "OSA":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#10275c" stroke="#e21932" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M13 17L10 5L22 10L32 2L42 10L54 5L51 17Z" fill="#e21932" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M15 19H49" fill="none" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <text x="32" y="41" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="19" fill="#fff" letterSpacing="-.6">CA</text>
      </>;
    case "NIC":
      return <>
        <path d="M3 8L29 19H35L61 8L55 38H9Z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M14 17H50V45L32 61L14 45Z" fill="#e21932" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M23 18V50M32 18V57M41 18V50" fill="none" stroke="#101321" strokeWidth="5" strokeLinejoin="round"/>
      </>;
    case "BOU":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#b50522" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M17 10V45M27 8V55M37 8V55M47 10V45" fill="none" stroke="#101321" strokeWidth="6" strokeLinejoin="round"/>
        <circle cx="42" cy="16" r="10" fill="#fff" stroke="#101321" strokeWidth="1"/>
        <path d="M16 47Q10 30 26 21L40 34L31 35L29 45Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "GET":
      return <>
        <circle cx="32" cy="32" r="30" fill="#0061c3" stroke="#e21932" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#e21932" strokeWidth="2"/>
        <path d="M19 18H32V45H19ZM32 18H46V45H32Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M36 18V44M43 18V44" fill="none" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M25 20V42M20 30H31" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round"/>
      </>;
    case "TFC":
      return <>
        <circle cx="32" cy="32" r="30" fill="#512880" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#512880" stroke="#fff" strokeWidth="2"/>
        <text x="32" y="46" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="38" fill="#fff" letterSpacing="-.6">T</text>
      </>;
    case "BŞK":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#123463" stroke="#ff7413" strokeWidth="3" strokeLinejoin="round"/>
        <text x="32" y="46" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="42" fill="#ff7413" letterSpacing="-.6">B</text>
      </>;
    case "SAM":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#e21932" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <text x="32" y="45" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="39" fill="#fff" letterSpacing="-.6">S</text>
        <path d="M47.0 7.0L48.6 10.9L52.7 11.1L49.5 13.8L50.5 17.9L47.0 15.6L43.5 17.9L44.5 13.8L41.3 11.1L45.4 10.9Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "GÖZ":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#ffc634" stroke="#b00023" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M8 12L15 8L53 43L45 50Z" fill="#b00023" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <text x="32" y="44" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="33" fill="#101321" letterSpacing="-.6">G</text>
      </>;
    case "KON":
      return <>
        <circle cx="32" cy="32" r="30" fill="#009b61" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#fff" strokeWidth="2"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M24 15c2 0 3 1 3 3l-2 1v3c5-2 11-5 17-8-1 5-3 8-6 10h4c-2 4-5 6-8 7h3c-3 3-6 3-10 3l3 8-7-4-7 4 3-8c-4 0-7 0-10-3h3c-3-1-6-3-8-7h4c-3-2-5-5-6-10 6 3 12 6 17 8v-3c0-2 1-4 3-4z" fill="#009b61" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "RİZ":
      return <>
        <circle cx="32" cy="32" r="30" fill="#087d3c" stroke="#70cefa" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#70cefa" stroke="#70cefa" strokeWidth="2"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M37 12c2 18-6 28-19 26l-5 6-2-2 5-6C12 22 22 14 37 12z" fill="#075734" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "KAS":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#10275c" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M22 14a3 3 0 1 1 4 0v3h6v3h-6v18c5-1 8-4 9-8l-4 1 7-8 3 10-3-1c-2 8-8 11-14 13-6-2-12-5-14-13l-3 1 3-10 7 8-4-1c1 4 4 7 9 8V20h-6v-3h6z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
        <path d="M32.0 7.0L33.6 10.9L37.7 11.1L34.5 13.8L35.5 17.9L32.0 15.6L28.5 17.9L29.5 13.8L26.3 11.1L30.4 10.9Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "ALA":
      return <>
        <circle cx="32" cy="32" r="30" fill="#f37808" stroke="#009b61" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#009b61" strokeWidth="2"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M13 40V14h5v4h4v-4h4v4h4v-4h5v11l-3 2v13h-5v-7c0-4-6-4-6 0v7z" fill="#009b61" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "GFK":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#101321" stroke="#e21932" strokeWidth="3" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M24 15c2 0 3 1 3 3l-2 1v3c5-2 11-5 17-8-1 5-3 8-6 10h4c-2 4-5 6-8 7h3c-3 3-6 3-10 3l3 8-7-4-7 4 3-8c-4 0-7 0-10-3h3c-3-1-6-3-8-7h4c-3-2-5-5-6-10 6 3 12 6 17 8v-3c0-2 1-4 3-4z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
        <text x="32" y="18" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="12" fill="#fff" letterSpacing="-.6">GFK</text>
      </>;
    case "GB":
      return <>
        <circle cx="32" cy="32" r="30" fill="#101321" stroke="#e21932" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#e21932" strokeWidth="2"/>
        <path d="M14 23L48 41M14 41L48 23" fill="none" stroke="#e21932" strokeWidth="6" strokeLinejoin="round"/>
        <circle cx="32" cy="32" r="7" fill="#101321" stroke="none" strokeWidth="1"/>
      </>;
    case "ERZ":
      return <>
        <circle cx="32" cy="32" r="30" fill="#0061c3" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#fff" strokeWidth="2"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M7 39l13-23 6 10 4-6 11 19z" fill="#0061c3" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "ÇOR":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#e21932" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M24 15c2 0 3 1 3 3l-2 1v3c5-2 11-5 17-8-1 5-3 8-6 10h4c-2 4-5 6-8 7h3c-3 3-6 3-10 3l3 8-7-4-7 4 3-8c-4 0-7 0-10-3h3c-3-1-6-3-8-7h4c-3-2-5-5-6-10 6 3 12 6 17 8v-3c0-2 1-4 3-4z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "KOC":
      return <>
        <circle cx="32" cy="32" r="30" fill="#009b61" stroke="#101321" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#101321" strokeWidth="2"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M22 14a3 3 0 1 1 4 0v3h6v3h-6v18c5-1 8-4 9-8l-4 1 7-8 3 10-3-1c-2 8-8 11-14 13-6-2-12-5-14-13l-3 1 3-10 7 8-4-1c1 4 4 7 9 8V20h-6v-3h6z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "EYP":
      return <>
        <circle cx="32" cy="32" r="30" fill="#60278c" stroke="#ffc634" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#60278c" stroke="#ffc634" strokeWidth="2"/>
        <text x="32" y="44" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="31" fill="#ffc634" letterSpacing="-.6">E</text>
      </>;
    case "AMD":
      return <>
        <circle cx="32" cy="32" r="30" fill="#009b61" stroke="#e21932" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#e21932" strokeWidth="2"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M13 40V14h5v4h4v-4h4v4h4v-4h5v11l-3 2v13h-5v-7c0-4-6-4-6 0v7z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "BRE":
      return <>
        <circle cx="32" cy="32" r="30" fill="#e21932" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#fff" strokeWidth="2"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M24 17c6 0 9 6 9 11s-4 11-9 13c-5-2-9-8-9-13s3-11 9-11zM15 25h18v4H15zM17 34h14v3H17zM19 18C8 8 6 22 15 23zM29 18C40 8 42 22 33 23z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "SB29":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#e21932" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <text x="32" y="29" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="23" fill="#fff" letterSpacing="-.6">SB</text>
        <text x="32" y="46" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="17" fill="#fff" letterSpacing="-.6">29</text>
      </>;
    case "COV":
      return <>
        <circle cx="32" cy="32" r="30" fill="#70cefa" stroke="#10275c" strokeWidth="2"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M13 40V14h5v4h4v-4h4v4h4v-4h5v11l-3 2v13h-5v-7c0-4-6-4-6 0v7z" fill="#10275c" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
        <path d="M8 43Q20 38 32 43T55 43" fill="none" stroke="#fff" strokeWidth="4" strokeLinejoin="round"/>
      </>;
    case "CRY":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#0061c3" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M17 10V45M27 8V55M37 8V55M47 10V45" fill="none" stroke="#e21932" strokeWidth="6" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M24 15c2 0 3 1 3 3l-2 1v3c5-2 11-5 17-8-1 5-3 8-6 10h4c-2 4-5 6-8 7h3c-3 3-6 3-10 3l3 8-7-4-7 4 3-8c-4 0-7 0-10-3h3c-3-1-6-3-8-7h4c-3-2-5-5-6-10 6 3 12 6 17 8v-3c0-2 1-4 3-4z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "EVE":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#00329c" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M13 40V14h5v4h4v-4h4v4h4v-4h5v11l-3 2v13h-5v-7c0-4-6-4-6 0v7z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
        <text x="32" y="49" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="10" fill="#fff" letterSpacing="-.6">1878</text>
      </>;
    case "FUL":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#fff" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M24 8H40V55L32 59L24 55Z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <text x="32" y="41" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="24" fill="#e21932" letterSpacing="-.6">F</text>
      </>;
    case "HUL":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#ffae14" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M21 19L28 21L34 16L43 22L48 28L41 30L40 39L32 47L21 43L24 37L16 36L21 31L15 27L23 26Z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M14 11L21 18M29 8L32 16M49 12L43 19" fill="none" stroke="#101321" strokeWidth="4" strokeLinejoin="round"/>
      </>;
    case "IPS":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#0061c3" stroke="#e21932" strokeWidth="3" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M9 14c1 10 7 11 12 11h6c5 0 11-1 12-11 6 9 1 17-8 17l-3 11h-8l-3-11c-9 0-14-8-8-17z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
        <text x="32" y="19" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="13" fill="#fff" letterSpacing="-.6">ITFC</text>
      </>;
    case "LEE":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#fff" stroke="#0061c3" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M11 14L32 49L53 14" fill="none" stroke="#ffc634" strokeWidth="8" strokeLinejoin="round"/>
        <text x="32" y="30" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="22" fill="#10275c" letterSpacing="-.6">L</text>
      </>;
    case "SUN":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#e21932" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M17 10V45M27 8V55M37 8V55M47 10V45" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M6 21H58V42H6Z" fill="#101321" stroke="#ffc634" strokeWidth="2" strokeLinejoin="round"/>
        <text x="32" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" fill="#ffc634" letterSpacing="-.6">AFC</text>
      </>;
    case "RSO":
      return <>
        <circle cx="32" cy="39" r="21" fill="#ab662d" stroke="#ffc634" strokeWidth="2"/>
        <path d="M4 28L53 16L59 37L10 48Z" fill="#0061c3" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <path d="M15 27L20 44M29 24L34 41M43 20L48 38" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M13 17L10 5L22 10L32 2L42 10L54 5L51 17Z" fill="#e21932" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M15 19H49" fill="none" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
      </>;
    case "SEV":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#fff" stroke="#e21932" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M15 27V43M26 26V53M37 26V54M48 27V44" fill="none" stroke="#e21932" strokeWidth="6" strokeLinejoin="round"/>
        <text x="32" y="22" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="16" fill="#e21932" letterSpacing="-.6">SFC</text>
        <circle cx="32" cy="32" r="6" fill="#101321" stroke="#fff" strokeWidth="1"/>
      </>;
    case "CEL":
      return <>
        <path d="M29 3H35V17H60L54 24H35V53L32 62L29 53V24H9L4 17H29Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <circle cx="32" cy="32" r="16" fill="#70cefa" stroke="#e21932" strokeWidth="2"/>
        <path d="M13 17L10 5L22 10L32 2L42 10L54 5L51 17Z" fill="#e21932" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M15 19H49" fill="none" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <text x="32" y="42" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="24" fill="#10275c" letterSpacing="-.6">C</text>
      </>;
    case "ESP":
      return <>
        <circle cx="32" cy="36" r="23" fill="#0061c3" stroke="#e21932" strokeWidth="4"/>
        <path d="M21 21V51M32 16V56M43 21V51" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M13 17L10 5L22 10L32 2L42 10L54 5L51 17Z" fill="#e21932" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M15 19H49" fill="none" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
      </>;
    case "ALV":
      return <>
        <circle cx="32" cy="32" r="30" fill="#0061c3" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#fff" strokeWidth="2"/>
        <path d="M18 19H47L30 31L46 42H18Z" fill="#0061c3" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "ELC":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#fff" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M6 21H58V42H6Z" fill="#009b61" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <text x="32" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" fill="#fff" letterSpacing="-.6">ECF</text>
      </>;
    case "LEV":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#0061c3" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M17 10V45M27 8V55M37 8V55M47 10V45" fill="none" stroke="#b50022" strokeWidth="6" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M24 22l2-4 2 6c5-7 10-8 15-7-3 3-4 8-3 12-3-2-6-1-7 3-3-3-6-2-9 4-3-6-6-7-9-4-1-4-4-5-7-3 1-4 0-9-3-12 5-1 10 0 15 7l2-6z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "MAL":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#70cefa" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M17 10V45M27 8V55M37 8V55M47 10V45" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M6 21H58V42H6Z" fill="#0061c3" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <text x="32" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" fill="#fff" letterSpacing="-.6">MCF</text>
      </>;
    case "DEP":
      return <>
        <circle cx="32" cy="32" r="30" fill="#0061c3" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#fff" strokeWidth="2"/>
        <path d="M8 12L15 8L53 43L45 50Z" fill="#0061c3" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M13 17L10 5L22 10L32 2L42 10L54 5L51 17Z" fill="#e21932" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M15 19H49" fill="none" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
      </>;
    case "RAC":
      return <>
        <circle cx="32" cy="32" r="26" fill="#fff" stroke="#009b61" strokeWidth="4"/>
        <path d="M8 12L15 8L53 43L45 50Z" fill="#009b61" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M13 17L10 5L22 10L32 2L42 10L54 5L51 17Z" fill="#e21932" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M15 19H49" fill="none" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
      </>;
    case "BER":
      return <>
        <circle cx="32" cy="32" r="30" fill="#101321" stroke="#0061c3" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#0061c3" stroke="#0061c3" strokeWidth="2"/>
        <path d="M15 35L30 20L42 21L48 33H42L39 39L42 49L22 46L30 34Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "CAG":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#10275c" stroke="#e21932" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M12 18H52V41L32 53L12 41Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M32 18V52M12 32H52" fill="none" stroke="#e21932" strokeWidth="5" strokeLinejoin="round"/>
      </>;
    case "COM":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#10275c" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M9 20c6-8 11 5 17-1s10-5 13 0c-4-2-7 0-10 3-7 6-12-5-20-2zM9 30c6-8 11 5 17-1s10-5 13 0c-4-2-7 0-10 3-7 6-12-5-20-2z" fill="#70cefa" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "FRO":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#ffc634" stroke="#0061c3" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M21 19L28 21L34 16L43 22L48 28L41 30L40 39L32 47L21 43L24 37L16 36L21 31L15 27L23 26Z" fill="#0061c3" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "GEN":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#10275c" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M32 6L56 10V34L48 46L32 59Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <path d="M21 19L28 21L34 16L43 22L48 28L41 30L40 39L32 47L21 43L24 37L16 36L21 31L15 27L23 26Z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "LAZ":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#70cefa" stroke="#10275c" strokeWidth="3" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M24 15c2 0 3 1 3 3l-2 1v3c5-2 11-5 17-8-1 5-3 8-6 10h4c-2 4-5 6-8 7h3c-3 3-6 3-10 3l3 8-7-4-7 4 3-8c-4 0-7 0-10-3h3c-3-1-6-3-8-7h4c-3-2-5-5-6-10 6 3 12 6 17 8v-3c0-2 1-4 3-4z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
        <text x="32" y="45" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="13" fill="#10275c" letterSpacing="-.6">SSL</text>
      </>;
    case "LEC":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#ffc634" stroke="#10275c" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M17 10V45M27 8V55M37 8V55M47 10V45" fill="none" stroke="#e21932" strokeWidth="6" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M24 9l10 13h-5l9 11H27v8h-6v-8H10l9-11h-5z" fill="#10275c" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "MON":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#e21932" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M31 8V57" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M6 21H58V42H6Z" fill="#e21932" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <text x="32" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" fill="#fff" letterSpacing="-.6">ACM</text>
      </>;
    case "SAS":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#009b61" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M17 10V45M27 8V55M37 8V55M47 10V45" fill="none" stroke="#101321" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M6 21H58V42H6Z" fill="#009b61" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <text x="32" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" fill="#fff" letterSpacing="-.6">USS</text>
      </>;
    case "TOR":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#811233" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M9 14c1 10 7 11 12 11h6c5 0 11-1 12-11 6 9 1 17-8 17l-3 11h-8l-3-11c-9 0-14-8-8-17z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "UDI":
      return <>
        <circle cx="32" cy="32" r="30" fill="#101321" stroke="#ffc634" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#ffc634" strokeWidth="2"/>
        <path d="M8 12L15 8L53 43L45 50Z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "VEN":
      return <>
        <circle cx="32" cy="32" r="30" fill="#101321" stroke="#f47b20" strokeWidth="2"/>
        <path d="M12 15L32 52L52 15" fill="none" stroke="#f47b20" strokeWidth="7" strokeLinejoin="round"/>
        <path d="M22 14L32 33L42 14" fill="none" stroke="#009b61" strokeWidth="5" strokeLinejoin="round"/>
      </>;
    case "ANG":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#101321" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M17 10V45M27 8V55M37 8V55M47 10V45" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M6 21H58V42H6Z" fill="#fff" stroke="#101321" strokeWidth="2" strokeLinejoin="round"/>
        <text x="32" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" fill="#101321" letterSpacing="-.6">SCO</text>
      </>;
    case "AUX":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#fff" stroke="#0061c3" strokeWidth="3" strokeLinejoin="round"/>
        <text x="32" y="37" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="19" fill="#0061c3" letterSpacing="-.6">AJA</text>
        <path d="M32.0 10.0L33.6 13.9L37.7 14.1L34.5 16.8L35.5 20.9L32.0 18.6L28.5 20.9L29.5 16.8L26.3 14.1L30.4 13.9Z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "HAC":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#10275c" stroke="#70cefa" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M32 7L54 10V37L32 57Z" fill="#70cefa" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M11 32c4 1 7 0 9-3-1-8 4-13 10-12 3 0 4 2 5 4l6 1-6 3c0 8-6 13-13 12l-9 4 4-7z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "RCL":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#ffc634" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M32 7L54 10V37L32 57Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <text x="32" y="37" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" fill="#101321" letterSpacing="-.6">RCL</text>
      </>;
    case "LOR":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#ff8416" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M9 20c6-8 11 5 17-1s10-5 13 0c-4-2-7 0-10 3-7 6-12-5-20-2zM9 30c6-8 11 5 17-1s10-5 13 0c-4-2-7 0-10 3-7 6-12-5-20-2z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "PFC":
      return <>
        <circle cx="32" cy="32" r="30" fill="#10275c" stroke="#70cefa" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#10275c" stroke="#70cefa" strokeWidth="2"/>
        <path d="M29 14H35L48 44L32 38L16 44Z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "REN":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#e21932" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M24 15c2 0 3 1 3 3l-2 1v3c5-2 11-5 17-8-1 5-3 8-6 10h4c-2 4-5 6-8 7h3c-3 3-6 3-10 3l3 8-7-4-7 4 3-8c-4 0-7 0-10-3h3c-3-1-6-3-8-7h4c-3-2-5-5-6-10 6 3 12 6 17 8v-3c0-2 1-4 3-4z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "STR":
      return <>
        <circle cx="32" cy="32" r="30" fill="#0061c3" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#fff" strokeWidth="2"/>
        <path d="M8 12L15 8L53 43L45 50Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M11 32c4 1 7 0 9-3-1-8 4-13 10-12 3 0 4 2 5 4l6 1-6 3c0 8-6 13-13 12l-9 4 4-7z" fill="#10275c" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "TRO":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#0061c3" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M6 21H58V42H6Z" fill="#fff" stroke="#0061c3" strokeWidth="2" strokeLinejoin="round"/>
        <text x="32" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" fill="#0061c3" letterSpacing="-.6">EST</text>
      </>;
    case "LMF":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#e21932" stroke="#ffc634" strokeWidth="3" strokeLinejoin="round"/>
        <text x="32" y="42" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="25" fill="#ffc634" letterSpacing="-.6">LM</text>
      </>;
    case "SGE":
      return <>
        <circle cx="32" cy="32" r="30" fill="#e21932" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#e21932" stroke="#fff" strokeWidth="2"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M24 15c2 0 3 1 3 3l-2 1v3c5-2 11-5 17-8-1 5-3 8-6 10h4c-2 4-5 6-8 7h3c-3 3-6 3-10 3l3 8-7-4-7 4 3-8c-4 0-7 0-10-3h3c-3-1-6-3-8-7h4c-3-2-5-5-6-10 6 3 12 6 17 8v-3c0-2 1-4 3-4z" fill="#fff" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "SCF":
      return <>
        <circle cx="32" cy="32" r="30" fill="#fff" stroke="#101321" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#101321" strokeWidth="2"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M11 32c4 1 7 0 9-3-1-8 4-13 10-12 3 0 4 2 5 4l6 1-6 3c0 8-6 13-13 12l-9 4 4-7z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "M05":
      return <>
        <circle cx="32" cy="32" r="30" fill="#e21932" stroke="#fff" strokeWidth="2"/>
        <text x="32" y="43" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="31" fill="#fff" letterSpacing="-.6">05</text>
      </>;
    case "TSG":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#0061c3" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <text x="32" y="33" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="19" fill="#fff" letterSpacing="-.6">TSG</text>
        <text x="32" y="47" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="11" fill="#fff" letterSpacing="-.6">1899</text>
      </>;
    case "VfB":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#fff" stroke="#101321" strokeWidth="3" strokeLinejoin="round"/>
        <text x="32" y="29" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="21" fill="#e21932" letterSpacing="-.6">VfB</text>
        <path d="M18 37H46M23 45H41" fill="none" stroke="#101321" strokeWidth="4" strokeLinejoin="round"/>
      </>;
    case "FCA":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#fff" stroke="#009b61" strokeWidth="3" strokeLinejoin="round"/>
        <text x="32" y="23" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="17" fill="#e21932" letterSpacing="-.6">FCA</text>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M37 12c2 18-6 28-19 26l-5 6-2-2 5-6C12 22 22 14 37 12z" fill="#009b61" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "FCU":
      return <>
        <circle cx="32" cy="32" r="26" fill="#e21932" stroke="#ffc634" strokeWidth="4"/>
        <path d="M6 21H58V42H6Z" fill="#e21932" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <text x="32" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" fill="#fff" letterSpacing="-.6">FCU</text>
      </>;
    case "KÖL":
      return <>
        <circle cx="32" cy="32" r="30" fill="#e21932" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#fff" strokeWidth="2"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M9 14c1 10 7 11 12 11h6c5 0 11-1 12-11 6 9 1 17-8 17l-3 11h-8l-3-11c-9 0-14-8-8-17z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
      </>;
    case "SVE":
      return <>
        <circle cx="32" cy="32" r="30" fill="#fff" stroke="#101321" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#101321" stroke="#101321" strokeWidth="2"/>
        <text x="32" y="40" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="22" fill="#fff" letterSpacing="-.6">SV</text>
      </>;
    case "SCP":
      return <>
        <circle cx="32" cy="32" r="30" fill="#0061c3" stroke="#101321" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#101321" strokeWidth="2"/>
        <text x="32" y="40" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="22" fill="#101321" letterSpacing="-.6">07</text>
      </>;
    case "AJAX":
      return <>
        <circle cx="32" cy="32" r="30" fill="#fff" stroke="#e21932" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#e21932" strokeWidth="2"/>
        <path d="M18 36L28 16L41 21L46 29L39 26L35 44L24 42L29 31Z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "PSV":
      return <>
        <ellipse cx="32" cy="32" rx="30" ry="23" fill="#fff" stroke="#ba961f" strokeWidth="3"/>
        <path d="M16 17V47M27 11V53M38 11V53M49 17V47" fill="none" stroke="#e21932" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M6 21H58V42H6Z" fill="#fff" stroke="#101321" strokeWidth="2" strokeLinejoin="round"/>
        <text x="32" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" fill="#101321" letterSpacing="-.6">PSV</text>
      </>;
    case "POR":
      return <>
        <circle cx="32" cy="32" r="30" fill="#0061c3" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#0061c3" stroke="#fff" strokeWidth="2"/>
        <path d="M23 17V47M41 17V47" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round"/>
        <circle cx="32" cy="32" r="10" fill="#e21932" stroke="#ffc634" strokeWidth="2"/>
      </>;
    case "SCPOR":
      return <>
        <path d="M6 8Q32 -2 58 8V32Q57 51 32 62Q7 51 6 32Z" fill="#009b61" stroke="#fff" strokeWidth="3" strokeLinejoin="round"/>
        <path d="M10 17H54M9 29H55M13 41H51" fill="none" stroke="#fff" strokeWidth="6" strokeLinejoin="round"/>
        <path d="M21 19L28 21L34 16L43 22L48 28L41 30L40 39L32 47L21 43L24 37L16 36L21 31L15 27L23 26Z" fill="#ffc634" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
      </>;
    case "SLB":
      return <>
        <circle cx="32" cy="32" r="30" fill="#e21932" stroke="#ffc634" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#ffc634" strokeWidth="2"/>
        <g transform="translate(3 1) scale(1.2)">
        <path d="M24 15c2 0 3 1 3 3l-2 1v3c5-2 11-5 17-8-1 5-3 8-6 10h4c-2 4-5 6-8 7h3c-3 3-6 3-10 3l3 8-7-4-7 4 3-8c-4 0-7 0-10-3h3c-3-1-6-3-8-7h4c-3-2-5-5-6-10 6 3 12 6 17 8v-3c0-2 1-4 3-4z" fill="#101321" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        </g>
        <path d="M6 21H58V42H6Z" fill="#e21932" stroke="#fff" strokeWidth="2" strokeLinejoin="round"/>
        <text x="32" y="38" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="18" fill="#fff" letterSpacing="-.6">SLB</text>
      </>;
    case "FEY":
      return <>
        <circle cx="32" cy="32" r="30" fill="#101321" stroke="#ffc634" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#ffc634" strokeWidth="2"/>
        <path d="M32 11A21 21 0 0 0 32 53Z" fill="#e21932" stroke="none" strokeWidth="1" strokeLinejoin="round"/>
        <text x="32" y="44" textAnchor="middle" fontFamily="Arial, sans-serif" fontWeight="900" fontSize="32" fill="#101321" letterSpacing="-.6">F</text>
      </>;
    case "CELT":
      return <>
        <circle cx="32" cy="32" r="30" fill="#009b61" stroke="#fff" strokeWidth="3"/>
        <circle cx="32" cy="32" r="22" fill="#fff" stroke="#fff" strokeWidth="2"/>
        <circle cx="24" cy="24" r="8" fill="#009b61" stroke="none" strokeWidth="0"/>
        <circle cx="40" cy="24" r="8" fill="#009b61" stroke="none" strokeWidth="0"/>
        <circle cx="24" cy="40" r="8" fill="#009b61" stroke="none" strokeWidth="0"/>
        <circle cx="40" cy="40" r="8" fill="#009b61" stroke="none" strokeWidth="0"/>
      </>;
    default: return null;
  }
}
