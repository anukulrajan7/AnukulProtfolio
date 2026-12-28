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
      { label: "Add a detail only you know", say: "Heads turn. Now the floor knows whose fix it was, and that you can be polite about it.", fx: { seen: 11, rel: { kabir: -1 } } },
      { label: "Talk to him alone after", say: "\"Fair,\" he says. \"I owe you one.\" He does seem to mean it.", fx: { favours: 1, energy: -4 } },
    ],
  },
  {
    id: "train", act: "job", at: 3, who: "farah", title: "The late train",
    text: "Farah Ali has been here eleven years. At the station she draws the whole system on a ticket. \"This is the part nobody says.\"",
    choices: [
      { label: "Ask about the system", say: "You miss two trains and keep the ticket.", fx: { skill: 12, rel: { farah: 1 }, energy: -6 } },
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
      { label: "Lean in", say: "Half of it is true. Farah watches you both through the glass.", fx: { rel: { kabir: 1, farah: -1 }, seen: 3 } },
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
      { label: "Back Nisha in public", say: "The new people make a note. So does Nisha, a kinder one.", fx: { rel: { nisha: 1, leela: -1 }, seen: 4 } },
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
      { label: "Speak up for someone on it", say: "The list stays the same. People remember who spoke.", fx: { rel: { farah: 1, tom: 1, leela: -1 }, seen: 4 } },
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
      { label: "Stand with your friends", say: "Tom does his impression of the expense form. Finance loses it. Only finance.", fx: { rel: { tom: 1 }, energy: 4 } },
      { label: "Leave early and work", say: "The building is quiet. You get a lot done.", fx: { work: 9, seen: -4, energy: -4 } },
    ],
  },
  {
    id: "raise", act: "job", who: "nisha", title: "Asking for more", when: (s) => s.rung >= 1,
    text: "You have the number in your head. Nisha has the form on her desk.",
    choices: [
      { label: "Show your results and ask", say: "\"That's reasonable,\" she says, and signs.", odds: 0.65, fx: { money: 9 }, miss: { say: "\"Not this cycle.\" She does look sorry.", fx: { energy: -4 } } },
      { label: "Say you have another offer", say: "It works. Nisha writes the other company's name in her notebook.", odds: 0.5, fx: { money: 15, rel: { nisha: -1 } }, miss: { say: "\"Then you should take it,\" she says.", fx: { rel: { nisha: -2 } } } },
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
  {
    id: "twooffers", act: "job", who: "you", title: "An hour or ten minutes",
    text: "Farah offers an hour a week on the hard parts of the system. Leela's assistant offers ten minutes on her calendar. You have time for one.",
    choices: [
      { label: "Take Farah's hour", say: "You get better. Nobody upstairs hears about it.", fx: { skill: 10, rel: { farah: 1 }, energy: -4 } },
      { label: "Take Leela's ten minutes", say: "You learn nothing. Leela now knows your name and what you do.", fx: { seen: 7, rel: { leela: 1 } } },
    ],
  },
  {
    id: "home", act: "job", who: "you", title: "A week at home",
    text: "The office is being painted. At home you get twice as much done. Nobody sees any of it.",
    choices: [
      { label: "Stay home and ship", say: "Your best week of work. In the review it reads as a quiet one.", fx: { work: 11, seen: -5, energy: 4 } },
      { label: "Go in and work among the ladders", say: "You get less done. Three people who matter see you doing it.", fx: { work: 4, seen: 7, energy: -6 } },
      { label: "Stay home, and send a short note every evening", say: "Four lines a day. Nisha forwards two of them.", fx: { work: 8, seen: 2, energy: -2 } },
    ],
  },
  {
    id: "standin", act: "job", who: "city", title: "The stand-in", when: (s) => s.q >= 3,
    text: "Nisha is away this quarter. Her stand-in rates people by who is still at their desk at eight.",
    choices: [
      { label: "Be at your desk at eight", say: "You answer old email under a bright light. He writes your name down.", fx: { seen: 8, energy: -11 } },
      { label: "Work the way you always do", say: "Same work as last quarter. A different person is counting.", fx: { work: 8, seen: -3 } },
      { label: "Message Nisha and ask how to handle him", say: "\"Send him a list every Friday. He likes lists.\" By week three he is quoting yours.", fx: { rel: { nisha: 1 }, seen: 3 } },
    ],
  },
  {
    id: "speech", act: "job", who: "leela", title: "After the speech",
    text: "Leela's speech to the company was fine. In the lift, everyone tells her it was wonderful. Farah drew the one good slide.",
    choices: [
      { label: "Tell Leela it was wonderful", say: "She has heard it nine times since lunch. She thanks the lift door.", fx: { energy: -2 } },
      { label: "Tell Leela the one part that lost people", say: "She writes it down. \"Nobody tells me that.\"", odds: 0.7, fx: { rel: { leela: 1 }, seen: 5 }, miss: { say: "She nods and looks at the floor numbers.", fx: { seen: -3 } } },
      { label: "Tell Farah her slide was the best one", say: "Farah goes pink and changes the subject. She remembers.", fx: { rel: { farah: 1 } } },
    ],
  },
  {
    id: "blocked", act: "job", who: "city", title: "Blocked",
    text: "Your work is stuck behind another team. Their lead has not answered two messages.",
    choices: [
      { label: "Show them what it unblocks, with numbers", say: "Done by Thursday. Their lead forwards your numbers to his own boss.", fx: { work: 8, seen: 3, energy: -4 } },
      { label: "Copy in their boss", say: "It is done by lunch.", odds: 0.4, fx: { work: 10 }, miss: { say: "It is done by lunch. Floor three now has a name for you.", fx: { work: 6, seen: -7 } } },
      { label: "Do their dull task first, as a trade", say: "A boring evening. Their lead owes you now.", fx: { favours: 1, work: 3, energy: -8 } },
    ],
  },
  {
    id: "ranking", act: "job", who: "nisha", title: "The closed door", when: (s) => s.rung >= 1,
    text: "The managers are ranking everyone behind a closed door. Each of them can fight for one name.",
    choices: [
      { label: "Give Nisha one page of what you did", say: "She reads from it in the room. Nobody argues with a numbered list.", fx: { seen: 8, energy: -4 } },
      { label: "Trust her to remember", say: "She remembers.", odds: 0.5, fx: { rel: { nisha: 1 }, seen: 4 }, miss: { say: "She remembers the last month. The other five are gone.", fx: { seen: -5 } } },
      { label: "Ask her to fight for Farah", say: "She looks at you for a while. Then she does.", fx: { rel: { farah: 1, nisha: 1 }, seen: -4 } },
    ],
  },
  {
    id: "pile", act: "job", who: "nisha", title: "The pile", when: (s) => s.q >= 4,
    text: "Someone on the team left. Their work is on your desk now. There is no note and no extra pay.",
    choices: [
      { label: "Do all of it", say: "Both jobs get done. On the chart they still look like one.", fx: { work: 12, energy: -17 } },
      { label: "Ask Nisha which half matters", say: "She crosses out most of it. \"Honestly, nobody had asked.\"", fx: { work: 6, seen: 3, energy: -6 } },
      { label: "Split it with Kabir", say: "He takes the half with a demo in it.", fx: { work: 5, energy: -5, rel: { kabir: 1 }, seen: -2 } },
    ],
  },
  {
    id: "hackday", act: "job", who: "city", title: "Hack day",
    text: "One day a year, anyone can build anything. The winners present on floor nine.",
    choices: [
      { label: "Build your own idea", say: "No prize. On the bus home it runs for the first time.", fx: { idea: 12, energy: -8 } },
      { label: "Build the thing Leela asked for last month", say: "Second place. Leela claps before the others do.", fx: { seen: 8, rel: { leela: 1 }, energy: -8 } },
      { label: "Pair with Farah on hers", say: "You type, she thinks out loud. You keep the notes.", fx: { skill: 6, idea: 4, rel: { farah: 1 }, energy: -8 } },
    ],
  },
  {
    id: "visit", act: "job", who: "city", title: "The customer upstairs",
    text: "A big customer is in the building. They ask a question the sales lead cannot answer. You can.",
    choices: [
      { label: "Answer it", say: "The customer writes down your name. So does the sales lead.", fx: { seen: 9, energy: -3 } },
      { label: "Pass the sales lead a note", say: "He reads it out as his own. In the corridor he says he owes you.", fx: { favours: 1 } },
      { label: "Stay quiet", say: "The meeting moves on. The question stays open for a month.", fx: { energy: 3 } },
    ],
  },
  {
    id: "openhour", act: "job", who: "leela", title: "Leela's open hour", when: (s) => s.q >= 3,
    text: "Leela keeps one hour a month for anyone. Nobody goes, because their manager would hear about it.",
    choices: [
      { label: "Go, and tell Nisha first", say: "Nisha shrugs. Leela asks good questions for twenty minutes.", fx: { rel: { leela: 1 }, seen: 3 } },
      { label: "Go quietly", say: "A useful half hour, and nobody the wiser.", odds: 0.5, fx: { rel: { leela: 1 }, seen: 6 }, miss: { say: "A useful half hour. Nisha hears about it by four.", fx: { rel: { leela: 1, nisha: -1 } } } },
      { label: "Don't go", say: "The hour stays empty. You get your work done.", fx: { work: 5 } },
    ],
  },

  /* -------------------------- Act 2: the company -------------------------- */
  {
    id: "floor", act: "company", at: 1, who: "you", title: "One rented floor",
    text: (s) => `Three windows, one working lamp. ${s.people.farah.rel >= 1 ? "Farah puts her ticket drawing on the wall." : "You put your old badge on the wall."}`,
    choices: [
      { label: "Build first, sell later", say: "Weeks of quiet. Then the first test goes green.", fx: { product: 8, morale: 3 } },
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
      { label: "Call them and talk", say: "Nine minutes on hold. Then somebody at Banyan actually listens.", fx: { mood: { banyan: 1 } } },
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
      { label: "Give everyone a bonus", say: "People say thanks. The weekends are still on the calendar.", fx: { cash: -16, morale: 9 }, locked: cash(16) },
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
      { label: "\"Thank you. What is Banyan planning?\"", say: "She gives you one date. You circle it twice.", fx: { power: { banyan: -6 }, rel: { nisha: -1 } } },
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
      { label: "Stay and ship", say: "The release goes out on Thursday. Nobody phones.", fx: { product: 6 } },
    ],
  },
  {
    id: "kabirback", act: "company", who: "kabir", title: "Kabir, downstairs", when: (s) => s.people.kabir.secret && !has(s, "exposed") && s.q >= 5,
    text: "Kabir is at your reception. \"I'm tired of it,\" he says. \"You know what I did. You never used it.\"",
    choices: [
      { label: "\"Tell Farah, not me.\"", say: "He does, for an hour, in the stairwell. After that he is no use to Banyan.", fx: { power: { banyan: -9 }, rel: { farah: 1, kabir: 1 } } },
      { label: "Hire him to sell", say: "He is very, very good at it.", fx: { reach: 12, team: 1, morale: -6 } },
      { label: "Use it now", say: "The story runs on Sunday. Banyan loses a customer, and you lose something too.", fx: { power: { banyan: -8 }, heat: 8, morale: -6 } },
    ],
  },
  {
    id: "rewrite", act: "company", who: "farah", title: "Farah wants three months", when: (s) => warm(s, "farah") && s.q >= 3,
    text: "Farah wants three months to rebuild the core. You want three months of selling. It is your first real argument as founders.",
    choices: [
      { label: "Do it her way", say: "A quiet quarter. Then everything gets faster.", fx: { product: 10, reach: -4, rel: { farah: 1 } } },
      { label: "Do it your way", say: "The numbers go up. Farah eats lunch at her desk for a while.", fx: { reach: 9, product: -2, morale: -4, rel: { farah: -1 } } },
      { label: "Split the team", say: "Half a rebuild and half a sales push. Nobody is happy and nothing breaks.", fx: { product: 4, reach: 3, morale: -2 } },
    ],
  },
  {
    id: "flat", act: "company", who: "city", title: "A flat month", when: (s) => s.q >= 3,
    text: "New signups are flat. People say they like it. They do not open it.",
    choices: [
      { label: "Phone twenty customers yourself", say: "Nineteen polite calls and one honest one. You build what the honest one said.", fx: { product: 6, reach: 2 } },
      { label: "Change who it is for", say: "A smaller crowd, and they need it badly.", odds: 0.5, fx: { reach: 11, product: 3 }, miss: { say: "The new crowd says they like it too.", fx: { reach: -5, morale: -5 } } },
      { label: "Buy adverts", say: "The line goes up while you are paying for it.", fx: { cash: -14, reach: 6 }, locked: cash(14) },
    ],
  },
  {
    id: "update", act: "company", who: "city", title: "The monthly update", when: (s) => has(s, "seat"),
    text: "The investor on your board wants the numbers. This month they are bad.",
    choices: [
      { label: "Send the bad numbers and a plan", say: "A short reply: \"Thank you for not making me dig.\"", fx: { trust: 8 } },
      { label: "Send only the good ones", say: "\"Great month!\" she writes back.", odds: 0.5, fx: { trust: 4, reach: 2 }, miss: { say: "She asks for the other numbers. She already had them.", fx: { trust: -14 } } },
      { label: "Skip this month and build", say: "Nobody chases you. Your name moves to the top of her next agenda.", fx: { trust: -5, product: 4 } },
    ],
  },
  {
    id: "pool", act: "company", who: "you", title: "What do we own?", when: (s) => s.stats.team >= 4,
    text: "Your first hires ask what part of the company is theirs. Today the honest answer is none.",
    choices: [
      { label: "Set aside a share for the team", say: "You own less of it. More people act as if it is theirs.", fx: { stake: -8, morale: 14 } },
      { label: "Pay a bonus now", say: "Thank you, they say. The question comes back in a year.", fx: { cash: -14, morale: 7 }, locked: cash(14) },
      { label: "Promise it later", say: "They write the date down.", fx: { morale: -4 } },
    ],
  },
  {
    id: "whale", act: "company", who: "city", title: "One big customer", when: (s) => s.q >= 4,
    text: "One customer is now a third of your income. They would like a discount, please.",
    choices: [
      { label: "Give it", say: "They stay, and tell two friends what they pay.", fx: { cash: -10, reach: 4 } },
      { label: "Say no", say: "A long pause. Then they renew at the old price.", odds: 0.6, fx: { cash: 10 }, miss: { say: "They leave on a Friday. On Monday a third of your income is missing.", fx: { cash: -14, share: -1 } } },
      { label: "Offer two years at today's price", say: "Money up front. You now owe them two years of saying yes.", fx: { cash: 16, product: -4 } },
    ],
  },
  {
    id: "reporter", act: "company", who: "banyan", title: "A reporter calls", when: (s) => s.q >= 2,
    text: "A reporter is writing about people who left Banyan. She already has Kabir's version of you.",
    choices: [
      { label: "Give her yours, plainly", say: "It runs on Sunday with your photo. The good one.", fx: { reach: 7, mood: { banyan: -1 } } },
      { label: "Say something kind about Banyan", say: "They print it. Somebody at Banyan cuts it out and pins it up.", fx: { reach: 3, mood: { banyan: 1 } } },
      { label: "No comment", say: "Kabir's version runs alone. Your mother sends you the link.", fx: { reach: -3, product: 3 } },
    ],
  },
  {
    id: "snap", act: "company", who: "you", title: "Four hours a night", when: (s) => s.q >= 4,
    text: "You have slept four hours a night for a month. Today you snapped at someone who had done nothing wrong.",
    choices: [
      { label: "Say sorry in front of everyone", say: "It takes one minute. The room breathes out.", fx: { morale: 6 } },
      { label: "Take a week off", say: "The place runs without you. You check twice a day anyway.", fx: { morale: 11, product: -3 } },
      { label: "Push on", say: "You ship. People start checking your face before they speak.", fx: { product: 5, morale: -9 } },
    ],
  },
  {
    id: "stranger", act: "company", who: "you", title: "A stranger in the lift", when: (s) => s.stats.team >= 7,
    text: "You used to know what everyone was working on. This morning you met someone in the lift who works for you.",
    choices: [
      { label: "Promote a manager from inside", say: "She is new at it. People forgive her because they know her.", fx: { morale: 7, product: -3 } },
      { label: "Hire one from Banyan", say: "He arrives with a process. Some of it is even useful.", fx: { cash: -12, product: 5, morale: -4, power: { banyan: -2 } }, locked: cash(12) },
      { label: "Keep running it all yourself", say: "Everything waits for you. So everything waits.", fx: { cash: 4, morale: -7 } },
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
      { label: "Put a person back in the loop", say: "Slower. Now the customer gets a name and a phone number.", fx: { reach: 4, cash: -8, morale: 5 } },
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
      { label: "Say you don't know", say: "True. They pin your answer up next to the letter.", fx: { morale: -4 } },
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
      { label: "Work together", say: "You shake on it. Their hand is wetter than yours. Good.", fx: { mood: { paper: 2 }, reach: 6, power: { halo: -5 } } },
      { label: "Let Halo eat them first", say: "You write it on the whiteboard, then rub it out before the team comes in.", fx: { power: { paper: -10 }, morale: -3 } },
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
  {
    id: "washing", act: "era", who: "banyan", title: "Four hundred desks", when: (s) => s.rivals.banyan.alive,
    text: "Banyan lets four hundred people go and says the new system did it. Their own numbers say it was the rent.",
    choices: [
      { label: "Hire the best of them", say: "They know every Banyan customer by first name.", fx: { team: 2, cash: -14, product: 5, mood: { banyan: -1 } }, locked: cash(14) },
      { label: "Say in public what really happened", say: "The city repeats your line. Banyan's lawyers learn your address again.", fx: { reach: 5, heat: 5, power: { banyan: -4 } } },
      { label: "Make the same announcement", say: "Your costs look better. Your floor read the news too.", fx: { team: -2, cash: 14, morale: -12 }, locked: (s) => (s.stats.team > 3 ? null : "Team is too small") },
    ],
  },
  {
    id: "hype", act: "era", who: "halo", title: "Ten times better",
    text: "Halo says this year's system is ten times better. Nobody outside Halo has seen the test.",
    choices: [
      { label: "Test it yourself before you spend", say: "Twice as good, on your own test. Twice is still a lot.", fx: { cash: -6, product: 5 } },
      { label: "Believe it and bet the quarter on it", say: "It was nearly true. Nearly is enough.", odds: 0.4, fx: { product: 14 }, miss: { say: "It was twice as good, and you paid for ten.", fx: { cash: -28, morale: -4, product: 3 } } },
      { label: "Ignore the stage", say: "You keep your money. Customers ask why you are not excited.", fx: { cash: 6, reach: -3 } },
    ],
  },
  {
    id: "researcher", act: "era", who: "halo", title: "One researcher",
    text: "One person in the city really understands the new system. She is choosing between you and Halo. Halo sent a car.",
    choices: [
      { label: "Offer her part of the company", say: "She sends the car back.", fx: { stake: -5, product: 11, power: { halo: -2 } } },
      { label: "Offer her the problem, not the money", say: "She asks three questions and stays till midnight.", odds: 0.4, fx: { product: 11, morale: 4 }, miss: { say: "She liked the problem. She took the car.", fx: { power: { halo: 5 } } } },
      { label: "Train two of your own instead", say: "Slower, and they are yours. Halo gets her.", fx: { cash: -10, product: 4, morale: 5, power: { halo: 3 } } },
    ],
  },
  {
    id: "seats", act: "era", who: "city", title: "Price per seat",
    text: "Your customers need half as many people now. So they want to pay for half as many seats.",
    choices: [
      { label: "Charge for work done, not seats", say: "It takes a quarter to explain. Then it is how everyone does it.", odds: 0.6, fx: { cash: 12, reach: 7 }, miss: { say: "It takes a quarter to explain, and some do not wait.", fx: { cash: -14, reach: 2 } } },
      { label: "Hold the old price", say: "The loyal ones pay. The rest start looking around.", fx: { cash: 12, reach: -7 } },
      { label: "Halve the bill", say: "They are delighted, and they tell people.", fx: { cash: -16, reach: 7 } },
    ],
  },
  {
    id: "oneperson", act: "era", who: "city", title: "A company of one",
    text: "Someone with one laptop and no staff is selling what you sell, at a tenth of your price.",
    choices: [
      { label: "Out-serve them", say: "People still pay for someone who picks up the phone.", fx: { reach: 5, morale: -4 } },
      { label: "Buy them", say: "They take the money and a desk by the window.", fx: { cash: -26, product: 8, team: 1 }, locked: cash(26) },
      { label: "Ignore them", say: "A few small customers go. You keep building.", fx: { share: -0.8, product: 3 } },
    ],
  },
  {
    id: "landlord", act: "era", who: "halo", title: "Halo's price list", when: (s) => s.stance !== "wait" && s.q >= 2,
    text: "Your product now runs on Halo's system. Halo has just doubled the price of it.",
    choices: [
      { label: "Pay it", say: "Nothing breaks. Halo sends a thank-you basket.", fx: { cash: -22, mood: { halo: 1 } }, locked: cash(22) },
      { label: "Build a smaller one of your own", say: "A slow quarter. After it, nobody can do that to you again.", fx: { product: -5, morale: 4, power: { halo: -3 } } },
      { label: "Move to Paperplane's", say: "Nearly as good. Paperplane's founder carries your boxes in personally.", fx: { cash: -8, product: -3, mood: { paper: 1 } }, locked: (s) => (s.rivals.paper.alive ? null : "Paperplane has closed") },
    ],
  },
  {
    id: "farahera", act: "era", who: "farah", title: "Farah, late", when: (s) => warm(s, "farah"),
    text: "Farah stays late with the new system. \"It writes what I would have written,\" she says. \"I am not sure what I am for.\"",
    choices: [
      { label: "\"You are for knowing when it is wrong.\"", say: "She laughs. Next day she finds three things it got wrong.", fx: { morale: 7, product: 4, rel: { farah: 1 } } },
      { label: "Give her the hardest problem you have", say: "She does not come out for nine days. On the tenth she asks for a harder one.", fx: { product: 9, morale: -2 } },
    ],
  },
];

export const CARD: Record<string, Card> = Object.fromEntries(CARDS.map((c) => [c.id, c]));
