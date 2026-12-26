import { type Stamp, stamps } from '../core/journal'

// Small block prints on paper. Each chapter has a landscape and its own inks.
// The artwork is constant SVG data; saved entries contain only a timestamp.
const milk = '#fff8df',
  ink = '#294a50',
  red = '#bc4837',
  gold = '#edaa52',
  jade = '#388576'
const palettes: Record<string, [string, string, string]> = {
  island: ['#9bd8d7', '#5ca5a6', '#285d64'],
  station: ['#425f83', '#93afc7', '#243d52'],
  courtyard: ['#f1d6a2', '#bf8759', '#733f2e'],
  highland: ['#b0d9df', '#86aa67', '#426750'],
}
const path = (fill: string, d: string) => `<path fill="${fill}" d="${d}"/>`
const line = (d: string, width = 1.5, color = ink) =>
  `<path fill="none" stroke="${color}" stroke-width="${width}" d="${d}"/>`
const dot = (x: number, y: number, r: number, c: string) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const place = (move: string, drawing: string) => `<g transform="${move}">${drawing}</g>`
const repeat = (count: number, draw: (i: number) => string) =>
  Array.from({ length: count }, (_, i) => draw(i)).join('')
const rays = (count: number, drawing: string) =>
  repeat(count, (i) => place(`rotate(${(i * 360) / count} 50 50)`, drawing))
const glints = (color: string) => line('M9 78h13m-6 6h17m37 1h10m-6-7h16M33 90h20', 1.6, color)
const gulls = line('M12 32q4-3 8 0 2-5 8-5m-5-8q4-3 7 0 2-4 6-4', 1.7)
const flakes = repeat(13, (i) => dot(6 + ((i * 41) % 89), 5 + ((i * 23) % 73), i % 3 === 0 ? 1.45 : 0.83, milk))
const fir =
  path(ink, 'M0 0l-8 18h4l-7 11h5l-8 12h12v5h4v-5h12l-8-12h5L4 18h4Z') +
  path('#e8f3eb', 'M0 0l-8 18 8-6 8 6ZM-4 18l-7 11 11-6 11 6-7-11-4 3Z')
const mill =
  path(milk, 'M32 80l7-41h22l8 41z') +
  path(red, 'M35 39q15-28 30 0z') +
  path(ink, 'M45 80V70q5-8 10 0v10') +
  line('M35 61h30', 3) +
  place(
    'rotate(-32 50 45)',
    repeat(4, (i) =>
      place(
        `rotate(${i * 90} 50 45)`,
        line('M50 45V9', 2.6) + path('#ffedc5', 'M50 10h7v26h-7z') + line('M50 10h7v26h-7z', 1),
      ),
    ),
  ) +
  dot(50, 45, 4, red)

const lighthouse =
  path(milk, 'M33 84l7-48h20l7 48z') +
  path(red, 'M39 43h22l2 13H37zm-3 24h28l2 12H34zM35 24l15-12 15 12Z') +
  path(ink, 'M39 24h22v12H39zM46 84v-8q4-6 8 0v8') +
  line('M34 36h32M50 23V9', 2.7) +
  path(gold, 'M42 26h16v8H42Z') +
  line('M50 27v8M50 61v3', 2) +
  dot(50, 8, 2, red)
const bridge =
  path('#b6462a', 'M0 65Q40 38 95 61v7Q45 45 0 72Z') +
  line('M0 54Q40 27 95 50M0 61Q40 34 95 57', 2, red) +
  repeat(7, (i) => {
    const x = i * 14 + 4,
      y = 36 + (i - 3) ** 2 * 1.22
    return line(`M${x} ${y}v19`, 2.8, red) + dot(x, y, 2, gold)
  })

const landscapes: Record<string, string> = {
  island:
    dot(102, 21, 13, '#fff0b5') +
    path('#639597', 'M0 43l27-12 16 4 16 11 30 4v18H0Z') +
    path('#4b9e9c', 'M0 47h160v33H0Z') +
    glints(milk) +
    line('M12 60h27m11 9h35m-26-13h36', 2, '#e7f3d8') +
    place('translate(84 -2)scale(.72)', lighthouse) +
    path('#436950', 'M52 80l29-9 26-16 26-2 27-10v37Z') +
    path('#83a454', 'M81 72l26-19 24-4 29-8v9L103 61z') +
    place('translate(32 -4)', gulls),
  station:
    dot(32, 19, 7, milk) +
    path('#7399ad', 'M0 51L43 26l21 14L94 9l39 26 27-12v57H0Z') +
    path('#dfebed', 'M61 39L94 9l21 19-20-7-5 5-5-2ZM0 65q84-13 160-11v26H0Z') +
    path('#783f38', 'M52 40h71v24H52Z') +
    path(ink, 'M42 42l14-14h62l14 14z') +
    line('M45 39l10-11h64l10 11', 4, milk) +
    repeat(5, (i) => path('#ffcf7e', `M${58 + i * 13} 45h8v11h-8Z`)) +
    place('translate(28 18)scale(1.18)', fir) +
    place('translate(140 24)', fir) +
    flakes,
  courtyard:
    dot(57, 21, 14, '#fff6d2') +
    path('#bbae81', 'M0 43l37-19 31 18 68-15 24 6v47H0Z') +
    path('#709588', 'M0 55h160v25H0Z') +
    glints(milk) +
    path('#8d4731', 'M89 62V30h6v32Zm37 0V30h6v32ZM86 52h49v10H86Z') +
    path(ink, 'M72 37Q93 32 99 18h23q5 13 26 19z') +
    line('M76 36h68', 3) +
    bridge +
    repeat(11, (i) => dot((i * 17) % 47, (i * 31) % 33, 10, [red, '#ee9236', '#ca5b2a'][i % 3])),
  highland:
    path('#759aa0', 'M0 50L42 9l29 25 21-16 43 24 25-13v51H0Z') +
    path('#fffbea', 'M13 38L42 9l26 23-21-10-4 7-6-6zM68 36l24-18 15 9-16-2z') +
    path('#a8be69', 'M0 50Q59 33 160 65v15H0Z') +
    path('#547d59', 'M0 80Q92 35 160 51v29Z') +
    place('translate(65 -3)scale(.83)', mill) +
    repeat(16, (i) => dot((i * 47) % 158, 69 + ((i * 13) % 11), 1.75, i % 2 ? milk : gold)),
}
export function landscape(id: string) {
  return `<svg viewBox="0 0 160 80" aria-hidden="true" fill="none" stroke-linejoin="round" stroke-linecap="round">
    <path d="M0 0h160v80H0Z" fill="${palettes[id][0]}"/>${landscapes[id]}</svg>`
}

// Reuse the scenery in miniature, with individual motifs for the things a visitor did.
const cone =
  path('#6b4538', 'M0-21C-16-11-20 18 0 21C20 17 16-9 0-21') +
  repeat(5, (i) => line(`M-9 ${-8 + 5 * i}l5 3 5-3 5 3 4-3`, 2.3, '#d59c68'))
const mushroom =
  path(milk, 'M-2-28Q-3-15-6-2q6 5 12 0L3-28Z') +
  path(red, 'M-18-24C-13-50 14-48 19-25Q4-19-18-24') +
  dot(-6, -34, 3.2, milk) +
  dot(5, -29, 2.4, milk)
const koi =
  path(milk, 'M-2 12C-20 1-11-28 0-31C16-28 16 6 2 14L11 29 1 26-6 30Z') +
  path('#de532e', 'M-9-19Q-2-36 7-23L0-14ZM-10-7Q3-20 9-12Q11 6-9-1ZM-4 6L6 4 0 15Z') +
  dot(-7, -19, 1.6, ink) +
  dot(7, -19, 1.6, ink)
const snowman =
  dot(50, 84, 24, milk) +
  dot(50, 49, 23, milk) +
  line('M32 69L20 60M69 70l19-13m-11 8 8-1', 3, '#7e5336') +
  path('#c7393b', 'M20 64Q6 52 16 47Q20 44 23 52Q31 47 26 61Z') +
  place(
    'rotate(-8 50 32)',
    path(red, 'M25 35q4-31 25-25 20 1 24 25Z') +
      path('#9e3339', 'M23 26h53v11H23Z') +
      dot(41, 11, 6, milk) +
      repeat(6, (i) => line(`M${27 + 8 * i} 31.5l3-3 3 3-3 3z`, 1.1, milk)),
  ) +
  dot(42, 47, 2.3, ink) +
  dot(58, 47, 2.3, ink) +
  dot(35, 53, 2.5, '#efa089') +
  dot(65, 53, 2.5, '#efa089') +
  path('#ef8a32', 'M53 49l-13 5 13 1Z') +
  line('M44 57q6 5 12 0', 1.6) +
  path(red, 'M30 62Q51 72 69 61l2 8-7 3 5 20-10 1-5-19Q39 75 28 70Z') +
  line('M59 88l9-2', 2, milk) +
  dot(46, 82, 3, ink)
const drawings: Record<Stamp, string> = {
  skip:
    gulls + path('#388998', 'M0 52Q35 48 100 53V100H0Z') +
    repeat(3, i => place(`translate(${20 + 30 * i} ${76 - 8 * i})`,
      line('M-14 0a14 3 0 1 0 28 0a14 3 0 1 0-28 0M-6-6l-5-7m10 6 -1-12m6 11 4-6', 2, milk))) +
    line('M17 57q12-31 29-5M51 48q11-24 24-7', 1.6) + path(ink, 'M65 35l14-4 5 4-14 5Z'),
  mist:
    path('#97bac6', 'M13 13H87V85H13Z') + flakes +
    line('M13 85V13H87V85ZM8 86h84M50 13v69', 5, '#79432f') +
    line('M28 33q8-8 12 0m19 0q8-8 12 0M29 51Q49 78 71 51', 5, milk) +
    dot(25, 46, 3, red) + dot(74, 46, 3, red),
  sweep:
    line('M74 9L40 61', 6, '#824125') +
    path(gold, 'M39 44L57 55 45 91Q23 89 10 69Z') +
    line('M31 52l22 14M36 47l20 12', 4, red) +
    line('M33 58L17 74m21-13L26 81m18-17-9 21M49 67l-6 18', 1.7, '#975034') +
    path(red, 'M68 76L53 66 64 65 63 52 73 60 82 47 83 62 94 62 78 76Z') + line('M77 62L65 86', 2),
  bubbles:
    place('translate(0 44) scale(.54)', mill) +
    repeat(3, i => place(['translate(58 35)', 'translate(79 68) scale(.52)', 'translate(23 24) scale(.4)'][i],
      dot(0, 0, 24, '#6bbac1') + line('M-24 0A24 24 0 0 1 24 0', 4, milk) +
      line('M24 0A24 24 0 0 1-24 0', 4, '#ee9e84') + line('M-16 -5Q-15-12-6-16', 4, milk) + dot(12, 10, 3, gold))),
  boat:
    gulls +
    path(ink, 'M13 60L88 57 74 73H31Z') +
    path(milk, 'M16 60h68l-4 6H25Z') +
    path(red, 'M31 58V39h35l9 19ZM25 38H71V34H25Z') +
    path(ink, 'M36 43h9v9h-9zm13 0h9v9h-9zm13 0h4l4 9h-8Z') +
    line('M50 34V13', 2) +
    path(red, 'M51 12l16 5-16 6Z') +
    glints(milk),
  beacon: gulls + lighthouse + path(jade, 'M0 96L23 81 51 79 69 76 100 84v16H0Z'),
  easel:
    line('M30 88L49 14 71 88M50 62v21M16 67h68', 5, '#855638') +
    path(milk, 'M18 25h64v39H18Z') +
    path('#75b9c2', 'M22 29h56v31H22Z') +
    path('#487862', 'M22 54l15-11 16 10 8-8 17 8v7H22Z') +
    dot(65, 36, 5, milk) +
    line('M69 67l15-31', 3, red) +
    line('M85 35l3-8', 4),
  bottle:
    place(
      'rotate(27 50 50)',
      path('#357980', 'M39 17h22v19q8 2 8 11v35q-16 7-38 0V47q0-8 8-11Z') +
        path('#7cc3b7', 'M43 21h13v19q9 3 9 7v32H36V47q0-5 7-7Z') +
        path(milk, 'M38 51l14-9 11 29-12 5Z') +
        path(red, 'M44 63l14-8 2 5-14 7Z') +
        dot(52, 60, 4, red) +
        path('#98623e', 'M42 10h16v10H42Z') +
        line('M39 22h22M40 30h20M36 50v15', 2.3, milk),
    ) + glints(milk),
  shell:
    path('#ca7761', 'M39 79L14 50Q2 42 16 32Q21 19 33 21Q45 9 53 17Q66 10 73 22Q86 20 89 36Q96 43 87 54L61 79Z') +
    repeat(9, (i) =>
      place(
        `rotate(${-56 + i * 14} 50 76)`,
        path(i % 2 ? '#f6ae83' : milk, 'M50 76Q43 42 46 25Q50 20 54 25Q57 46 50 76'),
      ),
    ) +
    path(red, 'M50 69l19 12H31Z') +
    dot(71, 70, 12, milk) +
    dot(68, 66, 3, 'white'),
  snowman,
  star:
    line('M50 0v24', 2, gold) +
    rays(8, path('#ffdf91', 'M50 50L42 33 50 10 58 33Z') + path('#ec9e40', 'M50 50V10L58 33Z')) +
    dot(50, 50, 8, milk),
  letter: place(
    'rotate(-11 50 50)',
    path('#fff1ce', 'M16 29H84V72H16Z') +
      line('M16 72L49 44 84 72M16 29L50 54 84 29', 2, '#b3815a') +
      path(milk, 'M16 29L50 52 84 29Z') +
      dot(50, 53, 8, red) +
      dot(50, 53, 4.5, '#e67450') +
      path('#468073', 'M68 33h12v14H68Z') +
      dot(74, 39, 3, milk),
  ),
  roast:
    line('M36 38q-8-8-1-18m14 17q9-10 0-23m15 24q-5-6 0-13', 2.3, milk) +
    path('#753749', 'M15 76Q13 47 51 42Q72 41 84 31Q96 65 55 76Q34 85 15 76Z') +
    path('#e99a43', 'M20 71Q22 57 54 48L80 38Q68 67 20 71Z') +
    path('#ffe094', 'M33 65Q42 51 70 46Q55 61 33 65Z') +
    line('M20 78q18 7 48-8', 2, red),
  cones:
    line('M20 20q22 1 53 19M38 25l-1 19M69 37l-4 18', 3, '#805242') +
    repeat(5, (i) => line(`M${42 + 6 * i} ${27 + i * 2}l5-14m-5 14 13-6`, 3, '#76ad91')) +
    place('translate(36 57)rotate(21)', cone) +
    place('translate(65 65)rotate(-19)', cone) +
    dot(33, 22, 4, red) +
    dot(39, 17, 4, '#ec673e'),
  koi:
    path('#589892', 'M0 0H100V100H0Z') +
    line('M5 40Q21 12 47 15M56 90Q83 88 93 56', 1.7, '#9cd1ba') +
    place('translate(36 44)rotate(32)', koi) +
    place('translate(66 57)rotate(207)scale(.86)', koi) +
    glints(milk),
  wheel:
    rays(12, line('M50 50V19', 2.5, '#774832') + path('#9c6537', 'M46 10h9v14h-9Z')) +
    '<circle cx="50" cy="50" r="28" stroke="#a85730" fill="none" stroke-width="6"/>' +
    dot(50, 50, 9, ink) +
    dot(50, 50, 4, gold) +
    glints(milk),
  swing:
    line('M26 17l4 50M74 14l-6 53', 2.8, '#79523e') +
    line('M21 68h56', 7, '#97512d') +
    line('M0 29Q67 2 100 15', 6, '#654637') +
    repeat(15, (i) => dot(7 + ((i * 23) % 90), 6 + ((i * 17) % 19), 4 + (i % 5), [red, gold, '#d96633'][i % 3])) +
    path(red, 'M40 53l-3-10 7 2 6-10 2 9 10-2-3 7 5 3-14 6z'),
  maple:
    place(
      'rotate(-21 50 50)',
      path('#be4026', 'M51 76L13 61 25 54 8 30 34 42 31 24 43 32 50 5 59 33 69 22 66 44 94 30 77 55 89 60Z') +
        line('M51 89L50 26M24 46l26 24 27-24', 2, '#f48d3f'),
    ) + glints(milk),
  mushrooms:
    place('translate(51 80)scale(1.52)', mushroom) +
    place('translate(24 81)rotate(-18)', mushroom) +
    place('translate(78 83)rotate(15)scale(.78)', mushroom) +
    line('M19 85l-9-11m6 10 1-18m65 19 9-11', 3, jade),
  seeds:
    line('M26 96Q50 73 43 44', 3, jade) +
    path(jade, 'M34 82Q6 76 15 60Q31 69 34 82M37 80Q52 56 67 66Z') +
    place(
      'translate(43 42)scale(.78)translate(-50 -50)',
      rays(19, line('M50 50V17m-6-3 6 6 6-6', 2.3, milk)) + dot(50, 50, 8, gold),
    ) +
    line('M70 33l9-9m-5-7 5 7 9-1m-9 34 4-11m-7-4 7 4 7-6', 2, milk),
  kite:
    line('M49 50q27 25-7 27T23 93', 2, ink) +
    path(red, 'M55 10L89 35 49 70 17 29Z') +
    path('#fff4c7', 'M55 10L51 32 17 29ZM51 32L49 70 89 35Z') +
    line('M55 10L49 70M17 29L89 35') +
    path(red, 'M33 72l13 12 1-10-14 8ZM19 80l12 13-15-2 16-7Z'),
  pinwheel:
    line('M50 46v51', 4, '#826544') +
    place(
      'rotate(16 50 50)',
      repeat(4, (i) =>
        place(
          `rotate(${i * 90} 50 50)`,
          path([red, jade, gold, '#5f7c9c'][i], 'M50 50L22 22H54Z') + path(milk, 'M50 50L22 22Q11 50 50 50Z'),
        ),
      ),
    ) +
    dot(50, 50, 5, ink),
  marimba:
    line('M16 40h68M16 68h68', 4, '#5c4032') +
    repeat(
      7,
      (i) =>
        path(i % 2 ? '#b66434' : '#935433', `M${16 + i * 10} ${31 + i}h8v${49 - i * 2}h-8Z`) +
        dot(20 + i * 10, 43, 1.55, milk),
    ) +
    line('M22 11l47 32', 3, ink) +
    dot(69, 43, 6, red),
  plume:
    repeat(3, (i) =>
      place(
        `translate(${14 * i - 15} ${(i % 2) * 11})rotate(${i * 12 - 10} 50 85)`,
        line('M37 98Q44 50 72 17', 2, '#9d783f') +
          repeat(9, (j) => line(`M${51 + j * 2} ${49 - j * 3}l1-13m0 13 10-9`, 2.3, milk)),
      ),
    ) + path('#4d845f', 'M38 87L8 55Q22 59 38 87M48 90Q61 64 82 65Z'),
}

// The same perforated paper edge is used at both sizes.
const paper = path(
  '#fffdf0',
  'M0 0' +
    ['h2a2 2 0 0 0 4 0h2', 'v2a2 2 0 0 0 0 4v2', 'h-2a2 2 0 0 0 -4 0h-2', 'v-2a2 2 0 0 0 0 -4v-2']
      .map((segment) => segment.repeat(15))
      .join('') +
    'Z',
)
export function stampArt(id: Stamp) {
  const [scene] = stamps[id]
  const [sky, base, dark] = palettes[scene]
  const background =
    path(sky, 'M0 0H100V100H0Z') +
    path(base, 'M0 74Q19 68 53 76T100 70V100H0Z') +
    (scene === 'station' ? flakes : dot(76, 23, 11, milk)) +
    drawings[id]
  return `<svg viewBox="0 0 120 120" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round">
    ${paper}
    <svg x="9" y="9" width="102" height="102" viewBox="0 0 100 100">${background}</svg>
    <path d="M8 8h104v104H8Z" stroke="${dark}" stroke-width="1" fill="none"/>
    <path d="M12 12h96v96H12Z" stroke="${milk}" stroke-width=".8" fill="none" opacity=".85"/>
  </svg>`
}
