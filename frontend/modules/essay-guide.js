import { byId, element } from "./common.js";

const steps = [
  ["Mở bài", "Nêu vấn đề và lập trường của bạn."],
  ["Thân bài 1", "Giải thích lý do đầu tiên và cho một ví dụ cụ thể."],
  ["Thân bài 2", "Phát triển một lý do khác và nêu chi tiết hỗ trợ."],
  ["Phản biện (tùy chọn)", "Nêu một ý kiến khác và giải thích cách bạn trả lời."],
  ["Kết luận", "Nhắc lại lập trường và kết nối với hai lý do chính."]
];

export function essayGuide(answer) {
  const guide = byId("essay-guide");
  const fields = steps.map(([title, cue]) => {
    const label = element("label", title);
    const field = element("textarea");
    Object.assign(field, { lang: "en", rows: 3, maxLength: answer.maxLength });
    label.append(element("small", cue, "practice-note"), field);
    guide.append(label);
    return field;
  });
  let active = false;

  function fromAnswer() {
    const parts = answer.value.split(/\n\s*\n/);
    fields.forEach((field, index) => {
      field.value = index < fields.length - 1 ? parts[index] ?? "" : parts.slice(index).join("\n\n");
    });
  }

  const status = element("p", "", "practice-note");
  status.setAttribute("role", "status");
  guide.append(status);
  for (const field of fields) field.oninput = () => {
    const combined = fields.map(part => part.value.trim()).filter(Boolean).join("\n\n");
    if (combined.length > answer.maxLength) {
      status.textContent = "Bài đã vượt giới hạn. Hãy rút ngắn nội dung để cập nhật bản nháp.";
      return;
    }
    status.textContent = "";
    active = true;
    answer.value = combined;
    answer.dispatchEvent(new Event("input"));
  };
  guide.ontoggle = () => { if (guide.open && !active) fromAnswer(); };
  answer.addEventListener("input", () => {
    if (fields.map(part => part.value.trim()).filter(Boolean).join("\n\n") === answer.value) return;
    active = false;
    if (guide.open) fromAnswer();
  });

  return {
    display(visible, editable) {
      guide.hidden = !visible;
      fields.forEach(field => { field.disabled = !editable; });
    },
    restore(sections) {
      active = Array.isArray(sections) && sections.length === fields.length && sections.every(value => typeof value === "string");
      guide.open = active;
      status.textContent = "";
      if (active) fields.forEach((field, index) => { field.value = sections[index]; });
    },
    snapshot() { return active ? fields.map(field => field.value.trim()) : undefined; }
  };
}
