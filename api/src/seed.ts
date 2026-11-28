import { config as loadEnv } from 'dotenv';
loadEnv();
import * as mongoose from 'mongoose';
import { PersonSchema } from './people/person.schema.js';
import { SiteSchema } from './sites/site.schema.js';
import { VisitSchema } from './visits/visit.schema.js';
import { sanitizeAndRewriteLinks } from './sites/sanitize.js';

const uri = process.env.MONGODB_URI ?? 'mongodb://127.0.0.1:27017/wyxan';

const PEOPLE = ['Amara', 'Dev', 'Mira', 'Yusuf', 'Sana'];

const SITES = [
  {
    address: 'tidepool.zz',
    title: 'Notes on Rock Pools',
    authorName: 'Amara',
    html: `<h1>Notes on Rock Pools</h1><p>I go down to the rocks an hour before low tide, when the pools are still and clear. A rock pool is a small sea that forgot to leave. In the best ones you will find a whole arrangement: anemones shut tight like fists, a crab holding its corner, periwinkles grazing the stone in slow lines. The trick is to look longer than feels reasonable. Most of what lives here only moves once it believes you have gone. I keep my longer observations in my <a href="reef-notes.zz">reef notes</a>, and the walk back past the boats is in <a href="harbor.zz">the harbor log</a>. Someone once told me about a pool that never empties at <a href="gone.zz">gone.zz</a>, though I have never found it on any map.</p>`,
  },
  {
    address: 'reef-notes.zz',
    title: 'Reef Notes',
    authorName: 'Dev',
    html: `<h1>Reef Notes</h1><p>A reef is a city that builds its own buildings. The coral does the masonry, the fish do the arguing, and everything eats something smaller that wandered too close. I learned to read a reef the way you read <a href="tidepool.zz">the tide pools</a> back home: slowly, and from the edge first. What surprised me most is the noise — a healthy reef crackles like a fire. If you want the darker end of the same water, I keep a page on <a href="deep.zz">things that live in the deep</a>, where the city gives up and the lanterns come out.</p>`,
  },
  {
    address: 'harbor.zz',
    title: 'The Harbor Log',
    authorName: 'Amara',
    html: `<h1>The Harbor Log</h1><p>Every harbor keeps two clocks: the tide and the ferry bell. I write this log most evenings from the bench above the moorings. Arrivals today: a green trawler with a torn flag, two sailing boats arguing politely for the same buoy, and the post boat, late as always. The pools I study are a short walk west, written up in my <a href="tidepool.zz">notes on rock pools</a>. If you are crossing tomorrow, read the <a href="ferries.zz">ferries page</a> before you pack — the morning boat waits for no one, not even the harbor master.</p>`,
  },
  {
    address: 'ferries.zz',
    title: 'Ferries of the North Coast',
    authorName: 'Yusuf',
    html: `<h1>Ferries of the North Coast</h1><p>There are three boats worth knowing on this coast. The early ferry leaves at six and smells of diesel and bread. The midday boat is the social one — everyone crossing has news. The last ferry is for people who misread the sky. Times change with the season, so check <a href="harbor.zz">the harbor log</a> on the day. Most crossings end at <a href="island.zz">the island</a>, where I recommend arriving hungry and leaving before the gulls organise. A ferry is a promise the sea lets us keep most days.</p>`,
  },
  {
    address: 'island.zz',
    title: 'A Small Island Guide',
    authorName: 'Mira',
    html: `<h1>A Small Island Guide</h1><p>The island is one hill, one village, and one road that gives up halfway. Come off <a href="ferries.zz">the ferry</a> and turn left for the bakery; turn right and you are already at the far shore. There is a lighthouse on the point, and the keeper's own account is at <a href="lighthouse.zz">the lighthouse notes</a> — read it before you climb, because he counts his steps and expects you to as well. Stay for the evening if you can. The island at dusk explains itself better than I can.</p>`,
  },
  {
    address: 'lighthouse.zz',
    title: "The Lighthouse Keeper's Notes",
    authorName: 'Dev',
    html: `<h1>The Lighthouse Keeper's Notes</h1><p>One hundred and twelve steps. I count them every night because the light does not care whether I am tired. From the gallery you can see <a href="island.zz">the island</a> entire, and on clear nights the mainland pretending to be closer than it is. Keepers before me wrote the weather in the margins of their logs; I write it plainly. When the fog comes in, I think about the water below and the things moving in it — I keep those thoughts with my notes on <a href="deep.zz">the deep</a>. There was once a second light marked at <a href="missing.zz">missing.zz</a> on the old charts. There is nothing there now but gulls.</p>`,
  },
  {
    address: 'deep.zz',
    title: 'Things That Live in the Deep',
    authorName: 'Mira',
    html: `<h1>Things That Live in the Deep</h1><p>Below two hundred metres the sun gives up, and the animals start carrying their own weather: lanterns, mirrors, teeth made of light. Nothing down there wastes anything. A fish that has never seen the surface still knows the shape of hunger. I first got interested in dark water snorkelling over <a href="reef-notes.zz">the reef</a> at night, and the keeper at <a href="lighthouse.zz">the lighthouse</a> argues the deep starts wherever you stop being able to see the bottom. He is not wrong. The deep is not empty. It is just private.</p>`,
  },
  {
    address: 'quiet.zz',
    title: 'On Quiet Rooms',
    authorName: 'Yusuf',
    html: `<h1>On Quiet Rooms</h1><p>Every town should keep one quiet room. Not silent — quiet. The difference is that silence is an absence and quiet is a presence: the sound of pages, rain doing its paperwork on the roof, somebody thinking in the next chair. I found the best one inside <a href="library.zz">the tiny library</a> two streets from the harbor, where the chairs are older than the readers and nobody minds. If you go, take the corner seat. From there you can watch the whole room read, which is the closest thing to watching people dream while awake.</p>`,
  },
  {
    address: 'library.zz',
    title: 'The Tiny Library',
    authorName: 'Amara',
    html: `<h1>The Tiny Library</h1><p>Our library has four shelves and strong opinions. The travel shelf leans; the sea shelf is the biggest, because everyone here borrows the water twice — once in a boat and once in a book. I shelve on Thursdays. My own contributions to the town's reading include the <a href="tidepool.zz">rock pool notes</a> by the door, and the reading room at the back is described better than I can manage in <a href="quiet.zz">on quiet rooms</a>. Borrowers may take two books. Dreamers may take three; we know who you are.</p>`,
  },
  {
    address: 'weather.zz',
    title: 'Mountain Weather Notes',
    authorName: 'Dev',
    html: `<h1>Mountain Weather Notes</h1><p>Mountain weather is not forecast, it is negotiated. The valley says fine morning; the ridge files an objection by noon. I keep these notes for walkers crossing to the coast road: read the lenticulars like headlines, trust the birds over the barometer, and if the sheep come down in a line, come down ahead of them. When the pass closes, the sensible route is the long way round by <a href="island.zz">the island road</a> ferry. Weather is the only author who revises after publication.</p>`,
  },
];

// [person, time (2026-11-02), address, via]
const VISITS: [string, string, string, string][] = [
  ['Sana', '10:02', 'tidepool.zz', 'typed'],
  ['Sana', '10:04', 'harbor.zz', 'link'],
  ['Sana', '10:06', 'ferries.zz', 'link'],
  ['Sana', '10:09', 'island.zz', 'link'],
  ['Sana', '10:12', 'lighthouse.zz', 'link'],
  ['Sana', '10:15', 'deep.zz', 'link'],
  ['Sana', '10:18', 'reef-notes.zz', 'link'],
  ['Sana', '10:21', 'tidepool.zz', 'link'],
  ['Sana', '10:24', 'quiet.zz', 'typed'],
  ['Sana', '10:26', 'library.zz', 'link'],
  ['Sana', '10:31', 'gone.zz', 'typed'],
  ['Sana', '10:33', 'weather.zz', 'typed'],
  ['Amara', '10:05', 'tidepool.zz', 'typed'],
  ['Amara', '10:08', 'reef-notes.zz', 'link'],
  ['Amara', '10:14', 'deep.zz', 'link'],
  ['Amara', '10:20', 'reef-notes.zz', 'back'],
  ['Amara', '10:23', 'tidepool.zz', 'back'],
  ['Amara', '10:29', 'library.zz', 'typed'],
  ['Amara', '10:35', 'quiet.zz', 'link'],
  ['Dev', '10:07', 'reef-notes.zz', 'typed'],
  ['Dev', '10:11', 'tidepool.zz', 'link'],
  ['Dev', '10:16', 'harbor.zz', 'link'],
  ['Dev', '10:25', 'lighthouse.zz', 'typed'],
  ['Dev', '10:30', 'island.zz', 'link'],
  ['Dev', '10:38', 'missing.zz', 'typed'],
  ['Mira', '10:10', 'island.zz', 'typed'],
  ['Mira', '10:13', 'lighthouse.zz', 'link'],
  ['Mira', '10:19', 'deep.zz', 'link'],
  ['Mira', '10:27', 'reef-notes.zz', 'link'],
  ['Mira', '10:34', 'deep.zz', 'back'],
  ['Yusuf', '10:15', 'ferries.zz', 'typed'],
  ['Yusuf', '10:22', 'harbor.zz', 'link'],
  ['Yusuf', '10:28', 'ferries.zz', 'back'],
  ['Yusuf', '10:36', 'quiet.zz', 'typed'],
];

export interface SeedSummary {
  people: number;
  sites: number;
  visits: number;
}

/**
 * Load the demo data (people, sites, visits) into MongoDB.
 *
 * Uses its own dedicated Mongoose connection and closes it when done,
 * so it can run safely inside a long-lived process (the Vercel
 * serverless entry calls this for the one-time POST /__seed route)
 * without touching the Nest app's connection. Returns a summary of
 * how many documents were inserted.
 */
export async function runSeed(): Promise<SeedSummary> {
  const connection = await mongoose.createConnection(uri).asPromise();
  try {
    const Person = connection.model('Person', PersonSchema);
    const Site = connection.model('Site', SiteSchema);
    const Visit = connection.model('Visit', VisitSchema);

    await Person.deleteMany({});
    await Site.deleteMany({});
    await Visit.deleteMany({});

    await Person.insertMany(PEOPLE.map((name) => ({ name })));
    await Site.insertMany(
      SITES.map((s) => ({ ...s, html: sanitizeAndRewriteLinks(s.html) })),
    );
    await Visit.insertMany(
      VISITS.map(([personName, time, address, via]) => ({
        personName,
        address,
        via,
        at: new Date('2026-11-02T' + time + ':00.000Z'),
      })),
    );

    const summary: SeedSummary = {
      people: PEOPLE.length,
      sites: SITES.length,
      visits: VISITS.length,
    };
    console.log(
      'Seeded: ' +
        summary.people +
        ' people, ' +
        summary.sites +
        ' sites, ' +
        summary.visits +
        ' visits',
    );
    return summary;
  } finally {
    await connection.close();
  }
}

async function main() {
  await runSeed();
  process.exit(0);
}

if (process.argv[1]?.endsWith('seed.ts') || process.argv[1]?.endsWith('seed.js')) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
