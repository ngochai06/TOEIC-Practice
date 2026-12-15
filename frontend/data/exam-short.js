const pictures = `A baker is holding a tray of rolls.|A cake is being sliced.|Several customers are paying.|A woman is washing a pan.
One worker is pointing to a plan.|Both men are putting on helmets.|A ladder is being raised.|Some drawings are hanging on a wall.
A woman is arranging flowers.|A woman is wrapping a gift.|All the vases are empty.|Plants are being watered outdoors.
A man is filling a vehicle with fuel.|A man is polishing the hood.|A car door is wide open.|A driver is changing a tire.
Suitcases are on a baggage carousel.|Travelers are lifting bags.|A runway is covered with luggage.|Chairs are being stacked.
A customer is having his hair cut.|A worker is folding towels.|A customer is opening a bag.|Both men are looking in a mirror.
Bicycles are parked beside a wall.|A cyclist is putting on a helmet.|A path is being paved.|A basket is lying on the ground.
A cashier is holding a scanner.|Some eggs have fallen on the floor.|A counter is being wiped.|A woman is weighing fruit.
A man is reaching up to a light fixture.|A ladder is being folded.|A worker is painting the ceiling.|Someone is wiring a switch near the floor.
People are reading at tables.|A man is replacing books on a shelf.|Lamps are being unpacked.|All the seats are vacant.
Some umbrellas have been folded up.|Customers are seated under umbrellas.|Waiters are serving drinks.|Tables are stacked against a wall.
Workers are pulling on a rope.|A boat is being repainted.|Both men are on board a ship.|A crane is lifting a vehicle.
A mechanic is using a tool on a wheel.|A man is inspecting an engine.|A car is being towed.|A worker is inflating a tire.
A woman is holding a receiver to her ear.|Both hands are on a keyboard.|A woman is filing papers in a cabinet.|A telephone is being repaired.
A forklift is beside stacks of pallets.|A worker is assembling shelves.|Most pallets have been loaded onto trucks.|A warehouse is completely empty.
Some people are boarding a bus.|Passengers are walking away from a station.|A driver is collecting luggage.|Two buses are parked side by side.
A man is taking measurements.|A customer is removing his shirt.|Fabric is being rolled onto a shelf.|A worker is operating a sewing machine.
Water is spraying from a fountain.|Windows are being washed.|A building is under construction.|Some people are swimming.
A worker is straightening bedding.|Pillows are being placed in a closet.|A lamp is being moved.|A woman is drawing the curtains.
A man is sweeping outside a shop.|Plants are being loaded onto a cart.|A man is lowering an awning.|A worker is carrying a bucket.
Microphones are arranged along a table.|Some people are adjusting microphones.|Chairs are being carried out.|A presentation is being projected.
A woman is putting a plant in the ground.|A tree is being cut down.|A gardener is standing on a ladder.|Some fruit is being picked.
A woman is facing a board.|Everyone is seated around a desk.|A screen is being rolled up.|A woman is cleaning a window.
A camera is mounted on a tripod.|A backpack is lying in the water.|A man is folding a map.|A photographer is sitting in a boat.`.split("\n");
const responses = `Wasn't the shipment insured?|Only against damage in transit.|A shipping label.|I'm sure he is.
How far is the gallery from here?|An easy walk across the square.|Fine art, mostly.|It closed early.
I've run out of change.|I can pay by card.|The schedule changed.|It's my turn.
Where's the spare projector cable?|Check inside the carrying case.|On the big screen.|The show starts soon.
Are you joining us for lunch?|I'm waiting for a delivery.|Yes, a joint account.|It serves breakfast.
Who took the minutes yesterday?|Elena typed them up.|About twenty minutes.|The larger room.
Could I have a later checkout?|Let me see if the room is booked.|The check is in the mail.|At the airport counter.
What did the buyer think of our price?|She asked for a better deal.|A prize for the winner.|At the supermarket.
Will the train stop at Belmont?|Only on weekdays.|Please stop the engine.|A training session.
Which printer can handle envelopes?|The one next to accounting.|Write your return address.|Five copies.
My desk faces the afternoon sun.|Would you like some blinds?|Yes, it's my son.|At noon yesterday.
Haven't we met somewhere before?|At the Denver convention, perhaps.|It's a new building.|Four meetings.
Should I peel the apples first?|No, leave the skins on.|A dozen trees.|They appealed the decision.
Why is there a rope across the stairs?|The paint's still wet.|She stared at me.|A long piece.
What if we offered free shipping?|That might attract more orders.|It sailed last week.|No, I'm busy.
When do you expect the lab results?|The technician said Friday.|A successful experiment.|At the front desk.
Did you get a window seat or an aisle seat?|All the seats were taken.|The window is open.|On a desert island.
Who's in charge while the director's away?|Her deputy.|There is no charge.|A one-way fare.
The soup tastes different today.|We switched suppliers.|A different size.|At the soup kitchen.
Can I borrow a pen for a second?|Keep this one.|The second floor.|I'll buy ten.
How did they announce the merger?|In a company-wide email.|Two companies.|It's an emergency.
Do we have to wear those caps?|It's a hygiene rule.|At full capacity.|Some baseball scores.
Why not rent a larger van?|Our budget is tight.|It's a large town.|The rent is due.
Where can I plug this in?|There's an outlet behind you.|An online store.|Turn it off later.
That was quite a presentation.|I liked the charts too.|A birthday present.|She'll arrive tomorrow.
What floor is payroll on now?|They moved to another building.|The floor needs cleaning.|We were paid yesterday.
Would you mind keeping your voice down?|Sorry, I didn't notice the meeting.|I lost my voice last week.|It was a good choice.
Does this bus go downtown?|You'll need to change at Elm.|The town hall is old.|A new business.
Why hasn't the technician arrived?|Have you checked the other entrance?|We ordered two.|Technical support.
I'd like to speak to Ms. Gomez.|May I ask who's calling?|Spanish and French.|An excellent speech.
Can the report wait until Tuesday?|The client needs it today.|A waiting room.|He weighed the box.
How was attendance at the fair?|We ran out of chairs.|It's a fair price.|I'll attend next year.
Where did you have your jacket altered?|At a shop near work.|I wore it yesterday.|No other colors.
Don't forget your security pass.|It's already in my pocket.|I passed the exam.|A secure website.
Would a morning appointment suit you?|Anything before ten.|A navy suit.|The point is clear.
When was the boiler last serviced?|Check the maintenance log.|A service desk.|Boiling water.
Who's going to feed the fish this weekend?|I've asked the neighbor.|At a seafood restaurant.|Only on weekdays.
Isn't this the wrong platform?|Yes, we need number six.|A long journey.|Please fill out the form.
Our subscription is up for renewal.|Let's switch to digital only.|It's upstairs.|A new uniform.
Did you drive here today?|My car is in the shop.|A short drive away.|The driver is new.
How many guests are vegetarian?|I'll check the meal requests.|A vegetable garden.|They visited yesterday.
What does the fee cover?|All lessons and materials.|Cover the furniture.|A monthly bill.
Could you hold the elevator?|Sure, come on in.|We held a reception.|It was elevated.
Which trail is best for beginners?|Follow the green markers.|At the beginning.|A train ticket.
I can't find my boarding pass.|Try looking in the airline app.|On board already.|The board approved it.
Why were the blinds removed?|We're having them cleaned.|I moved last year.|A blind corner.
Have they set a date for the vote?|They're still checking calendars.|A set of keys.|A close result.
Where should returns be delivered?|Use the rear loading dock.|I'll return tomorrow.|A return ticket.
Let's take the scenic route.|Do we have time?|A scene from a play.|A new root system.
How do we know which boxes are fragile?|Look for the red tape.|Use the elevator carefully.|A large warehouse.
Is the museum open on holidays?|Except on New Year's Day.|An open letter.|I'm on holiday.
Whom did you recommend for the position?|My former supervisor.|In an upright position.|A recommendation letter.
Can I try this on?|The fitting rooms are over there.|I'll try harder.|The lights are on.
Where's that noise coming from?|They're drilling upstairs.|A quiet evening.|It came by mail.
Aren't we over budget already?|Finance approved extra funds.|Above the shelf.|Ready by eight.
Do you want your coffee hot or iced?|Actually, I'll have tea.|A cup and saucer.|It's hot outside.
When will you be through with the scanner?|I just have one page left.|Through the lobby.|Yes, a detailed scan.
Our driver needs directions.|I'll send a map.|A driving license.|The director resigned.
Why is the hallway so dark?|A bulb burned out.|A dark blue jacket.|Down the hall.
How soon can you start work?|I need to give two weeks' notice.|I work in sales.|An early start.
Did anyone claim the umbrella?|It's still in lost and found.|A travel claim.|A sunny day.
Could we meet halfway?|There's a café between our offices.|Half a dozen.|Well done, please.
Which room has a view of the harbor?|Ask for a west-facing one.|It was a good review.|A large ship.
We've got too many reservations.|Can we add a second sitting?|A wildlife reserve.|Yes, two tickets.
What size screws do I need?|It depends on the shelf.|A size ten shoe.|Turn right here.
Have you ever been to Seoul?|I grew up there.|It was sold.|A sole owner.
Would you prefer to pay in installments?|No, all at once.|The software is installed.|A paying customer.
Who's responsible for the website?|We use an outside agency.|A rapid response.|A construction site.
How come the gate is locked?|It's a public holiday.|Come right in.|At gate nine.
Is the slide deck finished?|Just the conclusion is missing.|On the upper deck.|A slippery surface.
Can you hear me at the back?|Please use the microphone.|I'll be back soon.|A yearly hearing test.
The copier is leaving streaks.|Maybe the glass needs cleaning.|A copy of my passport.|She leaves at five.
Where do you usually buy flowers?|At the weekend market.|Flour and sugar.|A gardening class.
When should we plant these seeds?|After the last frost.|A manufacturing plant.|Take a seat.
Let's add captions to the video.|That'll help overseas viewers.|The captain agreed.|Video equipment.
How much longer is the warranty valid?|Another six months.|The longer route.|A valid excuse.
Would you take a picture of us?|Where's the shutter button?|An exhibition catalog.|A picture frame.
What made you choose this supplier?|Their delivery record.|Office supplies.|It's made of cotton.
Has your luggage turned up?|They're sending it to my hotel.|Turn up the sound.|A left turn.
I'm having trouble logging in.|Is your caps lock on?|A log cabin.|No trouble at all.
Why didn't you order dessert?|I'm full, thanks.|In alphabetical order.|A sandy desert.
Is there a pharmacy within walking distance?|Just past the traffic lights.|A long-distance call.|A morning walk.
When did they widen this road?|While we were on vacation.|Two lanes wide.|The road to town.
Could I see a menu in English?|Scan the code on the table.|A language lesson.|The main course.
Who's picking up the rental car?|I volunteered to do that.|A parking lot.|The rent is reasonable.
Will you need a hand with those files?|Yes, please take the top pile.|A handwritten note.|A hand signal.
Did the event live up to your expectations?|It was even better than last year.|I live nearby.|An unexpected visitor.
Which account should we charge?|Use the project code on the invoice.|The battery is low.|A bank employee.
Why don't you call ahead?|I already left a message.|A head office.|It was a close call.
Are these samples for sale?|They're for display only.|A sailing trip.|Two sales assistants.
How do you keep track of so many orders?|I've built a spreadsheet.|A running track.|An orderly queue.
The paint still hasn't dried.|Let's leave the windows open.|A famous painter.|Dry cleaning.
Would you like a printed receipt?|An email is fine.|A printer cartridge.|The price went up.
Where's the nearest cash machine?|Inside the grocery store.|Cash is accepted.|A machine operator.
Who designed the new logo?|One of our interns did.|A design award.|A logging company.
Do we have enough ice for tonight?|Another bag wouldn't hurt.|It's a nice evening.|A hockey team.
What happened to the outdoor concert?|They moved it into the gym.|A musical instrument.|An outdoor jacket.
Can the guests park overnight?|They need a permit from reception.|A national park.|It was dark.
Was the parcel sent by sea or air?|The tracking page says air freight.|I can see it.|A portable fan.
I thought we were meeting in person.|The client requested a video call instead.|A personal trainer.|I bought the meat.`.split("\n");

export function shortSets(form) {
  const start = (form - 1) * 6;
  const photos = pictures.slice(start, start + 6).map((row, i) => ({
    part: 1, title: "Mô tả hình", photo: "scene-" + (start + i + 1), questions: [{
      prompt: "Câu nào mô tả đúng hình?", choices: row.split("|"), why: "Chi tiết quan sát được trong ảnh — " + row.split("|")[0]
    }]
  }));
  return photos.concat(responses.slice((form - 1) * 25, form * 25).map(row => {
    const [question, ...choices] = row.split("|");
    return { part: 2, title: "Hỏi đáp", audio: [question], questions: [{
      prompt: "Chọn lời đáp phù hợp nhất.", choices, why: "Đối chiếu ý của “" + question + "” với câu đáp “" + choices[0] + "”"
    }] };
  }));
}
