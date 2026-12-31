import type { ChatMessage, MemoryPhoto, YouOrMeQuestion } from '../types/experience';

/**
 * =========================================================================
 *  CUSTOMIZE EMAAN & SHEHAR'S NEW YEAR 2027 WORLD HERE
 *  Edit the names, year, letter paragraphs, default captions, or replace
 *  the Polaroid photo URLs below with your own image imports/paths.
 *  Visitors can also upload & replace photos right inside the Memories view!
 * =========================================================================
 */

export const EXPERIENCE_CONFIG = {
  title: 'New Year Surprise',
  year: 2027,
  prevYear: 2026,
  senderName: 'Emaan',
  recipientName: 'Shehar',
  targetDateIso: '2027-01-01T00:00:00',
  openingTagline: 'Something Special Is Waiting For You...',
  openingWelcome: 'Welcome to 2027, Shehar ♡',
  openingCta: 'Enter Our Little World',
  pathwayTitle: 'The Wish Balloons',
  lanternMessage: 'More us, always',
  pierTitle: 'The Sunrise Pier',
  balloonMessage: 'New year, new memories, same favourite person.',
  memoriesHeading: 'Little Moments, Forever Memories',
  letterHeading: 'A Letter For My Favourite Human',
  drawHeading: 'Draw Something From Your Heart',
  drawCompleteMessage: 'Every little line has a meaning. ♡',
  gameHeading: 'You or me?',
  starGameHeading: 'Catch The Stars!',
  gameTarget: 15,
  gameCompleteMessage: "You collected all these stars, but you're still my favourite one. ♡",
  countdownHeading: 'Counting Down To Our New Chapter',
  midnightMainMessage: 'HAPPY NEW YEAR 2027!',
  midnightSubMessage: 'One more year, one more chapter, one more collection of memories together.',
  finaleLine1: 'Some friendships make every year more beautiful.',
  finaleLine2: 'Happy New Year, Shehar!',
  finaleSignature: 'With love, Emaan ♡',
  finaleCta: 'Replay Our Little World',
};

export const LETTER_PARAGRAPHS: string[] = [
  'My Dearest Shehar ♡',
  'Another year is beginning, and I just want you to know how special you are to me.',
  'Thank you for being a part of my life, for all the little moments, the laughter, the memories and everything that makes our friendship so meaningful.',
  'No matter how many new years come and go, I hope we keep creating beautiful memories together.',
  'May 2027 bring you happiness, peace, beautiful surprises and countless reasons to smile.',
  "Here's to another chapter of our story.",
];

export const LETTER_SIGN_OFF = {
  closing: 'With love,',
  name: 'Emaan ♡',
};

const assetUrl = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

export const DEFAULT_MEMORIES: MemoryPhoto[] = [
  {
    id: 'mem-sunset-bench',
    imageUrl: assetUrl('/assets/aistudio/file_00000000b6fc9211b5999eb2538bd22b_414aeebb.png'),
    caption: 'Sunset by the ocean, leaning right into home',
    dateLabel: 'Golden Dusk',
    note: 'A glowing streetlamp, blooming red roses, and the quiet kind of comfort that needs no words.',
    category: 'duo',
    tiltDeg: -2.6,
  },
  {
    id: 'mem-cafe-selfie',
    imageUrl: assetUrl('/assets/aistudio/file_00000000778092119ddf3d41e0516f42_9afd71c9.png'),
    caption: 'Candlelit café selfies & iced drinks with bows',
    dateLabel: 'Café Night',
    note: 'Neon hearts overhead, peace signs ready, and endless laughter across the table.',
    category: 'duo',
    tiltDeg: 2.3,
  },
  {
    id: 'mem-you-and-me',
    imageUrl: assetUrl('/assets/aistudio/file_00000000f29c92088d2fb679eb398643_6301bb21.png'),
    caption: 'You & me — forever my favourite comfort person',
    dateLabel: 'Forever Duo',
    note: 'Velvet blankets, neon glows, and that warm hug that fixes even the longest days.',
    category: 'duo',
    tiltDeg: -1.9,
  },
  {
    id: 'mem-roses-peace',
    imageUrl: assetUrl('/assets/aistudio/file_00000000e7a49208b6f71f2f6b98243f_f2173902.png'),
    caption: 'Red roses, sunglasses & cheeky peace signs',
    dateLabel: 'Rose Garden',
    note: 'Effortlessly cool meets endlessly sweet — the most iconic best-friend contrast.',
    category: 'duo',
    tiltDeg: 3.1,
  },
  {
    id: 'mem-fairy-lights',
    imageUrl: assetUrl('/assets/aistudio/file_0000000071309211862c4111c954a753_277212a2.png'),
    caption: 'Fairy lights, Polaroid walls & best friends forever',
    dateLabel: 'Starry Room',
    note: 'Hanging snapshots of us, warm golden bulbs, and promises kept through every season.',
    category: 'duo',
    tiltDeg: -2.8,
  },
  {
    id: 'mem-lamp-walk',
    imageUrl: assetUrl('/assets/aistudio/file_000000006e88921198382e164ce0c8c5_a20de0dc.png'),
    caption: 'Arm in arm under the golden evening lamp',
    dateLabel: 'Evening Stroll',
    note: 'No matter where the path goes in 2027, we are walking it side by side.',
    category: 'duo',
    tiltDeg: 2.0,
  },
  {
    id: 'mem-back-to-back',
    imageUrl: assetUrl('/assets/aistudio/file_00000000eaf89211af718f928759e6a4_099f8317.png'),
    caption: 'Back-to-back with a bouquet of crimson roses',
    dateLabel: 'Crimson Bloom',
    note: 'Always having each other’s back, shining brightest in the same frame.',
    category: 'duo',
    tiltDeg: -2.2,
  },
  {
    id: 'mem-teddy-velvet',
    imageUrl: assetUrl('/assets/aistudio/file_0000000036cc921188fbfddffe74904c_67892802.png'),
    caption: 'Velvet nights, teddy bear & best-friend stories',
    dateLabel: 'Cozy Chapter',
    note: 'Keeping our favourite Polaroids, little secrets, and late-night giggles forever.',
    category: 'duo',
    tiltDeg: 2.7,
  },
  {
    id: 'mem-shehar-solo',
    imageUrl: assetUrl('/assets/aistudio/file_0000000081809211ae75e7bc280b75b5_64e85aaf.png'),
    caption: 'Shehar ♡ — silver jhumkas & effortless grace',
    dateLabel: 'Shehar Portrait',
    note: 'The kindest heart wrapped in dusty blue florals and timeless sparkle.',
    category: 'portrait',
    tiltDeg: -1.7,
  },
  {
    id: 'mem-emaan-solo',
    imageUrl: assetUrl('/assets/aistudio/file_00000000417892089c5e005958d9a977_faf77c36.png'),
    caption: 'Emaan ♡ — ocean breeze & classic sunglasses',
    dateLabel: 'Emaan Portrait',
    note: 'Quietly making sure every single year feels unforgettable for her best friend.',
    category: 'portrait',
    tiltDeg: 1.9,
  },
];

export const DEFAULT_CHAT_MESSAGES: ChatMessage[] = [
  {
    id: 'msg-1',
    sender: 'Emaan',
    text: 'I built a whole little floating island just for you before midnight hits! Come take a boat ride & watch the clock tower ball drop ♡',
    timestamp: '11:42 PM',
    hearts: 4,
    reactions: { '✨': 2, '🥂': 1 },
  },
  {
    id: 'msg-2',
    sender: 'Shehar',
    text: 'Wait this is actually the sweetest surprise ever... the photo heart on the clock tower is going to make me cry!',
    timestamp: '11:44 PM',
    hearts: 5,
    reactions: { '🎈': 2, '💛': 2 },
  },
  {
    id: 'msg-3',
    sender: 'Emaan',
    text: 'Promise we keep making chaotic memories all through 2027? Leave me a note whenever you want.',
    timestamp: '11:46 PM',
    hearts: 5,
    reactions: { '🤍': 3, '🎆': 1 },
  },
];

export const QUICK_CHAT_PHRASES: string[] = [
  'Hi!',
  'Bestie forever!',
  'Hug me!',
  'Haha!',
  'Come with me!',
  "Let's dance!",
  'So proud of you!',
  'Happy 2027!',
];

export const QUICK_REACTION_EMOJIS: string[] = ['❤️', '✨', '🥰', '😂', '🎆', '🫶'];

export const YOU_OR_ME_QUESTIONS: YouOrMeQuestion[] = [
  {
    id: 'q-1',
    question: 'Who is more likely to dance when nobody is watching?',
    emaanNote: 'Caught dancing with headphones on!',
    sheharNote: 'Definitely starts the midnight dance party!',
  },
  {
    id: 'q-2',
    question: 'Who sends the longest voice notes at 2 AM?',
    emaanNote: 'Has a whole podcast ready every night!',
    sheharNote: 'One story somehow takes 12 minutes!',
  },
  {
    id: 'q-3',
    question: 'Who is always suggesting spontaneous snacks or coffee?',
    emaanNote: 'Two lattes is always a good idea!',
    sheharNote: 'Already ordering before anyone asks!',
  },
  {
    id: 'q-4',
    question: 'Who laughs the hardest at terrible jokes?',
    emaanNote: 'Can barely finish the punchline!',
    sheharNote: 'Wheezing before the joke even lands!',
  },
  {
    id: 'q-5',
    question: 'Who takes the cutest Polaroid memories?',
    emaanNote: 'Always capturing every little moment!',
    sheharNote: 'Natural aesthetic director!',
  },
];
