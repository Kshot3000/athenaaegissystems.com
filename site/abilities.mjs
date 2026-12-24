/**
 * What she can do, in the same six groups as the tabs of the app. `shown` is
 * the name of a real picture in assets/app; the others show their mark.
 */
const can = (id, name, words, say, shown = "") => ({ id, name, words, say, shown });
export const GROUPS = [
  { id: "files", name: "Files", all: [
    can("pc", "Your PC", "On a PC she finds files, tidies folders and opens apps. She asks first, and a tidy can be undone.", "Find the letter I wrote about the boiler", "pc"),
    can("photos", "Photos", "On a PC, show her a picture and ask about it, or copy the text out of it. The photo stays on your device.", "What is this?", "photos"),
    can("files", "Documents", "Give her a PDF or a Word file and ask your question. She shows you the page she read.", "Can I have a dog?", "files"),
    can("pdf", "PDF pages", "Put PDFs together, fill in a form and sign it. It all happens on your device.", "I need to sign a PDF", "pdf"),
  ] },
  { id: "world", name: "World", all: [
    can("now", "Right now", "Weather, news, sports and markets on one page.", "How is the weather today?", "now"),
    can("markets", "Markets", "Charts of stocks and coins, with every line on them explained in plain words. She shows what the prices did and gives no advice.", "Show me a chart of the S&P 500", "markets"),
    can("sports", "Sports and odds", "Games, scores and tables, and who people expect to win. She explains what the odds mean.", "Who is favored in the Texans game?", "sports"),
    can("world", "World", "The whole planet, live. She flies to each place and tells you what happened there.", "What’s going on in the world?", "world"),
    can("pulse", "Last 30 days", "What people have been saying about anything, from eight public places, as a tunnel of light through the month.", "What are people saying about the James Webb telescope?", "pulse"),
    can("map", "Maps", "Find a street or a pharmacy, also without internet once the map is on your device.", "Where is the nearest pharmacy?", "map"),
    can("sky", "Night sky", "The stars over you tonight, with the Greek story behind each constellation.", "Show me Orion", "sky"),
    can("solar", "Universe", "Fly from the planets to the stars, through the Milky Way and out to other galaxies. This black hole is drawn the way gravity bends light.", "Take me to a black hole", "solar"),
    can("places", "Real places", "Walk around real places, captured in 3D from photos.", "Open real places", "places"),
  ] },
  { id: "create", name: "Create", all: [
    can("studio", "Studio", "Slides, documents and sheets as real Office files. With an extra download, a strong Windows PC also makes pictures and short silent videos.", "Make slides about black holes", "studio"),
    can("draw", "Whiteboard", "She sketches a plan or an idea, and you draw along.", "Sketch the water cycle", "draw"),
    can("workshop", "Workshop", "Describe a small app and she builds it in front of you.", "Make me a tip calculator", "workshop"),
    can("graphs", "Graphs", "Type a formula and turn the shape around.", "Plot sin x times cos y", "graphs"),
    can("instruments", "Instruments", "Play a piano, a harp or a guitar. She can play along.", "Open the piano", "instruments"),
    can("qr", "QR codes", "Make a code for your wifi, a link or a contact, or read one from a photo.", "Make a QR code for my wifi", "qr"),
  ] },
  { id: "learn", name: "Learn", all: [
    can("lessons", "Lessons", "Twenty-one subjects, from algebra to Spanish, or anything you name. She teaches step by step and asks you again on later days.", "Teach me algebra", "lessons"),
    can("books", "Library", "80,000 free books, to find and read, or to hear in her voice.", "Open the library", "books"),
    can("law", "Law", "Laws of the United States in plain words, with the real laws and court cases behind them. She is not a lawyer, and says so.", "Can my landlord keep my deposit?", "law"),
    can("kids", "Kids’ corner", "Children trace letters and numbers, count, draw and learn colors. She says everything aloud.", "Teach my daughter the alphabet", "kids"),
    can("wiki", "Wikipedia", "Look anything up, also without internet once it is on your device.", "Look up Canberra", "wiki"),
    can("words", "Dictionary", "What a word means and which other words come close, also without internet.", "Open the dictionary", "words"),
    can("body", "Human body", "Take the body apart in 3D and see what each piece does.", "Show me the heart", "body"),
    can("molecules", "Molecules", "Hold caffeine, aspirin or DNA in your hand and see how it is built.", "Show me caffeine", "molecules"),
    can("translate", "Translator", "Two people, two languages, and Athena between them.", "I need to talk to someone who speaks Spanish", "translate"),
  ] },
  { id: "play", name: "Play", all: [
    can("chess", "Chess", "A marble and lapis board, and an opponent who talks about the game.", "Let’s play chess", "chess"),
    can("sudoku", "Sudoku", "Four levels, and hints that tell you why.", "Play an easy sudoku", "sudoku"),
    can("tuner", "Tuner", "Play a string and she shows how far off it is. For guitar, ukulele, violin and more.", "Tune my guitar", "tuner"),
    can("music", "Music", "Your songs and her own pieces, drawn in light across the whole screen. Or rain and waves, until the time you choose.", "Play some music", "music"),
    can("water", "Living water", "Touch the water, slow down and breathe with her.", "Breathe with me", "water"),
    can("physics", "Physics playground", "Drop, push and swing things, and see why they move.", "Open the physics playground", "physics"),
  ] },
  { id: "day", name: "My day", all: [
    can("calendar", "Calendar", "See your week and plan it by asking.", "What’s on my calendar tomorrow?", "calendar"),
    can("reminders", "Reminders", "Timers, alarms and reminders, set in your own words. A running timer stays in sight, and you can pause it.", "Set a pasta timer for 10 minutes", "reminders"),
    can("workout", "Workouts", "She counts you through it while a figure of light shows each move, with the muscles at work in gold.", "Give me a 7 minute workout", "workout"),
    can("mail", "Email", "She reads and sums up your mail, and writes answers. You press send.", "Summarize my unread emails", "mail"),
    can("jobs", "Long jobs", "Give her something to research. She works through it and tells you when the report is ready.", "Research e-bikes for steep hills", "jobs"),
    can("meeting", "Meeting notes", "She listens, writes the notes and finds who promised what.", "Take notes of this meeting", "meeting"),
    can("sites", "Websites", "On a PC she compares prices and fills in forms, and stops before anything is sent.", "Compare prices for a cast iron pan", "sites"),
  ] },
];
/** The big stars are the groups in this order; each has two small ones. */
export const STARS = { files: ["photos", "pc"], world: ["sky", "now"], create: ["studio", "draw"], learn: ["wiki", "body"], play: ["chess", "music"], day: ["calendar", "mail"] };
