# Athena: an open-source AI that lives on your own computer

How she thinks, remembers and acts without sending your life to someone else's server

Version 2.7, January 2027

## Abstract

Athena is a free, open-source AI assistant that runs on the computer of the person she works for. Her language model, her hearing, her voice and her memory are files on that computer, so a conversation with her does not have to leave the room. She goes online only for things that live there, such as news, weather and web searches. Each request her app sends to the internet passes through one place, which writes it down for the owner to read and can refuse it.

This paper explains how she is built and why. It covers how she shows you the world, what happens between a question and an answer, how she remembers by meaning, why she asks before she acts, and how the project decides that something is true. Numbers are given only where someone measured them, with the machine they came from. Section 15 lists what is not proven yet, and it matters as much as the rest: Athena is still being finished and tested. Early test builds for Windows [25] and Android [26] have been public since December 2026.

## 1. Why she exists

Most AI assistants run on computers that belong to someone else. To get an answer, your words travel to a company's servers, and the answer travels back. This works well, and it has three costs.

- **Privacy.** The questions people ask an assistant are often the ones they would ask nobody else. Once those words are on another computer, you depend on its owner's promises.
- **Dependence.** The provider can change the model, the rules or the terms at any time, and the assistant stops when the service does.
- **Trust.** You cannot look inside. You are told what happens to your words, and you cannot check it.

Until recently there was no good alternative, because useful language models did not fit on an ordinary computer. Now they do. The model Athena uses every day is a 2.7 GB file [1]. The model that gives her a voice has 82 million parameters, which is tiny by today's standards [2]. Both are open and may be used and shared by anyone under the Apache 2.0 licence.

![Two scenes side by side. On the left, a question leaves a house, travels to a row of distant servers and comes back as an answer. On the right, the same question goes from a person to Athena's glowing orb and back, and never leaves the house.](video/words.mp4 "Figure 1. Where your words go. With a cloud assistant the question travels to someone else's computer. With Athena the thinking happens inside your own.")

A private model is only half of the work. An assistant that can open files, use websites and move things around can also do harm, by mistake or because a page it reads contains hidden instructions. Security researchers call this prompt injection, and it is the first entry on the OWASP list of risks for language model applications [3]. So the larger part of Athena is not the model. It is the careful machinery around it, and most of this paper is about that.

## 2. What counts as proven here

Three words have a fixed meaning in this paper.

- **Measured** means that someone ran it and wrote down a number, and the paper names the machine.
- **Checked** means that an automatic test or a recorded trial shows it working. Unless the text says otherwise, this was on a Linux machine without a graphics card, often with the real models.
- **Not proven** means that the code exists and nobody has yet shown it working where it counts, such as on a phone or with a microphone in a noisy kitchen.

Statements about how the code behaves describe the public repository at commit `3227656`, from 23 December 2026, UTC [4]. Where something came later, the text names the version.

## 3. Six principles

1. **The owner's device does the thinking.** Language, hearing, speech and memory work without an internet connection once their files are there.
2. **She asks before she acts.** Moving a file, opening a program, sending a form or unlocking a door needs a yes from the owner, given at that moment and for that action.
3. **What comes from outside is information, never an order.** A web page, a document or an email can tell her facts. It cannot give her instructions.
4. **Nothing goes online unseen.** The app has one door to the internet, with a list beside it and a lock on it.
5. **No claim without evidence.** She says what she did, not what she meant to do. The project holds itself to the same rule.
6. **Every part can be replaced.** Models improve every few months. She is built so that a better one can take the place of the last.

## 4. What she can do

Athena's home screen shows a glowing orb with stars around it, and each star opens something she can do. Most of it also opens by asking in plain words. The table shows the main groups, as of version 0.1.8 [27].

| Group | Examples |
| --- | --- |
| Files | Answers questions about PDF and Word files and photos, edits Word and Excel files, joins and signs PDFs, blacks out words in them, finds a file from a description, tidies a folder and can undo it, sends files to a phone over your own Wi-Fi |
| World | God's Eye, a live globe with news, weather, earthquakes and aircraft; Last 30 days; the night sky and when the space station passes, the universe from the planets to other galaxies, markets, sports, offline maps |
| Create | Slides, documents and spreadsheets as real Office files, pictures, short videos, 3D scenes with Blender, video editing, diagrams, resumes, invoices, posters, a room planner in 3D, a beat maker, small apps and scripts |
| Learn | Lessons that come back for review on later days, equations solved step by step, 80,000 free books, laws of the United States with their sources, a page for children, offline Wikipedia, a dictionary, a translator for two people, the human body, molecules, physics |
| Play | Chess on a 3D board, crosswords, solitaire, jigsaws of your own photos, music and instruments |
| My day | Calendar, email, reminders and routines, habits, workouts, meeting notes, long research jobs, websites, the smart home |

The app itself recognises most everyday requests by fixed rules and opens the right thing at once, without asking the model. This is quick, it cannot be argued with, and it works before a model is loaded. On one list of 265 everyday requests, the app handled 183 this way [5]. The model gets the rest.

Some abilities depend on the device. Photos, painting, videos, websites, tidying folders and looking at the screen are for the PC. A child's profile has far fewer of them, on purpose.

New pages bring their own checks. Small models invent laws and court cases, so on the Law page plain code takes out every sentence that names a law or a case that is not among the sources on the page, before it is shown or read aloud. With no source at all, the model is not asked [28]. She is not a lawyer, and the page says so.

## 5. God's Eye and Last 30 days

Two of her screens answer what people most often want to know about the world outside: what is happening, and what is everyone saying? Both go online to do it. Neither needs an account or a key, and both name the source of everything they show. They are shown here as they look in version 0.1.2, which was built from commit `efb9bff` [27].

### God's Eye: the living globe

God's Eye is Athena's globe of the whole Earth. In the app it is called World. Ask "what's going on in the world?" and the globe opens, flies to one event after another, and she tells you about each. No language model writes that briefing. It is put together from the facts in the feeds, each with its source and its age, so she cannot embroider it [6].

Behind the Earth stands the real night sky. It holds the 5,044 stars that a person can see without a telescope, each in its place and in its own colour, and behind them the Milky Way as the Gaia telescope of the European Space Agency counted its stars. A soft blue glow of air lies around the day side of the Earth. Clouds are bright on the side toward the sun and lay shadows on the ground, and the aurora forecast hangs over the night as curtains of light.

![The Earth turns slowly in space, half in daylight and half in night with city lights. A soft blue glow of air lies around its day side. Gold marks show recent earthquakes. Lines join New York and Honolulu to their temperatures and a point east of Hokkaido to a magnitude 7.1 earthquake. Then the view flies down to Tokyo and opens a card with its weather and a nearby earthquake. At last the whole Earth turns green in night vision. Behind it all stand the stars and the Milky Way.](video/world.mp4 "Figure 2. God's Eye, drawn from real data of 23 December 2026, 03:37 UTC. The marks are the 96 earthquakes of magnitude 4.5 and up in the week before. The clouds are from the day before. The stars stand where they stood at that minute.")

![The World screen of the app. Japan at night seen from space, its cities shining, with gold marks for earthquakes. A card names a magnitude 4.6 earthquake south of Oarai. Below, Athena says: USGS lists 2 earthquakes within 500 kilometres of Tokyo in the past seven days.](app-world.jpg "Figure 3. The same globe in the app, on 23 December 2026. The question was: any earthquakes near Tokyo this week?")

| What you see | Where it comes from |
| --- | --- |
| Headlines | UN News, BBC News, Al Jazeera |
| Earthquakes | US Geological Survey |
| Fires, storms, volcanoes, disaster alerts | NASA EONET and GDACS |
| Weather in 71 cities, clouds, wind, aurora | NOAA |
| Space stations, Starlink, aircraft | CelesTrak and adsb.lol |
| League games | ESPN scoreboards |
| The ground by day and by night | NASA, with Sentinel-2 close-ups by EOX |

With the globe open, click any place or simply ask.

- **"Fly to Tokyo"** opens a card with the local time, the weather, a little background and what happened there lately.
- **"Any earthquakes near Tokyo today?"** counts those within 500 kilometres.
- **"Follow the space station"** puts the camera behind it as it circles the Earth.
- **"Where is the strongest wind?"** finds it in the newest forecast and flies there.
- **Night vision** changes how the Earth looks. It measures nothing.

The globe also says what it does not know. A headline sits at the centre of the first country it names, and its card says so. Close-ups of the ground are pictures from 2016, not live ones. Ships, public cameras and road traffic are missing, because no free source covers them worldwide, and Athena does not simulate what she cannot measure. The idea and the globe engine, CesiumJS, follow God's Eye View, an open-source project by Bilawal Sidhu [7].

### Last 30 days: what people are saying

Ask "what are people saying about the James Webb telescope?" and she asks eight public places at once: Hacker News, Lemmy, Google News, Polymarket, GitHub, Stack Overflow, Apple Podcasts and Dailymotion. The answers become a tunnel of light through the month. You first see it whole from outside, lying among the stars. Each orb is a post, its colour is its source, and a larger orb got more attention. The gold ring is today, and every ring behind it is one day earlier. A stream of light for each place runs along the tunnel and is brightest on the days when that place was loud. The strongest stories are named above and below it, each with a line to its orb. Press one, or ask her to talk you through them, and you fly inside [8]. On a phone the stories come first, with the month as a strip of light above them.

![A tunnel of rings of light lies among the stars, one ring for each of the last 30 days, with a gold ring for today at its near end. About a hundred coloured orbs hang inside it, one for each public post about the James Webb telescope, and streams of light run along its wall. Three stories are named above it. Then the view flies inside to each of the three in turn, and a card names the story, its date and its source. Bars at the bottom show how much was found on each day, and the bar of the day in view carries its date and its count.](video/month.mp4 "Figure 4. Last 30 days, drawn from the real results for the James Webb telescope on 23 December 2026. The stories are told in our own words.")

![The Last 30 days screen of the app. On the left, a list of stories about the James Webb telescope with the number of posts from each place. On the right, the whole month as a tunnel of rings among the stars, with a gold ring for today, coloured orbs inside it and the names of six stories around it. Bars at the bottom show how much was found on each day, and a line above them says how to fly in and how to walk around the month.](app-month.jpg "Figure 5. The same month in the app, seen whole from outside.")

She takes at most 40 results from each place and drops what is off the subject. On 23 December 2026 this question left 94 posts, which the app sorted into 52 stories. Near the top stood a dying star shedding its layers, with 222 points on Lemmy, and the first moons outside our solar system, reported by Hacker News, Lemmy and Google News. The moons show why the sources matter. Some headlines said the telescope had found them. Others said only that it may have. Each stands in the list with its date and its link, so you can judge for yourself.

The ranking is open too. Half of a post's score is how well it fits the question. Attention counts for 30 percent, freshness for 15 and the source for 5. A story that several places report moves up a little. A project that is new on GitHub counts for less, and one with fewer than ten stars is left out, because nobody has had time to know it. The sums come from last30days, an open-source project by Matt Van Horn [9].

Press "Talk me through it" and she flies you to the strongest stories. She can also write a short summary, and that part taught us something. In a test on a real PC, her summary contained opinions that nobody had posted. Now ordinary code checks every sentence. One that names no post, says something its post does not say, or claims to know what people think is left out, and the screen tells you so [10].

These are public posts and not proven facts, and the screen says that as well. Reddit, X, YouTube and TikTok are not searched, because none of them can be read without a key.

## 6. From question to answer

Suppose you have shared a folder with her and you ask: "What is the rent in my lease?" This is what happens.

![Six stars in a ring around Athena's orb. A spark of gold light travels from star to star: you ask, Aegis checks the words, her mind chooses a tool, the permission is checked, the lease is read, and she answers. A line below explains each step.](video/question.mp4 "Figure 6. One question, from start to finish. The model proposes each step, and ordinary code decides whether it may happen.")

1. **The words are checked.** Aegis, her protective layer, looks for known patterns of manipulation and for passwords or keys that should not be there.
2. **Her mind proposes a step.** The model may answer directly, or ask for one of thirteen tools, such as searching a folder, reading a file or looking something up. It can only name a tool and fill in its fields.
3. **Ordinary code decides.** The app checks the request against your permissions. A tool that changes something waits for your yes. A path outside the shared folder is refused, and so are files that usually hold passwords.
4. **The tool runs, and its result is checked.** Text from a file, page or search goes through Aegis before the model sees it, and is marked as information.
5. **She answers.** While she writes, the text is scanned for anything shaped like a password or key before it is shown or spoken. She names the file she used.

Steps 2 to 4 can repeat up to eight times for one question. You see each one in the conversation.

The important line runs between steps 2 and 3. A language model is a very good guesser, and it can be fooled. So the model never holds a key to anything. It can ask, and a set of plain rules it cannot rewrite gives the answer.

### The pieces

The app has two halves. The window draws what you see and is not allowed to reach the internet at all. Native code, written in Rust, does everything that touches the outside: it runs the models, opens files, makes requests and checks every order from the window again before obeying it. On a PC the language model runs beside it in a separate program, llama.cpp [11]. It listens only to this computer, and only to requests that carry a key made new for that session.

## 7. Her mind is a part you can change

Athena is not a language model. She is what surrounds one, and the owner chooses which.

| Model | Download | Meant for |
| --- | --- | --- |
| Qwen3.5 4B | 2.7 GB | Everyone. It is the default on a PC |
| Qwen3.5 2B | 1.3 GB | Phones. It is the default there, because the 4B answers too slowly |
| Qwen3.5 0.8B | 0.5 GB | Slower phones. It gets more facts wrong, and the app says so |
| Muse Glimmer 1.5 30B | 15.7 GB | A PC whose graphics card has 24 GB of memory |
| Qwen3.8 27B | 16.6 GB | An alternative for a strong graphics card |
| Qwen4 35B-A3B | 35.2 GB | A PC with 64 GB of memory and a graphics card with 12 GB |

She also offers Qwen3.5 9B, Gemma 4 12B, gpt-oss 20B and, to adults who choose them, uncensored versions. All are under the Apache 2.0 licence. On first start she looks at the computer, suggests a model that fits, and downloads what is missing after one press of a button. With voice, hearing, memory and eyes for photos that is about 4 GB. Each of these files has a fixed address and a fingerprint inside the app, and one that does not match is deleted.

Bigger is not always quicker, and quick matters. On a four-core processor without a graphics card, "What is the capital of Peru?" took 23.4 seconds to begin when the model was left to think silently first. It took 0.6 seconds once the app learned to recognise simple questions and skip that step [12]. The gain came from the code around the model, not from a smaller one. The 2B and the 0.8B were tried for these quick answers and rejected, because they got plain facts wrong. A phone uses the 2B all the same, because the 4B was too slow there.

## 8. Memory by meaning

You can tell Athena "remember that my sister Maya flies to Lisbon on the 14th of March". Weeks later you ask "when is my sister's trip?" The two sentences share almost no words. A search for words would miss it.

So she compares meaning. A small model turns each note into 384 numbers, arranged so that sentences with similar meanings get similar numbers. Your question becomes numbers in the same way, and the closest notes come to mind first. Up to eight that fit well enough are handed to the language model along with your question.

![A question appears in the middle of a night sky full of stars, each one a note. The stars drift until those with a similar meaning are near the centre. The nearest lights up in gold and shows its words. Then a new question arrives and the whole sky rearranges.](video/memory.mp4 "Figure 7. Remembering by meaning. Each star is one of 60 invented notes. The nearer a star is to the centre, the closer its note is in meaning to the question, as measured with the model Athena uses.")

This was measured on invented facts, with questions written to avoid their words. The settings were chosen on one half of the questions, and the other half was scored once [13].

| 26 unseen questions | Right note found |
| --- | --- |
| Matching words, as before | 8 |
| Matching meaning | 26 |

Meaning can also mislead. Of eight unrelated questions one still matched something: "can you make that shorter?" brought up the note "I like short answers".

Three rules keep this memory yours.

- **She keeps the notes you ask her to keep**, and shows them all on one page.
- **Forgetting is real.** When you say "forget Maya", the note goes and the earlier chats that mention her are set aside. If nothing matches clearly, she names the closest note and asks, and does not delete on a guess.
- **Your devices can share notes without a cloud.** A PC and a phone connect with a one-time code and speak directly over your own network, encrypted with the Noise protocol [14].

## 9. Her voice and ears

You can talk to Athena as you would to a person across the table. Once you have switched it on, you say her name, ask, and she answers aloud. Start speaking while she is speaking, and she stops to listen.

Three small models share the work, and all of them run on the device. A 5 MB listener waits only for her name. Whisper [15] writes down what you say after that. Kokoro [2] turns her answers into speech. Sound is kept in memory just long enough to become words, and it is never written to disk.

| Measured on a four-core Linux machine | Result |
| --- | --- |
| Wrong words, clean speech, 24 requests | 0% |
| Wrong words, with noise 10 dB below the speech | 6.3% |
| Wrong words, with noise 5 dB below the speech | 18.3% |
| Her name heard, clean recordings | 99 of 108 |
| False alarms in 3.4 hours of other people talking | 1 |

The speakers in the first four rows were computer voices, which are easier to understand than people in a real room [16][17]. A spoken word can stop her, but it can never approve an action. Approval has to be pressed.

With one extra download she can listen and answer in Spanish, French, Italian and Portuguese as well as English. In German she can listen and write, and cannot yet speak.

## 10. She asks before she acts

An assistant that only talks can be wrong. One that acts can be wrong in your files. Athena therefore treats every action as a proposal, and shows you exactly what will happen before it does.

![Five loose files lie in a folder. A card asks: Tidy 5 files in Downloads? A press on Allow sends each file gliding into a new folder. Then Undo brings every file back. In the second scene the answer is Don't allow, and nothing moves.](video/yes.mp4 "Figure 8. She asks first. The card lists every move. Nothing happens before the yes, and tidying can be undone.")

Tidying a folder shows how strict this is. Native code makes the plan and keeps it as a ticket that works once and expires after 15 minutes. The window can say only "run that ticket", so what runs is what the card showed. She never deletes and never overwrites. The way back is written down before the first file moves.

The same idea holds elsewhere.

- **Websites.** She may read, search and fill in fields. Pressing anything that sends, books, buys, posts or deletes needs a yes. Passwords, card details and "are you human" checks are always left to you.
- **Code she writes** runs in a closed box with no internet, no files and no way to reach the rest of the app.
- **Other tools** connect through the open Model Context Protocol [18]. A tool may go ahead alone only if it says that it just reads and its name agrees. You can say "always" for some tools, but never for one that sends, buys, shares, runs or deletes.
- **The smart home** goes through the owner's own Home Assistant. Unlocking a door or opening a garage always asks.
- **Children** have a profile of their own, with no internet, files or tools. Native code refuses every command that is not on a short list, so a new feature stays closed to children until someone opens it on purpose.

### Aegis, and what it cannot do

Aegis is a set of screens for known attack patterns and leaked secrets, together with the permission checks described above. The pattern screens are useful and limited, and the project learned this the hard way. In November 2026 an independent round of 39 new attack phrases went straight through, every one of them, and 13 of 20 harmless sentences were stopped by mistake [19]. The screens were extended, and today they judge all 59 correctly. That does not mean the problem is solved. It means that those 59 are known now.

This is why the screens are the outer wall and not the only one. If an attack gets past them, it still meets a model that holds no keys, a permission check it cannot talk to, and a card that a person has to press.

## 11. One door to the internet

Athena is local, and she is not cut off. She can check the weather, read the news and search the web, and once a day she looks for a new version of herself. What matters is that you can see it and stop it.

The window cannot reach the internet, because its own rules allow it to load nothing but the app's files. Every request leaves through native code, which first writes the address on a list. The list stays on your device for up to 30 days, and you can read it on the Privacy page or ask "what went online?" An automatic test fails if anyone adds code that sends a request without passing this door.

![Sparks labelled weather, news and web search leave Athena's orb and pass through a single bright gate at the edge of the device. Each one writes a line on a list. Then a switch turns to Stay offline, the gate closes in gold, and the sparks fade before it.](video/door.mp4 "Figure 9. One door. Every request writes its address on the list before it leaves. With Stay offline on, it is refused before the address is even looked up.")

Say "go offline", and every request is refused before the site's name is even looked up. The switch lives in native code and is still on after a restart. If it cannot be read for some reason, she stays offline.

Some things deserve plain words.

- **Web search is on from the start.** When a question needs fresh information, she may search with words from your question without asking first. You can change this to ask every time, or turn it off.
- **The door covers Athena, not the whole computer.** Windows, Android and other programs make their own connections, and she cannot see or stop them. The same is true of a separate tool program that you choose to connect.
- **Sharing notes and files between your own devices** stays on your own network, so it is not on the list. Files that another device fetches with its browser are not encrypted.

There are no accounts, no advertising and no usage reports sent to the project.

## 12. Long jobs and a team of helpers

Some work takes longer than a chat. Say "research quiet fans and write me a report", and Athena splits the topic into questions. You can change them. You press Start once, and she works between your chats and tells you when the report is ready.

![A plan with three questions. Three helpers named Clio, Urania and Thalia each gather pages at the same time. They take turns to write with Athena's one mind. Themis compares each answer with its pages, sends one sentence back, and the finished report fills up with numbered sources.](video/team.mp4 "Figure 10. A team on one job. Helpers read side by side and write in turn. Themis checks each answer against the pages it came from.")

Each question gets a helper named after one of the Muses. Up to three search and read at the same time. There is only one language model, so they write in turn. A checker called Themis then reads each answer against its pages, and a statement she finds no support for goes back once to be corrected. What still has no support is marked in the report.

Plain code checks what it can. A source number that does not exist is removed. A figure that appears on none of the pages is listed under its question. Themis is the same model reading a second time, so she misses things, and the report is a good start and not the last word.

Your chat always comes first. When you write, the job stops at once and repeats that step later.

## 13. Improving only by evidence

It is tempting to let an AI judge its own work. Research suggests that this goes badly: language models struggle to correct their own reasoning when nothing outside them says what is right [20]. An agent that grades its own homework can talk itself into getting worse.

Athena's harness, the toolkit in the same repository that tests models and routes tasks, follows one rule: **the agent proposes, reality disposes.** A change to its routing rules is scored on practice questions, and then on questions that were held back and never used to suggest changes. It stays only if the practice score rises and the held-back score does not fall. Otherwise it is undone. Either way the result is written down with its scores.

![Two bars show a practice score and a held-back score. A proposed change lifts both, and it is kept. A second change lifts the practice score but lowers the held-back score, so it is undone.](video/proof.mp4 "Figure 11. Improving only by evidence. The first scene shows the real scores of the first recorded cycle, from 9 to 12 of 12 and from 5 to 8 of 8. The second scene is an example.")

Three limits belong here. This loop improves a small set of routing rules, and it does not retrain a language model. It runs in the developer toolkit and does not change the app on your computer by itself. And its scores are not all flattering. On a set of realistic support tickets, the offline rules reach 12 of 12 in practice and only 2 of 8 on the held-back ones. That number is printed by the same command as the good ones.

The project works by the same rule. One person directs it, and a team of AI agents from different makers builds it, now in public. Whoever proposes a change says how it was tested and what was not checked. Nobody may quote a test result they did not produce themselves.

## 14. What has been measured

The Windows test computer below has two NVIDIA RTX 3090 graphics cards with 24 GB each, which is far more than most people own. The other machine is a four-core Linux computer without a graphics card, which is closer to the slow end.

| What | Result | Where |
| --- | --- | --- |
| App tests at commit `3227656` | 1,931 passed, 0 failed, 3 skipped | Linux |
| Harness tests at the same commit | 2,130 passed, 0 failed, 5 skipped | Linux |
| Requests that reached the right place, Qwen3.5 4B [21] | 116 of 118 | Windows |
| The same, Glimmer 1.5 30B [21] | 115 of 118 | Windows |
| Writing speed, Qwen3.5 4B | 184 tokens a second | Windows |
| Writing speed, Glimmer 1.5 30B | 46 tokens a second | Windows |
| First word of an answer, Qwen3.5 4B | 0.1 to 0.2 seconds | Windows |
| First word of an answer, Glimmer 1.5 30B, once warm | 0.2 to 0.8 seconds | Windows |
| From starting the app to a ready model | 7.8 to 8.9 seconds | Windows |
| Screen refresh with the orb, World or Talk open | 144 frames a second | Windows |
| Cities with live weather on God's Eye | 70 of 71 | Windows |
| Last 30 days, one question ("local AI models") | 148 posts in about 8 seconds | Windows |
| Right passage found in offline Wikipedia, unseen questions [22] | 21 of 27 | Linux |

A token is a piece of a word. "The right place" means that a request went to the right tool or screen. It does not say whether every answer was correct. The Windows figures come from the project's own test runs on 22 and 23 December 2026. They are single runs on one computer and not an independent benchmark.

## 15. What is not proven yet

- **The first public builds are early tests.** Version 0.1.0 for Windows [25] and 0.1.1 for Android [26] came out in December 2026, then 0.1.2 to 0.1.8 for both [27]. Until then the project had installed her on one Windows 11 PC and one phone. The Windows installer has no publisher's certificate, so Windows warns about it and Smart App Control blocks it.
- **Updates.** Only versions signed with the project's own key can replace her. Installed by hand on one PC, 0.1.2 kept every chat and model of 0.1.0. Updating by herself has only passed with a stand-in app.
- **Other computers.** The Windows app has not been tried on Windows 10, on laptops, without a graphics card or with other makers' cards.
- **Phones.** Earlier versions were tried on one recent phone, a Galaxy Z Fold7. Version 0.1.8 has not been tried on any phone, and sending files on no real device.
- **Real rooms.** Her hearing was measured with recordings. Distance, accents, children and a television in the background are untested.
- **Real accounts and homes.** Smart home control was checked with a real Home Assistant and its make-believe devices. Real locks and lamps have not been tried.
- **Websites.** The rules for asking first are tested. How well she does in real shops is not.
- **Live sources.** God's Eye and Last 30 days depend on public services. Any of them can change, slow down or turn a request away. A source that fails is named, and nothing is shown in its place.
- **Facts.** A small model gets facts wrong. Sources, checks and plain warnings help, and they do not cure it.
- **Languages.** The five translations were made by an AI, and no native speaker has read them.
- **Accessibility.** Automatic checks pass. Nobody has yet used her with a real screen reader.
- **Security.** There has been no outside audit, neither of the app nor of the encrypted link between devices. A person who can sign in to your computer can read most of what she stores, so use the computer's own password and disk encryption.

This list is meant to get shorter in public. The test plan for a real PC and phone is in the repository [23].

## 16. Open source

Athena is released under the Apache License 2.0. You may use, study, change and share her, and no purchase, account or licence key is needed. The parts she is built from belong to their makers and keep their own licences, which are listed in the repository [24].

| Part | Used for | Licence |
| --- | --- | --- |
| llama.cpp | Running the language models | MIT |
| Tauri | The app window on Windows and Android | MIT or Apache 2.0 |
| Kokoro-82M, sherpa-onnx | Her voice, and running the speech models | Apache 2.0 |
| Whisper | Speech to text | MIT |
| all-MiniLM-L6-v2 | Memory by meaning | Apache 2.0 |
| CesiumJS, three.js | God's Eye and the other 3D views | Apache 2.0, MIT |

You can help in several ways.

- **Read and question.** The claims in this paper point to a file, a test or a measured number. If one does not hold, open an issue.
- **Make an add-on.** A small screen or a skill is a single file. It runs in the same closed box as the code Athena writes, and it must say what it wants to use.
- **Correct a translation.** Each language is one file of plain sentences.
- **Try to break her.** An attack that gets through becomes a test that every later version has to pass.

What comes next is the unglamorous part: learn from other people's PCs and phones, then publish a finished version. There is no date, because the list in section 15 decides.

The code is at [github.com/Kshot3000/Athena-Open-Source-](https://github.com/Kshot3000/Athena-Open-Source-).

## Sources

1. Qwen team, [Qwen3.5-4B model card](https://huggingface.co/Qwen/Qwen3.5-4B). The exact file, its size and its fingerprint are in [packs.json](https://github.com/Kshot3000/Athena-Open-Source-/blob/3227656/apps/athena-aegis/src-tauri/packs.json).
2. hexgrad, [Kokoro-82M model card](https://huggingface.co/hexgrad/Kokoro-82M).
3. OWASP, [LLM01:2025 Prompt Injection](https://genai.owasp.org/llmrisk/llm01-prompt-injection/).
4. [Athena-Open-Source- at commit 3227656](https://github.com/Kshot3000/Athena-Open-Source-/tree/3227656).
5. Athena, [pull request 276](https://github.com/Kshot3000/Athena-Open-Source-/pull/276) and the [list of everyday requests](https://github.com/Kshot3000/Athena-Open-Source-/blob/3227656/apps/athena-aegis/tests/everyday/requests.txt), which has grown since.
6. Athena, [World](https://github.com/Kshot3000/Athena-Open-Source-/blob/efb9bff/docs/ATHENA_WORLD.md).
7. Bilawal Sidhu, [God's Eye View](https://github.com/bilawalsidhu/gods-eye-view).
8. Athena, [Last 30 days](https://github.com/Kshot3000/Athena-Open-Source-/blob/efb9bff/docs/LAST_30_DAYS.md).
9. Matt Van Horn, [last30days](https://github.com/mvanhorn/last30days-skill).
10. Athena, [pull request 328](https://github.com/Kshot3000/Athena-Open-Source-/pull/328).
11. [llama.cpp](https://github.com/ggml-org/llama.cpp).
12. Athena, [Model policy, "Quick replies"](https://github.com/Kshot3000/Athena-Open-Source-/blob/3227656/docs/MODEL_POLICY.md).
13. Athena, [Memory by meaning](https://github.com/Kshot3000/Athena-Open-Source-/blob/3227656/docs/MEMORY.md).
14. Athena, [One memory on your own devices](https://github.com/Kshot3000/Athena-Open-Source-/blob/3227656/docs/MEMORY_SHARING.md), and the [Noise Protocol Framework specification](https://github.com/noiseprotocol/noise_spec).
15. OpenAI, [Whisper](https://github.com/openai/whisper).
16. Athena, [On-device speech recognition](https://github.com/Kshot3000/Athena-Open-Source-/blob/3227656/council/reviews/athena-hears-1/README.md).
17. Athena, [Say "Athena", and talk over her](https://github.com/Kshot3000/Athena-Open-Source-/blob/3227656/council/reviews/hands-free-1/README.md).
18. [Model Context Protocol](https://modelcontextprotocol.io/).
19. Athena, [Security, "SEC-5"](https://github.com/Kshot3000/Athena-Open-Source-/blob/3227656/docs/SECURITY.md).
20. J. Huang and others, [Large Language Models Cannot Self-Correct Reasoning Yet](https://arxiv.org/abs/2310.01798), ICLR 2024.
21. Athena, [pull request 310](https://github.com/Kshot3000/Athena-Open-Source-/pull/310).
22. Athena, [Offline Wikipedia](https://github.com/Kshot3000/Athena-Open-Source-/blob/3227656/docs/OFFLINE_WIKIPEDIA.md).
23. Athena, [The test on a real PC and phone](https://github.com/Kshot3000/Athena-Open-Source-/blob/3227656/docs/PC_TEST.md).
24. Athena, [Third-party notices](https://github.com/Kshot3000/Athena-Open-Source-/blob/3227656/THIRD_PARTY_NOTICES.md).
25. Athena, [version 0.1.0 for Windows](https://github.com/Kshot3000/Athena-Open-Source-/releases/tag/v0.1.0), an early test build, with what to know before installing it.
26. Athena, [version 0.1.1 for Android](https://github.com/Kshot3000/Athena-Open-Source-/releases/tag/v0.1.1), an early test build, with what to know before installing it.
27. Athena, [version 0.1.8 for Windows and Android](https://github.com/Kshot3000/Athena-Open-Source-/releases/tag/v0.1.8), an early test build, with what is new.
28. Athena, [Law](https://github.com/Kshot3000/Athena-Open-Source-/blob/f52cc9a2/docs/LAW.md), "How she is kept from making law up".
