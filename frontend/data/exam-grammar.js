const sentences = [
  ["The new printer is considerably more ------- than the old one.","efficient efficiency efficiently efficiencies","Sau more và trước than cần tính từ so sánh."],
  ["Please review the lease ------- before signing it.","carefully careful care caring","Trạng từ bổ nghĩa cho review."],
  ["The gallery will remain closed ------- the renovations are complete.","until during throughout within","Until nối với mệnh đề chỉ mốc kết thúc."],
  ["All expenses must be ------- by the department head.","approved approve approving approval","Bị động sau must be dùng quá khứ phân từ."],
  ["------- the heavy rain, the event attracted hundreds of visitors.","Despite Although Because Even","Despite đi với cụm danh từ diễn tả sự nhượng bộ."],
  ["The employee ------- suggested the new schedule received a bonus.","who whose whom which","Đại từ quan hệ làm chủ ngữ chỉ người."],
  ["Ms. Chen has worked in sales ------- 2018.","since for during while","Since đứng trước mốc thời gian bắt đầu."],
  ["A detailed ------- of the benefits is available on request.","description describe descriptive descriptively","Sau mạo từ và tính từ cần danh từ số ít."],
  ["The director asked supervisors to submit ------- reports by Friday.","their theirs them they","Trước reports cần tính từ sở hữu."],
  ["If demand for bicycles increases, we ------- another branch.","will open|opened|have opened|opening","Điều kiện có thể xảy ra dùng will ở mệnh đề chính."],
  ["Neither the manager nor the assistants ------- available yesterday.","were was is be","Động từ hòa hợp với assistants ở gần nhất và yesterday chỉ quá khứ."],
  ["We look forward to ------- you at the expo.","seeing see seen saw","To trong look forward to là giới từ, theo sau là V-ing."],
  ["The class was canceled ------- a lack of registrations.","because of|even though|whereas|so that","Because of nêu nguyên nhân trước cụm danh từ."],
  ["Each of the packages ------- a unique identification number.","has have having are","Chủ ngữ each dùng động từ số ít."],
  ["By the time we arrived at the theater, the guests ------- already left.","had have are will","Hành động đã kết thúc trước một mốc quá khứ."],
  ["Visitors may choose ------- a guided tour or a short film.","either neither both whether","Cấu trúc either A or B."],
  ["The discussion was postponed so ------- everyone could attend.","that as far much","So that giới thiệu mệnh đề chỉ mục đích."],
  ["Only employees with written ------- may enter the lab.","permission permitted permissible permissibly","Written permission là sự cho phép bằng văn bản."],
  ["The desk should be delivered ------- three business days of payment.","within among toward onto","Within chỉ thời hạn tối đa."],
  ["Of all the models we tested, this one was the ------- reliable.","most more much many","The most tạo dạng so sánh nhất."],
  ["Please ------- the invitation so that we know you have received it.","acknowledge recruit manufacture commute","Acknowledge là xác nhận đã nhận được."],
  ["We need to ------- the license because the current one expires tomorrow.","renew attend weigh borrow","Renew là gia hạn trước khi hết hiệu lực."],
  ["The shuttle service is free of ------- for registered members.","charge fare costed fee","Free of charge nghĩa là miễn phí."],
  ["The board will ------- a decision about the merger after reviewing the figures.","make perform do hold","Cụm make a decision nghĩa là đưa ra quyết định."],
  ["The sofa was sold at a ------- of twenty percent.","discount salary invoice deposit","At a discount là bán giảm giá."],
  ["The company plans to ------- three more drivers to handle the increased workload.","hire deliver attend repair","Hire chỉ việc tuyển nhân sự."],
  ["To avoid delays, please ------- your appointment at least a week in advance.","book print grow operate","Book là đặt chỗ hoặc hẹn trước."],
  ["The new equipment complies ------- all local safety regulations.","with from by against","Comply with là tuân thủ."],
  ["Sales of coffee rose ------- after the advertising campaign.","sharply sharp sharpen sharpness","Trạng từ sharply diễn tả mức tăng mạnh."],
  ["Please contact our office if you require any ------- information.","additional addition add additionally","Additional là tính từ bổ nghĩa cho information."]
];

// Each sentence marks its key in brackets. The other forms in the same row supply distractors.
const families = [
  [
    "Our team will [compete] for a national award in April.",
    "The new supplier offers very [competitive] prices.",
    "Interest in the design [competition] has grown.",
    "The new model is priced [competitively]."
  ],
  [
    "A technician will [inspect] the refrigerator tomorrow.",
    "The equipment passed its final [inspection] yesterday.",
    "The building [inspector] asked to see our permits.",
    "Vehicles must be [inspected] once a year."
  ],
  [
    "The store has been [successful] in attracting local shoppers.",
    "They [successfully] installed the equipment on time.",
    "Our recent [success] is due to excellent teamwork.",
    "With your help, this campaign can [succeed]."
  ],
  [
    "Please [notify] the receptionist when you arrive.",
    "An automatic [notification] will appear on your screen.",
    "We have [notified] all staff of the change.",
    "She left without [notifying] her manager."
  ],
  [
    "The [decision] to move was unexpected.",
    "The board will [decide] the issue tomorrow.",
    "Price was the [decisive] factor in our choice.",
    "The manager acted [decisively] to resolve the dispute."
  ],
  [
    "All staff should treat visitors [politely].",
    "Staff are expected to be courteous and [polite] to every guest.",
    "The clerk was praised for her [politeness] and good manners.",
    "The employee's [rudeness] prompted a formal complaint about his bad manners."
  ],
  [
    "[Although] the room was small, it held all our guests.",
    "[Despite] a shortage of drivers, deliveries continued.",
    "[Unless] you present a receipt, we cannot issue a refund.",
    "[During] the break, refreshments will be served."
  ],
  [
    "The train usually arrives [at] noon.",
    "We receive new stock [on] the first Friday of each month.",
    "The factory was built [in] 1985.",
    "The office will remain closed [until] further notice."
  ],
  [
    "The person [whose] bicycle is outside should move it.",
    "The client for [whom] we prepared this report has arrived.",
    "The candidates, [who] were all qualified, received offers.",
    "The proposal, [which] was revised twice, has been accepted."
  ],
  [
    "The company paid for [her] flight to Paris.",
    "The new office on the left is [hers].",
    "[She] will be attending the trade fair alone.",
    "The director wrote the entire speech [herself]."
  ],
  [
    "Orders are processed [as soon as] payment is received.",
    "We hired extra staff [because of] rising demand.",
    "The new equipment is faster [than] the previous model.",
    "The committee cannot decide [whether] to renew the contract or cancel it."
  ],
  [
    "We have [fewer] chairs than we need.",
    "This model consumes [less] fuel than the old one.",
    "There is too [much] noise in this room.",
    "How [many] invoices are still outstanding?"
  ],
  [
    "The package was [sent] by express mail yesterday.",
    "We expect to [send] the samples next week.",
    "Please avoid [sending] large files by email.",
    "Our office [sends] reminders every month."
  ],
  [
    "The manager [is] reviewing the application right now.",
    "All the meeting rooms [are] currently occupied.",
    "The director [was] away on business last week.",
    "Both candidates [were] interviewed yesterday."
  ],
  [
    "We aim to [reduce] operating costs this year.",
    "The policy led to a significant [reduction] in waste.",
    "Staff members can buy tickets at a [reduced] price.",
    "The team is committed to [reducing] delays."
  ],
  [
    "Please [reserve] a table for six by the window.",
    "You must [attach] a copy of your diploma to the form.",
    "Our courier will [deliver] the parcel to your door.",
    "Please [fasten] your seat belt before takeoff."
  ],
  [
    "The store offers a full [refund] for faulty products.",
    "Please ask the cashier for a printed [receipt] after paying.",
    "A ten percent [discount] applies to all sale items at checkout.",
    "The product comes with a two-year [warranty] covering repairs."
  ],
  [
    "Entry is [restricted] to registered participants.",
    "The meeting was [postponed] until next month.",
    "The factory is [located] near the highway.",
    "A copy of the manual is [enclosed] with this letter."
  ],
  [
    "Our new branch is within walking [distance] of the station.",
    "We will send a reminder in [advance] of the deadline.",
    "The office is closed for routine [maintenance] of the air conditioning system.",
    "All of the machines are in excellent working [condition]."
  ],
  [
    "Please [sign] your name on the dotted line.",
    "The hotel can [accommodate] up to 200 guests overnight.",
    "The board will [appoint] a new chairperson in June.",
    "Can you [translate] this letter into Spanish?"
  ],
  [
    "Applications must be submitted [by] midnight at the latest.",
    "The garage is [between] the bank and the hotel.",
    "The gift was divided equally [among] the five winners.",
    "Please refrain [from] using your phone during the show."
  ],
  [
    "We regret to [inform] you that the flight has been canceled.",
    "For more [information], visit our website.",
    "The guide gave an extremely [informative] presentation.",
    "Keep your supervisor [informed] of any changes."
  ],
  [
    "The new route is [shorter] than the original one.",
    "This is the [shortest] route of all.",
    "We will be with you [shortly].",
    "The shipment fell [short] of our expectations."
  ],
  [
    "Guests are [required] to show identification at check-in.",
    "Basic computer skills are a minimum [requirement] for this job.",
    "Some tasks [require] special training.",
    "The policy [requires] employees to work on site."
  ],
  [
    "The [recent] expansion created ten jobs.",
    "The search feature is [temporarily] unavailable but will be restored tomorrow.",
    "The magazine is published [annually], once each December.",
    "Please write [legibly] so we can read your address."
  ],
  [
    "To [qualify] for a refund, keep your original receipt.",
    "The post requires a formal [qualification] in accounting.",
    "Only [qualified] technicians may perform repairs.",
    "Each finalist must complete a [qualifying] round before the main event."
  ],
  [
    "Our [supplier] delivers fresh vegetables to the kitchen daily.",
    "The [applicant] submitted a résumé for the vacant position.",
    "A [passenger] left a suitcase on the train.",
    "The [tenant] agreed to pay rent on the first of each month."
  ],
  [
    "The hotel has a [convenient] location near the airport.",
    "For your [convenience], we offer online check-in.",
    "The station is [conveniently] located next to the mall.",
    "We apologize for any [inconvenience] caused by the delay."
  ],
  [
    "Please [submit] your application before the closing date.",
    "The plane is scheduled to [depart] from gate six.",
    "The company plans to [expand] into overseas markets.",
    "Please [dispose] of used batteries in the marked container."
  ],
  [
    "The number of orders has [grown] steadily this year.",
    "We expect sales to [grow] next quarter.",
    "The report predicts strong economic [growth] next year.",
    "Demand for our services is [growing] rapidly."
  ]
];

// Vary distractors independently of sentence order to avoid recycling identical choice sets.
const distractors = [
  "competes", "inspecting", "succeeds", "notifies", "deciding", "politer", "Wherever", "onto",
  "where", "they", "apart from", "every", "sender", "being", "reduces", "enroll",
  "inventory", "manufacturing", "arrival", "expand", "across", "informing", "shorten",
  "requiring", "frequent", "qualifies", "passage", "convene", "arrive", "grows"
];

function sentenceSet(form) {
  if (!form) return sentences.map(([prompt, words, why]) => ({
    prompt, choices: words.split(words.includes("|") ? "|" : " "), why
  }));
  return families.map((family, i) => {
    const index = (form - 1 + i) % family.length;
    const choices = family.map(text => text.match(/\[(.+?)\]/)[1]);
    const [key] = choices.splice(index, 1);
    if (index > 0) choices.splice(index - 1, 1, distractors[i]);
    const sentence = family[index];
    return { prompt: sentence.replace("[" + key + "]", "-------"), choices: [key, ...choices],
      why: "Câu hoàn chỉnh khi điền “" + key + "” vào chỗ trống là “" + sentence.replace(/[\[\]]/g, "") + "”" };
  });
}

export function grammar(form) {
  const wordForm = form ? [0,1,2,3,4,5,14,21,24,25,27,29] : [0,1,7,17,28,29];
  const vocabulary = form ? [15,16,17,18,19,26,28] : [20,21,22,23,24,25,26];
  return sentenceSet(form).map((q, i) => {
    q.skill = wordForm.includes(i) ? "Dạng từ" : vocabulary.includes(i) ? "Từ vựng và cụm từ" : "Ngữ pháp";
    return { part: 5, questions: [q] };
  });
}
