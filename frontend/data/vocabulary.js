import { topics } from "./topics.js";
import { practiceTopics } from "./practice-topics.js";
import { b2Decks } from "./b2-decks.js";
import { b1Decks } from "./b1-decks.js";
import { pronunciations } from "./pronunciations.js";
import { foundation } from "./foundation.js";
import { estimatedLevel } from "./levels.js";
import { themeForDeck, workplaceDecks } from "./workplace-decks.js";

export const groups = [
  {
    "id": "s-read",
    "label": "Speaking 1–2 · Đọc thành tiếng",
    "words": [
      [
        "temporarily unavailable",
        "tạm thời không khả dụng",
        "The online booking system is temporarily unavailable."
      ],
      [
        "scheduled maintenance",
        "bảo trì theo lịch",
        "The elevator will close for scheduled maintenance."
      ],
      [
        "on behalf of",
        "thay mặt cho",
        "On behalf of the staff, thank you for visiting."
      ],
      [
        "until further notice",
        "cho đến khi có thông báo mới",
        "The east entrance is closed until further notice."
      ]
    ]
  },
  {
    "id": "s-picture",
    "label": "Speaking 3–4 · Mô tả tranh",
    "words": [
      [
        "in the foreground",
        "ở tiền cảnh",
        "In the foreground, a woman is unpacking a box."
      ],
      [
        "arranged in rows",
        "được xếp thành hàng",
        "The chairs are arranged in rows near the stage."
      ],
      [
        "leaning against",
        "đang tựa vào",
        "A bicycle is leaning against the wall."
      ],
      [
        "side by side",
        "cạnh nhau",
        "Two colleagues are standing side by side at the counter."
      ]
    ]
  },
  {
    "id": "s-respond",
    "label": "Speaking 5–7 · Trả lời câu hỏi",
    "words": [
      [
        "within walking distance",
        "có thể đi bộ tới",
        "The library is within walking distance of my apartment."
      ],
      [
        "on a regular basis",
        "một cách thường xuyên",
        "I use public transportation on a regular basis."
      ],
      [
        "during peak hours",
        "trong giờ cao điểm",
        "I avoid the cafeteria during peak hours."
      ],
      [
        "reasonably priced",
        "có giá hợp lý",
        "I prefer this café because its meals are reasonably priced."
      ]
    ]
  },
  {
    "id": "s-info",
    "label": "Speaking 8–10 · Dùng thông tin cho sẵn",
    "words": [
      [
        "admission fee",
        "phí vào cửa",
        "The admission fee includes access to both workshops."
      ],
      [
        "be scheduled to",
        "được lên lịch để",
        "The keynote is scheduled to begin at nine."
      ],
      [
        "prior registration",
        "đăng ký trước",
        "The afternoon session requires prior registration."
      ],
      [
        "be held in",
        "được tổ chức tại",
        "The reception will be held in the main lobby."
      ]
    ]
  },
  {
    "id": "s-opinion",
    "label": "Speaking 11 · Nêu ý kiến",
    "words": [
      [
        "a practical alternative",
        "một phương án thay thế thiết thực",
        "Cycling is a practical alternative for short trips."
      ],
      [
        "strike a balance",
        "tạo sự cân bằng",
        "Flexible hours help students strike a balance between work and study."
      ],
      [
        "from my perspective",
        "theo quan điểm của tôi",
        "From my perspective, peer feedback helps new employees improve."
      ],
      [
        "make the most of",
        "tận dụng tối đa",
        "A short commute helps me make the most of my mornings."
      ]
    ]
  },
  {
    "id": "w-picture",
    "label": "Writing 1–5 · Viết câu theo tranh",
    "words": [
      [
        "hand out",
        "phát, phân phát",
        "A volunteer is handing out maps to visitors."
      ],
      [
        "next to",
        "ngay bên cạnh",
        "The printer is next to a cabinet full of folders."
      ],
      [
        "while",
        "trong khi",
        "One worker is taking notes while another checks the screen."
      ],
      [
        "be stacked on",
        "được xếp chồng trên",
        "Several boxes are stacked on a wooden shelf."
      ]
    ]
  },
  {
    "id": "w-email",
    "label": "Writing 6–7 · Trả lời email",
    "words": [
      [
        "confirm availability",
        "xác nhận thời gian có thể tham gia",
        "Could you confirm your availability for the workshop?"
      ],
      [
        "make arrangements",
        "thu xếp",
        "We can make arrangements for a larger meeting room."
      ],
      [
        "at your earliest convenience",
        "khi bạn thuận tiện sớm nhất",
        "Please send the revised quote at your earliest convenience."
      ],
      [
        "follow up on",
        "hỏi tiếp về, theo dõi",
        "I am writing to follow up on our booking request."
      ]
    ]
  },
  {
    "id": "w-essay",
    "label": "Writing 8 · Viết bài luận",
    "words": [
      [
        "in the long run",
        "về lâu dài",
        "Investing in staff training reduces costs in the long run."
      ],
      [
        "a significant drawback",
        "một nhược điểm đáng kể",
        "A significant drawback of shared offices is noise."
      ],
      [
        "allocate resources",
        "phân bổ nguồn lực",
        "Universities should allocate resources to practical training."
      ],
      [
        "outweigh the disadvantages",
        "lớn hơn các bất lợi",
        "For commuters, the benefits of flexible hours outweigh the disadvantages."
      ]
    ]
  }
];

export const skillDecks = [...b1Decks, ...b2Decks];
export const subjectDecks = [...workplaceDecks, ...practiceTopics, ...topics, foundation, ...skillDecks];
export const vocabularyDecks = [...groups, ...subjectDecks];
export const vocabulary = vocabularyDecks.flatMap(deck => deck.words.map(([term, meaning, example, exampleVi, ipa, level, referenceLevel]) => ({
  deckId: deck.id, deckLabel: deck.label, term, ipa: ipa ?? pronunciations[term], meaning, example, exampleVi,
  level: level ?? estimatedLevel(deck.id, term), themeId: themeForDeck(deck.id), referenceLevel
})));
export const bilingualExamples = vocabulary.filter(item => item.exampleVi);

export function replaceVocabulary(decks, words) {
  const rows = new Map(decks.map(deck => [deck.id, { id: deck.id, label: deck.label, themeId: deck.themeId, words: [] }]));
  for (const word of words) rows.get(word.deckId).words.push([word.term, word.meaning, word.example, word.exampleVi, word.ipa, word.level, word.referenceLevel]);
  groups.splice(0, groups.length, ...decks.filter(deck => deck.kind === "task").map(deck => rows.get(deck.id)));
  subjectDecks.splice(0, subjectDecks.length, ...decks.filter(deck => deck.kind === "subject").map(deck => rows.get(deck.id)));
  vocabularyDecks.splice(0, vocabularyDecks.length, ...groups, ...subjectDecks);
  vocabulary.splice(0, vocabulary.length, ...words);
  bilingualExamples.splice(0, bilingualExamples.length, ...words.filter(word => word.exampleVi));
}
