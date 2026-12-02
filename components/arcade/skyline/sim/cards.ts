// Every event in Skyline. Text follows design/narrative/skyline-story.md.
import type { Card, State } from "./types";

const has = (s: State, f: string) => s.flags.includes(f);
const favour = (s: State) => (s.stats.favours >= 1 ? null : "Needs a favour");
const cash = (n: number) => (s: State) => (s.stats.cash >= n ? null : `Needs ₹${n}L`);
const warm = (s: State, p: keyof State["people"]) => s.people[p].rel >= 1 && !s.people[p].left;

export const CARDS: Card[] = [
  /* ---------------------------- Act 1: the job ---------------------------- */
  {
    id: "badge", act: "job", at: 1, who: "nisha", title: "The badge",
    text: "Your photo is bad. Nisha Rao, your manager, hands it over. \"Floor one. Lifts go up for people with reasons.\"",
    choices: [
      { label: "\"What counts as a reason?\"", say: "\"Good work. And me knowing about it.\" She means both.", fx: { rel: { nisha: 1 } } },
      { label: "\"I'll find one.\"", say: "She almost smiles. Kabir, at the next desk, definitely does.", fx: { seen: 6, rel: { kabir: -1 } } },
      { label: "Just start working", say: "By six o'clock the small bug in front of you is gone.", fx: { work: 9, energy: -4 } },
    ],
  },
  {
    id: "demo", act: "job", at: 2, who: "kabir", title: "First demo",
    text: "Kabir Sethi is showing your fix to the whole floor. \"And this is what we did,\" he says. Nobody asks who we is.",
    choices: [
      { label: "Let it go", say: "It passes. Kabir notices that you noticed.", fx: { rel: { kabir: 1 }, seen: -3, energy: 3 } },
      { label: "Add a detail only you know", say: "Heads turn. It is clear whose fix it was, and that you can be polite about it.", fx: { seen: 11, rel: { kabir: -1 } } },
      { label: "Talk to him alone after", say: "\"Fair,\" he says. \"I owe you one.\" He does seem to mean it.", fx: { favours: 1, energy: -4 } },
    ],
  },
  {
    id: "train", act: "job", at: 3, who: "farah", title: "The late train",
    text: "Farah Ali has been here eleven years. At the station she draws the whole system on a ticket. \"This is the part nobody says.\"",
    choices: [
      { label: "Ask about the system", say: "You miss two trains. It is worth it.", fx: { skill: 12, rel: { farah: 1 }, energy: -6 } },
      { label: "Ask about her", say: "She has an offer letter in her drawer. She has not decided. You promise to say nothing.", fx: { rel: { farah: 1 }, secret: "farah" } },
      { label: "Ask who really decides things", say: "\"Leela decides. Tom knows before she does. Nisha finds out on Monday.\"", fx: { seen: 5, skill: 4 } },
    ],
  },
  {
    id: "outage", act: "job", who: "city", title: "Down at 2 am",
    text: "The main product is down. The on-call phone is not yours, but it is ringing near you.",
    choices: [
      { label: "Pick it up", say: "Back by four. In the morning your name is in the report.", fx: { work: 12, seen: 8, energy: -18 } },
      { label: "Call Farah and help her", say: "She fixes it in twenty minutes and shows you how.", fx: { skill: 8, rel: { farah: 1 }, energy: -9 } },
      { label: "Let it ring", say: "Someone else gets it. You sleep.", fx: { energy: 8, seen: -4 } },
    ],
  },
  {
    id: "credit", act: "job", who: "kabir", title: "A shared slide",
    text: "Kabir wants your numbers for a slide going to Leela. Your name is not on the slide.",
    choices: [
      { label: "Send them with your name in the file", say: "He leaves it in. Maybe he missed it. Maybe not.", fx: { seen: 7 } },
      { label: "Send them and ask for a favour back", say: "\"Done,\" he types, at once.", fx: { favours: 1, rel: { kabir: 1 }, seen: -2 } },
      { label: "Say you need them yourself", say: "He finds worse numbers. He remembers why.", fx: { work: 4, rel: { kabir: -1 } } },
    ],
  },
  {
    id: "gossip", act: "job", who: "kabir", title: "By the coffee machine",
    text: "\"Have you heard about Farah?\" Kabir lowers his voice, which means he wants you to lean in.",
    choices: [
      { label: "Lean in", say: "It is half true. Farah sees you both through the glass.", fx: { rel: { kabir: 1, farah: -1 }, seen: 3 } },
      { label: "Change the subject", say: "He shrugs. Farah hears about it later.", fx: { rel: { farah: 1 } } },
      { label: "\"Ask her yourself.\"", say: "The conversation ends. So does his good mood.", fx: { rel: { kabir: -1, farah: 1 }, seen: 2 } },
    ],
  },
  {
    id: "numbers", act: "job", who: "tom", title: "The wrong total",
    text: "Tom D'Souza from finance is standing by your desk. A report with your team's name on it is off by a lot. It is not your mistake.",
    choices: [
      { label: "Help him trace it", say: "It takes a night. He says thank you twice, which for Tom is a speech.", fx: { rel: { tom: 1 }, energy: -8, favours: 1 } },
      { label: "Show him whose it is", say: "He writes a name down. You feel it being written.", fx: { rel: { tom: 1, kabir: -1 }, seen: 3 } },
      { label: "Say you are busy", say: "He nods. He adds it to the list of people who were busy.", fx: { rel: { tom: -1 }, work: 4 } },
    ],
  },
  {
    id: "lift", act: "job", who: "leela", title: "Nine floors with Leela",
    text: "The vice president, Leela Menon, gets in the lift. \"What are you working on?\" You have nine floors.",
    choices: [
      { label: "One clear sentence", say: "\"Good,\" she says, and asks one question too many. You can answer it.", fx: { rel: { leela: 1 }, seen: 8 } },
      { label: "Give credit to the team", say: "She asks who. You tell her. Two people get thank-you notes.", fx: { rel: { leela: 1, farah: 1 } } },
      { label: "Pitch your own idea", say: "She listens till the doors open. Then she holds them.", odds: 0.5, fx: { rel: { leela: 1 }, idea: 12, seen: 6 }, miss: { say: "The doors open on floor four. \"Send me something,\" she says, already gone.", fx: { seen: -2, idea: 4 } } },
    ],
  },
  {
    id: "weekend", act: "job", who: "you", title: "A free Saturday",
    text: "Nobody needs you today.",
    choices: [
      { label: "Build the thing you keep thinking about", say: "By evening it nearly works.", fx: { idea: 14, energy: -8 } },
      { label: "Sleep, walk, eat well", say: "On Monday you feel like yourself.", fx: { energy: 18 } },
      { label: "Read the old code", say: "You find out why everything is the way it is.", fx: { skill: 9, energy: -3 } },
    ],
  },
  {
    id: "mentee", act: "job", who: "you", title: "The new trainee", when: (s) => s.rung >= 1,
    text: "Someone new stands on floor one, holding a bad photo.",
    choices: [
      { label: "Show them round properly", say: "They write everything down. So did you.", fx: { energy: -6, favours: 1, seen: 3 } },
      { label: "Send them the document", say: "The document is out of date. They find that out alone.", fx: { work: 4 } },
    ],
  },
  {
    id: "reorg", act: "job", at: 7, who: "leela", title: "The reorg",
    text: (s) => `New chart, new boxes. Nisha's team is cut in half. ${s.people.leela.rel >= 1 ? "Leela put your name in the half that stays." : "Nobody told you which half you are in."}`,
    choices: [
      { label: "Back Nisha in public", say: "It costs you with the new people. Nisha will not forget.", fx: { rel: { nisha: 1, leela: -1 }, seen: 4 } },
      { label: "Introduce yourself to the new team", say: "Fresh start, same lift.", fx: { seen: 9, rel: { nisha: -1 } } },
      { label: "Ask Tom what it means", say: "\"If I were planning ahead,\" he says, \"I would plan for quarter ten.\"", fx: { rel: { tom: 1 }, secret: "tom" }, locked: (s) => (s.people.tom.rel >= 1 ? null : "Tom must be Warm") },
    ],
  },
  {
    id: "list", act: "job", at: 10, who: "tom", title: "The list",
    text: (s) =>
      s.people.tom.secret || warm(s, "tom") || warm(s, "nisha")
        ? "Layoffs. You heard a week early, so you had time to be useful and visible."
        : "Layoffs. Nobody told you. All morning the meeting room door opens and closes.",
    choices: [
      { label: "Make sure your work is seen this week", say: "Your name stays off the list.", fx: { seen: 10, energy: -10 } },
      { label: "Speak up for someone on it", say: "It does not change the list. People remember who spoke.", fx: { rel: { farah: 1, tom: 1, leela: -1 }, seen: 4 } },
      { label: "Keep your head down", say: "The floor is half empty by Friday.", fx: { energy: 4, seen: -5 } },
    ],
  },
  {
    id: "offer", act: "job", who: "farah", title: "The drawer", when: (s) => s.people.farah.secret && s.q >= 5,
    text: "Farah's offer letter expires tomorrow. She asks what you would do.",
    choices: [
      { label: "\"Stay. We'll build something.\"", say: "She tears it up slowly. \"I'll hold you to that.\"", fx: { rel: { farah: 1 }, flag: "promise", idea: 6 } },
      { label: "\"Go. You've earned it.\"", say: "She does not go, in the end. She is glad you said it.", fx: { rel: { farah: 1 } } },
      { label: "Tell Nisha", say: "Nisha makes a better offer. Farah works out how she knew.", fx: { rel: { farah: -2, nisha: 1 } } },
    ],
  },
  {
    id: "steal", act: "job", who: "farah", title: "Whose demo was it?", when: (s) => s.q >= 4 && !s.people.kabir.secret,
    text: "An old branch in the code has Kabir's famous demo in it. Every commit is Farah's.",
    choices: [
      { label: "Remember it and say nothing", say: "Now you know something.", fx: { secret: "kabir" } },
      { label: "Ask Kabir in private", say: "Long silence. \"I was going to tell her.\" You believe about half of that.", fx: { secret: "kabir", rel: { kabir: 1 } } },
      { label: "Show Leela", say: "It is quick and it is ugly. Kabir is moved sideways. People go quiet when you come in.", fx: { flag: "exposed", rel: { kabir: -3, farah: 1, leela: 1 }, seen: -6 } },
    ],
  },
  {
    id: "mood", act: "job", who: "nisha", title: "A bad week for Nisha",
    text: "Nisha has cancelled three meetings. Her door is closed, which it never is.",
    choices: [
      { label: "Take something off her plate", say: "She hands you a folder without looking up. Later she sends one word: thanks.", fx: { rel: { nisha: 1 }, energy: -10 } },
      { label: "Ask what is wrong", say: "She was told to cut someone, and she is stalling. She does not say who.", fx: { secret: "nisha" }, locked: (s) => (s.people.nisha.rel >= 1 ? null : "Nisha must be Warm") },
      { label: "Give her space", say: "Probably right. Probably.", fx: { energy: 3 } },
    ],
  },
  {
    id: "party", act: "job", who: "city", title: "The floor nine party",
    text: "Cake, speeches, and everyone who decides anything in one room.",
    choices: [
      { label: "Talk to people you don't know", say: "You learn six names and one useful thing.", fx: { seen: 9, energy: -7 } },
      { label: "Stand with your friends", say: "Tom tells a joke. It is a good joke.", fx: { rel: { tom: 1 }, energy: 4 } },
      { label: "Leave early and work", say: "The building is quiet. You get a lot done.", fx: { work: 9, seen: -4, energy: -4 } },
    ],
  },
  {
    id: "raise", act: "job", who: "nisha", title: "Asking for more", when: (s) => s.rung >= 1,
    text: "You have the number in your head. Nisha has the form on her desk.",
    choices: [
      { label: "Show your results and ask", say: "\"That's reasonable,\" she says, and signs.", odds: 0.65, fx: { money: 9 }, miss: { say: "\"Not this cycle.\" She does look sorry.", fx: { energy: -4 } } },
      { label: "Say you have another offer", say: "It works. It is also remembered.", odds: 0.5, fx: { money: 15, rel: { nisha: -1 } }, miss: { say: "\"Then you should take it,\" she says.", fx: { rel: { nisha: -2 } } } },
      { label: "Not today", say: "The form goes back in the drawer.", fx: { energy: 3 } },
    ],
  },
  {
    id: "buyer", act: "job", who: "leela", title: "Two coffees", when: (s) => s.q >= 8 && s.people.leela.rel >= 1,
    text: "Leela is at a café with a stranger in a Halo jacket. She sees you see her.",
    choices: [
      { label: "Nod and walk on", say: "On Monday she calls you in, just to talk.", fx: { secret: "leela", rel: { leela: 1 } } },
      { label: "Ask her straight", say: "\"I'm listening to an offer. That's all I'm doing.\" She trusts you with the rest.", fx: { secret: "leela" } },
    ],
  },
  {
    id: "tree", act: "job", at: 15, who: "leela", title: "The tree",
    text: "Leela waters the tree in the lobby herself. \"Banyan may be sold. I can keep one corner office. Or you can go and make your own.\"",
    choices: [
      { label: "Take the corner office", say: "The lift goes all the way up.", fx: { end: "corner" }, locked: (s) => (s.rung >= 3 ? null : "Needs the Lead rung") },
      { label: "Think about it", say: "One more quarter on the old floors.", fx: { idea: 6 } },
    ],
  },

  /* -------------------------- Act 2: the company -------------------------- */
  {
    id: "floor", act: "company", at: 1, who: "you", title: "One rented floor",
    text: (s) => `Three windows, one working lamp. ${s.people.farah.rel >= 1 ? "Farah puts her ticket drawing on the wall." : "You put your old badge on the wall."}`,
    choices: [
      { label: "Build first, sell later", say: "It is quiet for weeks. Then it works.", fx: { product: 8, morale: 3 } },
      { label: "Sell first, build after", say: "You promise a date. Now there is a date.", fx: { reach: 8, morale: -3 } },
    ],
  },
  {
    id: "first", act: "company", at: 2, who: "city", title: "The first customer",
    text: "They love it. They also want something you do not sell.",
    choices: [
      { label: "Yes, we'll build it", say: "It eats a month. They pay, and they tell people.", fx: { cash: 22, reach: 6, product: -3, morale: -4 } },
      { label: "No, and here's why", say: "They respect it. They come back smaller.", fx: { product: 5, cash: 6 } },
      { label: "Half of it", say: "Everyone is half happy.", fx: { cash: 12, reach: 3 } },
    ],
  },
  {
    id: "knock", act: "company", at: 4, who: "banyan", title: "The knock",
    text: (s) => (has(s, "exposed") ? "Banyan's lawyer is polite. Nisha sent them, and Nisha is fair." : "Banyan's lawyer is not polite. The letter is signed by Kabir."),
    choices: [
      { label: "Answer every line", say: "Your reply is longer than their letter. They go quiet.", fx: { cash: -10, power: { banyan: -3 } } },
      { label: "Call them and talk", say: "It is awkward, and it works a little.", fx: { mood: { banyan: 1 } } },
      { label: "Publish the letter", say: "The city laughs with you. Banyan does not.", fx: { reach: 8, heat: 6, mood: { banyan: -2 } } },
    ],
  },
  {
    id: "plane", act: "company", at: 6, who: "paper", title: "The plane",
    text: "Paperplane launches your product in your colours at half your price.",
    choices: [
      { label: "Get better, not cheaper", say: "You ship the thing they cannot copy yet.", fx: { product: 9, morale: -4 } },
      { label: "Make it a story about quality", say: "Some people pay more to be on your side.", fx: { reach: 6, cash: 8 } },
      { label: "Match the price", say: "You keep the customers. You lose the margin.", fx: { cash: -24, reach: 8 } },
    ],
  },
  {
    id: "kitchen", act: "company", who: "you", title: "The kitchen", when: (s) => s.q >= 3,
    text: "You come in for water. The talking stops.",
    choices: [
      { label: "Ask what's wrong, and fix one thing today", say: "It was the weekends. You cancel the weekends.", fx: { morale: 14, product: -3 } },
      { label: "Give everyone a bonus", say: "It helps. It was not really about money.", fx: { cash: -16, morale: 9 }, locked: cash(16) },
      { label: "Take your water and go", say: "The talking starts again.", fx: { morale: -8 } },
    ],
  },
  {
    id: "star", act: "company", who: "city", title: "The star", when: (s) => s.q >= 2,
    text: "The best engineer in the city wants to join. They want a lot.",
    choices: [
      { label: "Pay it", say: "Worth it on most days.", fx: { cash: -24, product: 9, team: 1 }, locked: cash(24) },
      { label: "Offer part of the company", say: "They take it. Now they argue like an owner, which helps.", fx: { stake: -6, product: 9, team: 1, morale: 3 } },
      { label: "Grow someone you have", say: "Slower. Everyone else notices.", fx: { product: 3, morale: 6 } },
    ],
  },
  {
    id: "leak", act: "company", who: "city", title: "A leak",
    text: "Some customer data got out. Not much. Enough.",
    choices: [
      { label: "Tell everyone today", say: "It hurts for a week. Then people say you told them.", fx: { share: -0.6, heat: -6, reach: 4 } },
      { label: "Fix it quietly", say: "Nobody finds out.", odds: 0.5, fx: { product: 2 }, miss: { say: "Someone finds out.", fx: { heat: 16, reach: -8, morale: -6 } } },
    ],
  },
  {
    id: "oldboss", act: "company", who: "nisha", title: "Nisha calls", when: (s) => warm(s, "nisha") && s.q >= 3,
    text: "\"I shouldn't be calling,\" Nisha says. \"The name on my list, that year, was yours. I stalled. I thought you should know.\"",
    choices: [
      { label: "\"Thank you. Come and work here.\"", say: "She laughs, then goes quiet. Then she says yes.", fx: { morale: 8, trust: 6, team: 1, power: { banyan: -4 } } },
      { label: "\"Thank you. What is Banyan planning?\"", say: "She tells you one thing. It is enough.", fx: { power: { banyan: -6 }, rel: { nisha: -1 } } },
    ],
  },
  {
    id: "tomcash", act: "company", who: "tom", title: "Tom's spreadsheet", when: (s) => warm(s, "tom"),
    text: "Tom sends a sheet with one red cell. \"If nothing changes,\" it says.",
    choices: [
      { label: "Cut what he says to cut", say: "Duller, and safer.", fx: { cash: 22, morale: -3 } },
      { label: "Spend it on growth anyway", say: "He sighs so you can hear it.", fx: { cash: -10, reach: 9 } },
    ],
  },
  {
    id: "buyme", act: "company", who: "halo", title: "A friendly number", when: (s) => s.q >= 6 && s.stats.share >= 4,
    text: "Halo would like to buy you. The number has a lot of zeros.",
    choices: [
      { label: "Take it", say: "You sign in a room with no windows.", fx: { end: "cheque" } },
      { label: "Say no, keep talking", say: "They like a no that stays on the phone.", fx: { mood: { halo: 1 }, reach: 2 } },
      { label: "Tell your team about it", say: "They hear that you said no. They stay later, on purpose.", fx: { morale: 10, mood: { halo: -1 } } },
    ],
  },
  {
    id: "award", act: "company", who: "city", title: "A prize",
    text: "You have won something. There is a dinner.",
    choices: [
      { label: "Go, and thank them by name", say: "Your team watches the clip four times.", fx: { morale: 8, reach: 4 } },
      { label: "Go, and make deals", say: "Two of them hold.", fx: { cash: 16, reach: 5, morale: -2 } },
      { label: "Stay and ship", say: "Good week.", fx: { product: 6 } },
    ],
  },
  {
    id: "kabirback", act: "company", who: "kabir", title: "Kabir, downstairs", when: (s) => s.people.kabir.secret && !has(s, "exposed") && s.q >= 5,
    text: "Kabir is at your reception. \"I'm tired of it,\" he says. \"You know what I did. You never used it.\"",
    choices: [
      { label: "\"Tell Farah, not me.\"", say: "He does. It takes an hour. Afterwards he is no use to Banyan.", fx: { power: { banyan: -9 }, rel: { farah: 1, kabir: 1 } } },
      { label: "Hire him to sell", say: "He is very, very good at it.", fx: { reach: 12, team: 1, morale: -6 } },
      { label: "Use it now", say: "The story runs on Sunday. Banyan loses a customer, and you lose something too.", fx: { power: { banyan: -8 }, heat: 8, morale: -6 } },
    ],
  },

  /* -------------------------- Act 3: the new era -------------------------- */
  {
    id: "erademo", act: "era", at: 1, who: "halo", title: "The demo",
    text: "Halo's system does a week of work in an hour. The whole city watches the same screen. Then everyone looks at their own desk.",
    choices: [
      { label: "Replace people with it", say: "Costs fall fast. So does the noise on your floor.", fx: { stance: "replace", product: 10, morale: -24, heat: 8 } },
      { label: "Give it to your people", say: "It is expensive and slow to teach. Then it is neither.", fx: { stance: "arm", cash: -30, product: 5, morale: 6 } },
      { label: "Wait and see", say: "You let others make the first mistakes.", fx: { stance: "wait", cash: 6 } },
    ],
  },
  {
    id: "desks", act: "era", at: 3, who: "city", title: "The empty desks",
    text: "Nobody is hiring beginners. One stands in your lobby with a bad photo on a homemade badge.",
    choices: [
      { label: "Hire them, and nine more", say: "They are slow for a month. Then they are yours.", fx: { team: 3, cash: -22, morale: 14, heat: -6 } },
      { label: "Hire that one", say: "\"Lifts go up for people with reasons,\" you hear yourself say.", fx: { team: 1, morale: 7 } },
      { label: "Not now", say: "They leave the badge on the desk.", fx: { cash: 8, morale: -7 } },
    ],
  },
  {
    id: "regulator", act: "era", at: 5, who: "city", title: "The regulator",
    text: (s) => (s.stats.heat >= 30 ? "They have a folder. It is thick, and your name is on the tab." : "They have a folder. Yours is thin."),
    choices: [
      { label: "Open the books", say: "Slow, dull and honest.", fx: { cash: -12, heat: -24, reach: 4 } },
      { label: "Fight it", say: "The folder closes.", odds: 0.45, fx: { heat: -10, reach: 6 }, miss: { say: "The folder gets thicker.", fx: { cash: -40, heat: 12, reach: -6 } } },
      { label: "Point at Halo", say: "They write something down about Halo.", fx: { power: { halo: -7 }, mood: { halo: -2 }, heat: 4 } },
    ],
  },
  {
    id: "wrong", act: "era", who: "halo", title: "A confident mistake",
    text: "The system told a customer something wrong, very politely, in your name.",
    choices: [
      { label: "Put a person back in the loop", say: "Slower. It does not happen again.", fx: { reach: 4, cash: -8, morale: 5 } },
      { label: "Apologise and move on", say: "It happens again.", odds: 0.55, fx: { product: 3 }, miss: { say: "It happens again, on television.", fx: { reach: -10, heat: 9 } } },
    ],
  },
  {
    id: "raid", act: "era", who: "halo", title: "Blank cheques",
    text: "Halo is phoning your people one by one. The offers have no number on them, just a line to write one.",
    choices: [
      { label: "Give people a share of the company", say: "They stay for something of their own.", fx: { stake: -7, morale: 14 } },
      { label: "Match it for three of them", say: "Three stay. The others know which three.", fx: { cash: -34, morale: -3 }, locked: cash(34) },
      { label: "Wish them luck", say: "Two go. One comes back in a month.", fx: { team: -1, morale: -5, product: -3 } },
    ],
  },
  {
    id: "union", act: "era", who: "you", title: "A letter under the door", when: (s) => s.stats.morale < 45,
    text: "Everyone has signed it. They want to know who is next.",
    choices: [
      { label: "Promise no more cuts", say: "You sign under their names.", fx: { morale: 18, cash: -14 } },
      { label: "Say you don't know", say: "It is true. It is not enough.", fx: { morale: -4 } },
      { label: "Ignore it", say: "Work goes on. Quietly.", fx: { morale: -12, cash: 10 } },
    ],
  },
  {
    id: "ally", act: "era", who: "leela", title: "Leela's last move", when: (s) => warm(s, "leela"),
    text: "Banyan is nearly sold to Halo. Leela has one customer list she can give to anybody.",
    choices: [
      { label: "Ask for it", say: "\"Look after them,\" she says. \"And the tree.\"", fx: { share: 4, power: { banyan: -8 } } },
      { label: "Ask her to join your board", say: "She asks one question too many. Then she says yes.", fx: { trust: 18, reach: 5 } },
    ],
  },
  {
    id: "pact", act: "era", who: "paper", title: "A plane lands", when: (s) => s.rivals.paper.alive,
    text: "Paperplane's founder looks like you did on floor one. \"Halo will eat us both,\" they say.",
    choices: [
      { label: "Work together", say: "You shake on it. It is a real handshake.", fx: { mood: { paper: 2 }, reach: 6, power: { halo: -5 } } },
      { label: "Let Halo eat them first", say: "It is a plan. It does not feel like one.", fx: { power: { paper: -10 }, morale: -3 } },
    ],
  },
  {
    id: "favourcall", act: "era", who: "you", title: "Every favour",
    text: "You keep a list of people who owe you. Tonight you open it.",
    choices: [
      { label: "Call in one for customers", say: "They pick up on the first ring.", fx: { favours: -1, share: 2.5 }, locked: favour },
      { label: "Call in one for cash", say: "\"I wondered when you'd ask.\"", fx: { favours: -1, cash: 40 }, locked: favour },
      { label: "Close the list", say: "Better to be owed.", fx: { morale: 2 } },
    ],
  },
];

export const CARD: Record<string, Card> = Object.fromEntries(CARDS.map((c) => [c.id, c]));
