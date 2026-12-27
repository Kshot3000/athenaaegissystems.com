/**
 * What she can do, in the same six groups as the tabs of the app. `shown` is
 * the name of a real picture in assets/app; the others show their mark.
 */
const can = (id, name, words, say, shown = "") => ({ id, name, words, say, shown });
export const GROUPS = [
  { id: "files", name: "Files", all: [
    can("pc", "Your PC", "On a PC she finds files, tidies folders and opens apps. She asks first, and a tidy can be undone.", "Find the letter I wrote about the boiler", "pc"),
    can("photos", "Photos", "On a PC, ask about a picture or copy the text out of it. You can crop, straighten and brighten it too. It stays on your device.", "What is this?", "photos"),
    can("files", "Documents", "Give her a PDF or a Word file and ask your question. She shows you the page she read.", "Can I have a dog?", "files"),
    can("writer", "Writer", "Open a Word file, change it and save it as Word again. She can correct a sentence, and you choose whether to take it.", "Open a Word file", "writer"),
    can("sheet", "Spreadsheets", "Open an Excel file, change the numbers and save it again. The formulas work themselves out. Or start with a ready budget.", "Open an Excel file", "sheet"),
    can("scan", "Scan papers", "A photo of a letter or a receipt becomes a flat, clean PDF. She finds the edges and takes the shadows off the paper.", "Scan this letter", "scan"),
    can("pdf", "PDF pages", "Put PDFs together, fill in a form, sign it, or turn a PDF into a Word file. It all happens on your device.", "I need to sign a PDF", "pdf"),
    can("near", "Send files", "Send photos and documents to your phone or another computer over your own Wi-Fi. Nothing goes through the internet.", "Send photos to my phone", "near"),
  ] },
  { id: "world", name: "World", all: [
    can("now", "Right now", "Weather, the air and the pollen, news, sports and markets on one page.", "How is the weather today?", "now"),
    can("markets", "Markets", "Charts of stocks and coins, with every line on them explained in plain words. She shows what the prices did and gives no advice.", "Show me a chart of the S&P 500", "markets"),
    can("sports", "Sports and odds", "Games, scores and tables, and who people expect to win. She explains what the odds mean.", "Who is favored in the Texans game?", "sports"),
    can("world", "World", "The whole planet, live. She flies to each place and tells you what happened there. Here the undersea cables are switched on.", "What’s going on in the world?", "world"),
    can("pulse", "Last 30 days", "What people have been saying about anything, from eight public places, as a tunnel of light through the month.", "What are people saying about the James Webb telescope?", "pulse"),
    can("map", "Maps", "Find a street or a pharmacy, also without internet once the map is on your device.", "Where is the nearest pharmacy?", "map"),
    can("sky", "Night sky", "The stars over you tonight, with the Greek story behind each constellation.", "Show me Orion", "sky"),
    can("solar", "Universe", "Fly from the planets to the stars, through the Milky Way and out to other galaxies. This black hole is drawn the way gravity bends light.", "Take me to a black hole", "solar"),
    can("places", "Real places", "Walk around real places, captured in 3D from photos.", "Open real places", "places"),
  ] },
  { id: "create", name: "Create", all: [
    can("studio", "Studio", "Slides, documents and sheets as real Office files. With an extra download, a strong Windows PC also makes pictures and short silent videos.", "Make slides about black holes", "studio"),
    can("resume", "Resume maker", "Fill in what you did, and the finished page grows beside it. Save it as a PDF or for Word.", "Help me write a resume", "resume"),
    can("invoice", "Invoices", "Say who it is for and what you did. She fills it in, adds it up and keeps a list of who has paid.", "Invoice Sarah Lee for 3 hours of gardening at $40", "invoice"),
    can("cards", "Greeting cards", "For birthdays, thank yous and more, with your own words and your own photo. Send the picture, or print it and fold it.", "Make a card for my mom’s 70th birthday", "cards"),
    can("poster", "Posters and flyers", "Tell her what it is and when, and choose a design. Move anything, then print it. She makes QR codes too, for your wifi or a link.", "Make a garage sale flyer", "poster"),
    can("roomplan", "Room planner", "Draw a room to its real size and move the furniture around. Then look at it from above, or stand inside it.", "Plan my living room, 14 by 16 feet", "roomplan"),
    can("beats", "Beat maker", "Ask for a style and change it by pressing squares: drums, bass, chords and a tune. Save it as a sound file.", "Make me a lo-fi beat", "beats"),
    can("draw", "Whiteboard", "She sketches a plan or an idea, and you draw along.", "Sketch the water cycle", "draw"),
    can("workshop", "Workshop", "Describe a small app and she builds it in front of you.", "Make me a tip calculator", "workshop"),
    can("graphs", "Graphs", "Type a formula and turn the shape around. She solves equations too, and shows you every step.", "Plot sin x times cos y", "graphs"),
    can("instruments", "Instruments", "Play a piano, a harp or a guitar. She can play along.", "Open the piano", "instruments"),
  ] },
  { id: "learn", name: "Learn", all: [
    can("lessons", "Lessons", "Twenty-one subjects, from algebra to Spanish, or anything you name. She teaches step by step and asks you again on later days.", "Teach me algebra", "lessons"),
    can("flash", "Flash cards", "Learn anything a few cards a day. What you missed comes back sooner. She can write the cards, and you look them over first.", "Make flash cards about the planets", "flash"),
    can("books", "Library", "80,000 free books, to find and read, or to hear in her voice.", "Open the library", "books"),
    can("law", "Law", "Laws of the United States in plain words, with the real laws and court cases behind them. She is not a lawyer, and says so.", "Can my landlord keep my deposit?", "law"),
    can("kids", "Kids’ corner", "Children trace letters and numbers, count, draw and learn colors. She says everything aloud.", "Teach my daughter the alphabet", "kids"),
    can("coding", "Coding blocks", "Children learn to code by snapping blocks together. There are fifteen puzzles to solve and pictures to draw, like this one.", "Coding for kids", "coding"),
    can("wiki", "Wikipedia", "Look anything up, also without internet once it is on your device. There is a dictionary beside it.", "Look up Canberra", "wiki"),
    can("body", "Human body", "Take the body apart in 3D and see what each piece does.", "Show me the heart", "body"),
    can("molecules", "Molecules", "Hold caffeine, aspirin or DNA in your hand and see how it is built.", "Show me caffeine", "molecules"),
    can("translate", "Translator", "Two people, two languages, and Athena between them.", "I need to talk to someone who speaks Spanish", "translate"),
  ] },
  { id: "play", name: "Play", all: [
    can("chess", "Chess", "A marble and lapis board, and an opponent who talks about the game.", "Let’s play chess", "chess"),
    can("sudoku", "Sudoku", "Four levels, and hints that tell you why.", "Play an easy sudoku", "sudoku"),
    can("crossword", "Crossword", "A new one every day, and more in three sizes. She shows you a letter when you are stuck.", "Give me today’s crossword", "crossword"),
    can("solitaire", "Solitaire", "Every deal can be won, and a hint shows you the next move.", "Play solitaire", "solitaire"),
    can("jigsaw", "Jigsaw", "Your own photo as a puzzle, or one of her pictures. You choose how many pieces.", "Let’s do a jigsaw puzzle", "jigsaw"),
    can("tuner", "Tuner", "Play a string and she shows how far off it is. For guitar, ukulele, violin and more.", "Tune my guitar", "tuner"),
    can("songbook", "Sheet music", "Old songs as real notes. She plays them for you, and you can change the key, the speed and the instrument.", "Sheet music for Auld Lang Syne", "songbook"),
    can("music", "Music", "Your songs and her own pieces, drawn in light across the whole screen. Or rain and waves, until the time you choose.", "Play some music", "music"),
    can("water", "Living water", "Touch the water, slow down and breathe with her.", "Breathe with me", "water"),
    can("physics", "Physics playground", "Drop, push and swing things, and see why they move.", "Open the physics playground", "physics"),
  ] },
  { id: "day", name: "My day", all: [
    can("calendar", "Calendar", "See your week and plan it by asking. She also makes a wall calendar to print, with your own photos.", "What’s on my calendar tomorrow?", "calendar"),
    can("reminders", "Reminders", "Timers, alarms and reminders, set in your own words. A running timer stays in sight, and you can pause it.", "Set a pasta timer for 10 minutes", "reminders"),
    can("habits", "Habits", "Say “I read today” and she ticks it off. She counts your days in a row and draws them as stars.", "I want to start a habit of reading every day", "habits"),
    can("workout", "Workouts", "She counts you through it while a figure of light shows each move, with the muscles at work in gold.", "Give me a 7 minute workout", "workout"),
    can("reps", "Rep counter", "She watches through the camera and counts your squats and push-ups aloud. The picture is read on your device and never kept.", "Count my squats", "reps"),
    can("mail", "Email", "She reads and sums up your mail, and writes answers. You press send.", "Summarize my unread emails", "mail"),
    can("jobs", "Long jobs", "Give her something to research. She works through it and tells you when the report is ready.", "Research e-bikes for steep hills", "jobs"),
    can("meeting", "Meeting notes", "She listens, writes the notes and finds who promised what.", "Take notes of this meeting", "meeting"),
    can("recorder", "Voice recorder", "Talk, and she writes it down. Take the noise out, cut what you don’t need, and save the sound or the words.", "Record a voice memo", "recorder"),
    can("sites", "Websites", "On a PC she compares prices and fills in forms, and stops before anything is sent.", "Compare prices for a cast iron pan", "sites"),
  ] },
];
/** The big stars are the groups in this order; each has two small ones. */
export const STARS = { files: ["photos", "pc"], world: ["sky", "now"], create: ["studio", "draw"], learn: ["wiki", "body"], play: ["chess", "music"], day: ["calendar", "mail"] };
