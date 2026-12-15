// Authoring format for Parts 3, 4 and 7. Newlines separate independent sets.
// / separates turns, ^ separates readings. A table follows # in graphic items.
// Each prompt is followed by its key and three alternatives in display-neutral order.
function parse(row, part) {
  const [source, ...items] = row.split("|");
  const group = { part, title: ({3:"Hội thoại",4:"Bài nói ngắn",7:"Đọc hiểu"})[part] };
  const [text, chart] = part === 7 ? [source] : source.split("#");
  if (chart) group.graphic = chart.split(";").map(line => line.split(","));
  if (part === 7) {
    group.docs = text.split("^").map(document => {
      const split = document.indexOf(":");
      return [document.slice(0, split), document.slice(split+1).trim().replaceAll("/", "\n")];
    });
  } else {
    group.audio = text.split("/");
    if (text.includes("C:")) {
      group.speakers = group.audio.map(line => "ABC".indexOf(line[0]));
      group.audio = group.audio.map(line => line.slice(2).trim());
    }
  }
  group.questions = items.map(item => {
    const [prompt, ...options] = item.split(";");
    const [answer, ...others] = options;
    const graphic = prompt.startsWith("*");
    const [choice, explanation] = answer.split("~");
    const why = explanation || (graphic ? "Đối chiếu bảng với thông tin trong bài nghe." :
      part === 7 ? "Đối chiếu các chi tiết trong văn bản." : "Đối chiếu với lời thoại bên cạnh.");
    return {prompt: (graphic ? "Look at the graphic. " + prompt.slice(1) : prompt) + "?", choices: [choice, ...others],
      why: why + " " + choice + ".", skill: graphic ? "Đọc bảng khi nghe" : /suggest|imply|implied|likely|probably|infer|mean|indicate/i.test(prompt) ?
        "Suy luận" : part === 7 && group.docs.length > 1 ? "Đối chiếu văn bản" :
        /purpose|mainly|primarily|main topic|about|advertised/.test(prompt) ? "Ý chính" : "Chi tiết" };
  });
  return group;
}
export function sets(data, part) {
  return data.trim().split("\n").map(row => parse(row, part));
}
