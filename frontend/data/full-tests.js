const desk = { src: "./assets/study-desk.jpg", alt: "Tai nghe, hai tấm thẻ và một quyển sổ trên mặt bàn." };

export function fullTests(minis) {
  const [s, w, sb, wb] = minis.map(set => set.questions);
  const question = (text, sample, respond) => ({ ...s[2], title: "Trả lời câu hỏi", text, sample, prepare: 3, respond });
  const schedule = (question, sample, prepare, respond) => ({ ...s[3], question, sample, prepare, respond });
  const picture = (photo, text, sample) => ({ ...w[0], photo, text, sample, respond: 480,
    checks: ["Dùng cả hai từ gợi ý, có thể thay đổi dạng từ.", "Viết một câu đúng ngữ pháp và phù hợp với ảnh."] });
  return [
    { id: "full-speaking", mode: "speaking", full: true, label: "Thi thử Speaking · 11 câu", questions: [
      s[0], sb[0], s[1],
      { ...s[1], photo: desk, sample: "A pair of headphones is lying on a purple desk. Two blank cards overlap in front of the headphones. A closed notebook is on the right.",
        checks: ["Giới thiệu bối cảnh trước khi tả đồ vật.", "Mô tả vị trí của ít nhất hai vật trong ảnh."] },
      question("How often do you have lunch with coworkers, and where do you usually go?", "I eat with my team twice a week. We usually walk to a café near the office.", 15),
      question("What time do you prefer to take a lunch break? Why?", "I prefer noon because it gives me time to finish my morning calls before lunch.", 15),
      s[2],
      schedule("When and where does the workshop day begin?", "It begins at nine in the morning in the Main Hall.", 48, 15),
      schedule("I heard Spreadsheet Basics is in Room 106. Is that correct?", "Actually, Spreadsheet Basics is in Room 204. Customer Service is in Room 106.", 3, 15),
      { ...s[3], prepare: 3 }, s[4]
    ] },
    { id: "full-writing", mode: "writing", full: true, label: "Thi thử Writing · 8 câu", questions: [
      picture(w[0].photo, "open / while", w[0].sample),
      picture(desk, "next to / notebook", "The headphones are next to a closed notebook."),
      picture(w[0].photo, "shelf / behind", "There are boxes on the shelves behind the two coworkers."),
      picture(desk, "card / overlap", "The two cards on the desk overlap."),
      picture(w[0].photo, "hold / clipboard", "The woman is holding a clipboard beside her coworker."),
      { ...w[1], respond: 600 }, { ...wb[0], respond: 600 }, { ...w[2], respond: 1800 }
    ] }
  ];
}
