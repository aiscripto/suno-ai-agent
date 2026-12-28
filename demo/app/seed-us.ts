// Fictional US demo data. Refuses to run against anything but a local database.
import mongoose from 'mongoose'
import { connectDB } from '../../src/lib/db/connection'
import { Shop, User, Review, Lead } from '../../src/lib/db/models'
import { hashPassword } from '../../src/lib/auth/password'

const uri = process.env.MONGODB_URI ?? ''
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/nexus_demo_/.test(uri)) {
  throw new Error('seed-us only runs on a local database named nexus_demo_*')
}
const industriesOnly = uri.endsWith('nexus_demo_industries')

// Small seeded generator so every run produces the same screens.
let state = 20260115
const rnd  = () => { state = (state * 1664525 + 1013904223) % 4294967296; return state / 4294967296 }
const pick = <T,>(list: T[]) => list[Math.floor(rnd() * list.length)]

type Sentiment = 'positive' | 'negative' | 'complaint' | 'suggestion'
type Theme = [category: string, subcategory: string, rating: number, summary: string, points: string[]]

const THEMES: Record<Sentiment, Theme[]> = {
  positive: [
    ['service',    'friendly server',       5, 'Loved the service. The server remembered their drink order and checked in at the right moments.', ['Attentive server', 'Quick refills', 'Will come back']],
    ['product',    'great brisket',         5, 'Said the smoked brisket was the best they have had in the city.', ['Brisket was tender', 'Generous portion', 'Fair price']],
    ['general',    'birthday dinner',       5, 'Celebrated a birthday with family. The team brought out a dessert and made the night special.', ['Free birthday dessert', 'Warm welcome', 'Great for groups']],
    ['service',    'fast lunch',            4, 'Came in on a short lunch break and was back at work on time.', ['Food in 10 minutes', 'Easy to order']],
    ['facility',   'clean and comfortable', 5, 'Complimented how clean the dining room and patio were.', ['Spotless tables', 'Nice patio']],
    ['behavioral', 'manager went above',    5, 'The manager found a high chair and moved the family to a quieter table without being asked.', ['Helpful manager', 'Family friendly']],
    ['pricing',    'good value',            4, 'Felt the weekday lunch special was great value for the quality.', ['Lunch special', 'Good portions']],
    ['product',    'fresh salads',          4, 'Enjoyed the seasonal salad and said everything tasted fresh.', ['Fresh ingredients', 'Good dressing']],
  ],
  negative: [
    ['service',  'slow drink refills', 2, 'Waited a long time for refills during the dinner rush.', ['Slow refills', 'Server seemed stretched']],
    ['product',  'fries were cold',    2, 'Burger was good, but the fries arrived cold.', ['Cold fries', 'Burger was fine']],
    ['facility', 'too loud',           3, 'Struggled to hear the table over the music.', ['Music too loud', 'Hard to talk']],
    ['pricing',  'price increase',     3, 'Noticed a price increase on a favorite dish.', ['Higher price', 'Still likes the food']],
  ],
  complaint: [
    ['service',    'long wait for table', 1, 'Waited more than 30 minutes past the reservation time.', ['Reservation not honored', 'No updates from host']],
    ['product',    'wrong order',         2, 'Takeout order was missing two items. Would like a refund for them.', ['Two items missing', 'Asked for refund']],
    ['facility',   'restroom not clean',  1, 'Reported that the restroom needed attention.', ['Restroom not clean', 'Told the host']],
    ['behavioral', 'host was dismissive', 1, 'Felt brushed off by the host when asking about the wait.', ['Dismissive tone', 'Left upset']],
    ['pricing',    'charged twice',       2, 'Card was charged twice for one meal.', ['Duplicate charge', 'Needs a call back']],
  ],
  suggestion: [
    ['product',  'more vegetarian options', 4, 'Would love more vegetarian mains on the dinner menu.', ['More vegetarian mains']],
    ['service',  'online waitlist',         4, 'Suggested letting guests join the waitlist from their phone.', ['Online waitlist']],
    ['facility', 'ev charging',             4, 'Asked for EV charging in the parking lot.', ['EV charging']],
    ['product',  'gluten-free menu',        4, 'Asked for a clearly marked gluten-free menu.', ['Gluten-free menu']],
  ],
}

const NAMES = ['Emily Johnson', 'David Nguyen', 'Ashley Brooks', 'Marcus Reed', 'Sofia Ramirez', 'Tyler Bennett', 'Hannah Cole', 'Andre Williams',
  'Megan Foster', 'Jason Patel', 'Rachel Kim', 'Brandon Scott', 'Olivia Hayes', 'Carlos Rivera', 'Lauren Mitchell', 'Kevin Tran', 'Natalie Price', 'Derek Shaw']

// weight = share of volume, mood = how positive the location runs
const LOCATIONS = [
  { name: 'Austin Downtown',       city: 'Austin',    state: 'Texas',      branchCode: 'ATX-01', area: '512', lat: 30.2672, lng: -97.7431,  weight: 1.3, mood: 0.66 },
  { name: 'Nashville Gulch',       city: 'Nashville', state: 'Tennessee',  branchCode: 'BNA-01', area: '615', lat: 36.1527, lng: -86.7836,  weight: 1.0, mood: 0.84 },
  { name: 'Denver LoDo',           city: 'Denver',    state: 'Colorado',   branchCode: 'DEN-01', area: '303', lat: 39.7530, lng: -104.9990, weight: 1.0, mood: 0.78 },
  { name: 'Chicago River North',   city: 'Chicago',   state: 'Illinois',   branchCode: 'CHI-01', area: '312', lat: 41.8925, lng: -87.6341,  weight: 1.2, mood: 0.73 },
  { name: 'San Diego Harbor',      city: 'San Diego', state: 'California', branchCode: 'SAN-01', area: '619', lat: 32.7157, lng: -117.1611, weight: 0.9, mood: 0.80 },
  { name: 'Dallas Uptown',         city: 'Dallas',    state: 'Texas',      branchCode: 'DAL-01', area: '214', lat: 32.8004, lng: -96.8011,  weight: 1.0, mood: 0.70 },
  { name: 'Phoenix Midtown',       city: 'Phoenix',   state: 'Arizona',    branchCode: 'PHX-01', area: '602', lat: 33.4942, lng: -112.0740, weight: 0.8, mood: 0.52 },
  { name: 'Tampa Bay',             city: 'Tampa',     state: 'Florida',    branchCode: 'TPA-01', area: '813', lat: 27.9506, lng: -82.4572,  weight: 0.8, mood: 0.75 },
]

const INDUSTRY_SHOPS = [
  { tenantId: 'demo-hotel',  name: 'Scottsdale Front Desk', city: 'Scottsdale', state: 'Arizona',    branchCode: 'HTL-01' },
  { tenantId: 'demo-auto',   name: 'Boulder Service Bay',   city: 'Boulder',    state: 'Colorado',   branchCode: 'AUT-01' },
  { tenantId: 'demo-retail', name: 'San Jose Store',        city: 'San Jose',   state: 'California', branchCode: 'RTL-01' },
]

const DAY = 86_400_000

async function seedReviews(shops: Array<(typeof LOCATIONS)[number] & { id: string }>) {
  const reviews: object[] = []
  const leads: object[] = []
  const now = Date.now()
  let serial = 1000

  for (const shop of shops) {
    const total = Math.round(62 * shop.weight)
    for (let i = 0; i < total; i++) {
      const roll = rnd()
      const rest = 1 - shop.mood
      const sentiment: Sentiment = roll < shop.mood ? 'positive'
        : roll < shop.mood + rest * 0.34 ? 'negative'
        : roll < shop.mood + rest * 0.72 ? 'complaint' : 'suggestion'
      // Phoenix has one clear, fixable pattern: long waits.
      const theme = shop.branchCode === 'PHX-01' && sentiment === 'complaint' && rnd() < 0.6
        ? THEMES.complaint[0] : pick(THEMES[sentiment])
      // Volume grows through the year; the newest entry is a few hours old.
      const ageDays = 0.15 + 330 * Math.pow(rnd(), 1.45)
      const createdAt = new Date(now - ageDays * DAY)
      const [category, subcategory, rating, summary, points] = theme
      const id = crypto.randomUUID()
      const ticket = sentiment === 'positive' ? null : {
        ticketId: `${sentiment === 'complaint' ? 'CMP' : sentiment === 'negative' ? 'NEG' : 'SUG'}-${createdAt.getFullYear()}-${(serial++).toString(36).toUpperCase().padStart(6, 'K7')}`,
        ticketType: sentiment,
        ticketPriority: rating === 1 ? 'urgent' : rating === 2 ? 'high' : 'normal',
        slaDueAt: new Date(createdAt.getTime() + (rating === 1 ? 4 : rating === 2 ? 24 : 72) * 3_600_000),
      }
      const status = sentiment === 'positive' || ageDays > 14 ? 'resolved' : ageDays > 6 ? pick(['contacted', 'resolved']) : 'pending'
      reviews.push({
        _id: id, shopId: shop.id, sentiment, category, subcategory, rating, items: '[]', summary,
        keyPoints: JSON.stringify(points), status, createdAt, ...ticket,
        transcript: JSON.stringify([
          { role: 'assistant', content: "Hi, I'm Ava. How was your visit today?" },
          { role: 'user', content: summary },
        ]),
      })
      if (sentiment !== 'positive' || rnd() < 0.3) {
        const name = pick(NAMES)
        leads.push({
          _id: crypto.randomUUID(), reviewId: id, name, createdAt,
          email: `${name.toLowerCase().replace(' ', '.')}@example.com`,
          phone: `(${shop.area}) 555-01${String(Math.floor(rnd() * 100)).padStart(2, '0')}`,
        })
      }
    }
  }
  await Review.insertMany(reviews)
  await Lead.insertMany(leads)
  return reviews.length
}

async function seed() {
  await connectDB()
  await mongoose.connection.dropDatabase()
  await Promise.all([Shop, User, Review, Lead].map((m) => m.syncIndexes()))

  const source = industriesOnly
    ? INDUSTRY_SHOPS
    // Shop.tenantId is unique, so each location gets its own suffix; the agent
    // account below carries the tenant that sets the persona.
    : LOCATIONS.map(({ area, weight: _w, mood: _m, ...s }) => ({ ...s, tenantId: `demo-restaurant-${s.branchCode}`, phone: `(${area}) 555-0100` }))
  const created = await Shop.insertMany(source.map((s) => ({ _id: crypto.randomUUID(), ...s })))

  const passwordHash = await hashPassword('demo-only')
  const agents = created
    .filter((s) => industriesOnly || s.branchCode === 'ATX-01')
    .map((s) => ({ username: `agent-${s.branchCode!.toLowerCase()}`, role: 'agent', shopId: s._id, tenantId: industriesOnly ? s.tenantId : 'demo-restaurant', passwordHash }))
  await User.insertMany([...agents, { username: 'admin', role: 'admin', passwordHash }])

  const count = industriesOnly ? 0
    : await seedReviews(LOCATIONS.map((l) => ({ ...l, id: String(created.find((s) => s.branchCode === l.branchCode)!._id) })))
  console.log(`Seeded ${created.length} locations, ${count} conversations`)
}

seed().then(() => mongoose.disconnect()).catch((err) => { console.error(err); process.exit(1) })
