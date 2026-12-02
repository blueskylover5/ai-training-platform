/**
 * Stickers (CHT-11, owner's request of 3 December 2026): big emoticons sent as a message of their
 * own with one click, like the stickers of LINE or KakaoTalk. Each is a single emoji, shown large, so
 * a sticker is simply a one-emoji message. Each has its name for screen readers; all are from Emoji 11
 * (2018) or older, so Windows 10 draws them.
 */
export const stickers: readonly (readonly [string, string])[] = [
  ["😂", "face with tears of joy"],
  ["🥰", "smiling face with hearts"],
  ["😍", "smiling face with heart-eyes"],
  ["😎", "smiling face with sunglasses"],
  ["🤗", "hugging face"],
  ["🥳", "partying face"],
  ["😇", "smiling face with halo"],
  ["🤔", "thinking face"],
  ["😅", "grinning face with sweat"],
  ["😬", "grimacing face"],
  ["😱", "face screaming in fear"],
  ["😭", "loudly crying face"],
  ["😡", "enraged face"],
  ["🤯", "exploding head"],
  ["😴", "sleeping face"],
  ["🙄", "face with rolling eyes"],
  ["👍", "thumbs up"],
  ["👏", "clapping hands"],
  ["🙏", "folded hands"],
  ["💪", "flexed biceps"],
  ["👋", "waving hand"],
  ["🎉", "party popper"],
  ["🔥", "fire"],
  ["❤️", "red heart"],
];

/** A whole emoji: a picture character, or a flag or keycap, with its skin tone, joiners and variation marks. */
const emojiOnly = /^(?:\p{Extended_Pictographic}|\p{Emoji_Modifier}|\p{Regional_Indicator}|[‍️⃣#*0-9])+$/u;
const picture = /\p{Extended_Pictographic}|\p{Regional_Indicator}|⃣/u;

/**
 * How many emoji a message is, when it is nothing but 1 to `max` emoji (spaces allowed); otherwise 0.
 * Such messages, stickers among them, show large without a bubble.
 */
export function bigEmojiCount(body: string, max = 3): number {
  const text = body.trim();
  if (text === "" || typeof Intl.Segmenter !== "function") return 0;
  let count = 0;
  for (const { segment } of new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(text)) {
    if (/^\s+$/u.test(segment)) continue;
    if (!emojiOnly.test(segment) || !picture.test(segment)) return 0;
    if (++count > max) return 0;
  }
  return count;
}

/**
 * The emoji the chat's picker offers (CHT-11, owner's request of 2 December 2026), in groups, each
 * with its name (the Unicode short name), which screen readers say and the pointer shows. All are
 * from Emoji 11 (2018) or older, so Windows 10 draws them too. People can still type any other emoji
 * with their own keyboard.
 */
export const emojiGroups: readonly { label: string; emoji: readonly (readonly [string, string])[] }[] = [
  {
    label: "Smileys",
    emoji: [
      ["😀", "grinning face"],
      ["😄", "grinning face with smiling eyes"],
      ["😁", "beaming face with smiling eyes"],
      ["😂", "face with tears of joy"],
      ["🙂", "slightly smiling face"],
      ["😊", "smiling face with smiling eyes"],
      ["😉", "winking face"],
      ["😍", "smiling face with heart-eyes"],
      ["😎", "smiling face with sunglasses"],
      ["🥳", "partying face"],
      ["😅", "grinning face with sweat"],
      ["🤔", "thinking face"],
      ["😐", "neutral face"],
      ["😕", "confused face"],
      ["😟", "worried face"],
      ["😢", "crying face"],
      ["😭", "loudly crying face"],
      ["😤", "face with steam from nose"],
      ["😡", "enraged face"],
      ["🤯", "exploding head"],
      ["😴", "sleeping face"],
      ["😬", "grimacing face"],
      ["😇", "smiling face with halo"],
      ["🙃", "upside-down face"],
    ],
  },
  {
    label: "Hands",
    emoji: [
      ["👍", "thumbs up"],
      ["👎", "thumbs down"],
      ["👌", "OK hand"],
      ["👏", "clapping hands"],
      ["🙌", "raising hands"],
      ["🙏", "folded hands"],
      ["💪", "flexed biceps"],
      ["👋", "waving hand"],
      ["🤝", "handshake"],
      ["✌️", "victory hand"],
      ["🤞", "crossed fingers"],
      ["👀", "eyes"],
    ],
  },
  {
    label: "Symbols",
    emoji: [
      ["❤️", "red heart"],
      ["💚", "green heart"],
      ["🔥", "fire"],
      ["⭐", "star"],
      ["✨", "sparkles"],
      ["🎉", "party popper"],
      ["✅", "check mark button"],
      ["❌", "cross mark"],
      ["⚠️", "warning"],
      ["❓", "red question mark"],
      ["❗", "red exclamation mark"],
      ["💯", "hundred points"],
      ["💡", "light bulb"],
      ["🚀", "rocket"],
      ["🎯", "bullseye"],
      ["🏆", "trophy"],
    ],
  },
  {
    label: "Work",
    emoji: [
      ["💻", "laptop"],
      ["📝", "memo"],
      ["📎", "paperclip"],
      ["📅", "calendar"],
      ["⏰", "alarm clock"],
      ["⏳", "hourglass not done"],
      ["💰", "money bag"],
      ["💵", "dollar banknote"],
      ["📈", "chart increasing"],
      ["📉", "chart decreasing"],
      ["📧", "e-mail"],
      ["🔒", "locked"],
    ],
  },
];
