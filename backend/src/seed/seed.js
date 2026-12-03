// Usage: npm run seed   (wipes the database, then inserts demo data)
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Item } from '../models/Item.js';
import { Claim } from '../models/Claim.js';
import { Notification } from '../models/Notification.js';
import { Report } from '../models/Report.js';

if (env.isProd && !process.argv.includes('--force')) {
  console.error('Refusing to wipe a production database. Re-run with --force if you are sure.');
  process.exit(1);
}

const STUDENT_PASSWORD = 'Student@123';
const daysAgo = (n) => new Date(Date.now() - n * 24 * 3600 * 1000);
// Tiny inline SVG placeholders so seeded items have pictures without external files
const img = (label, color) => ({
  url: `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="400"><rect width="600" height="400" fill="${color}"/><text x="300" y="215" font-family="sans-serif" font-size="34" fill="#fff" text-anchor="middle">${label}</text></svg>`,
  )}`,
  publicId: 'seed',
});

await connectDB();
await Promise.all([User, Item, Claim, Notification, Report].map((m) => m.deleteMany({})));

const admin = await User.create({ name: 'Campus Admin', email: process.env.ADMIN_EMAIL || 'admin@campus.edu', password: process.env.ADMIN_PASSWORD || 'Admin@12345', role: 'admin' });

const names = [['Aarav Sharma', 'Computer Science', '3rd'], ['Meera Iyer', 'Mechanical', '2nd'], ['Rohan Verma', 'Electronics', '4th'], ['Priya Nair', 'Biotech', '1st'], ['Kabir Singh', 'Civil', '3rd']];
const students = [];
for (const [i, [name, department, year]] of names.entries())
  students.push(await User.create({ name, email: `${name.split(' ')[0].toLowerCase()}@campus.edu`, password: STUDENT_PASSWORD, profile: { department, year, phone: `98000000${10 + i}` } }));
const [aarav, meera, rohan, priya, kabir] = students;

const base = [
  [rohan, 'found', 'Black Dell laptop bag', 'bags', 'Main Library', 1, 'Black backpack with a laptop sleeve found on the second-floor reading desk.', 'Silver keychain with a red tag; a notebook labelled "DSA" inside', 'Handed to library help desk', '#3f51b5'],
  [aarav, 'lost', 'Blue water bottle (Milton)', 'accessories', 'Sports Complex', 2, 'Lost a 1L blue Milton bottle after football practice near the east gate.', 'Dent near the base, sticker of a rocket on the side', '', '#2563eb'],
  [meera, 'found', 'Student ID card', 'id-documents', 'Cafeteria', 3, 'ID card found on a cafeteria table. Photo ID of a student from engineering.', 'Name is on the card (verify by naming the roll number prefix)', 'Security desk, Admin Building', '#0f766e'],
  [priya, 'lost', 'Apple AirPods case (white)', 'electronics', 'Computer Lab', 1, 'Lost a white AirPods charging case somewhere in Computer Lab 2.', 'Initials "PN" scratched inside the lid', '', '#7c3aed'],
  [kabir, 'found', 'Set of three keys on a ring', 'keys', 'Hostel Block A', 4, 'Three keys on a green carabiner ring found near the Block A entrance.', 'Small brass key with number 214 stamped on it', 'Warden office, Hostel Block A', '#b45309'],
  [aarav, 'found', 'Casio scientific calculator', 'electronics', 'Lecture Hall Complex', 5, 'Casio fx-991EX found in LH-3 after the morning exam.', 'Name written in marker on the back cover', 'Department office', '#475569'],
  [rohan, 'lost', 'Brown leather wallet', 'wallets', 'Student Center', 2, 'Brown bifold wallet lost near the student center stairs. Contains some cards.', 'A metro card and a library card inside', '', '#92400e'],
  [meera, 'lost', 'Engineering Mathematics textbook', 'books-stationery', 'Main Library', 6, 'Lost a Kreyszig Advanced Engineering Mathematics textbook with sticky notes.', 'Name on first page, yellow sticky tabs on chapters 2 and 5', '', '#be123c'],
  [priya, 'found', 'Grey hoodie', 'clothing', 'Auditorium', 3, 'Grey zip-up hoodie left on a seat after the cultural event.', 'Hostel laundry tag on the collar', 'Auditorium reception', '#52525b'],
  [kabir, 'lost', 'Prescription glasses (black frame)', 'accessories', 'Cafeteria', 1, 'Black rectangular prescription glasses in a blue case, lost at lunch.', 'Case has a torn zipper, small crack in the left lens corner', '', '#0e7490'],
  [aarav, 'found', 'Silver wristwatch', 'accessories', 'Parking Area', 7, 'Silver analog wristwatch found beside the bike stand.', 'Engraving on the back plate', 'Security desk, Admin Building', '#6b7280'],
  [rohan, 'lost', 'USB-C charger and cable', 'electronics', 'Lecture Hall Complex', 4, '65W white USB-C charger with a braided cable left in LH-1.', 'Cable tied with a blue velcro strap', '', '#1d4ed8'],
];
const items = [];
for (const [owner, itemType, title, category, location, ago, description, additionalDetails, handoverLocation, color] of base)
  items.push(await Item.create({ owner, itemType, title, category, location, eventDate: daysAgo(ago), description, additionalDetails, handoverLocation, images: [img(title.split(' ').slice(0, 3).join(' '), color)], createdAt: daysAgo(ago) }));

const claimIn = (item, claimant, message, verificationDetails) => ({
  item: item._id, claimant: claimant._id, listingOwner: item.owner, kind: item.itemType === 'found' ? 'ownership' : 'found_response',
  message, verificationDetails, statusHistory: [{ status: 'pending', changedBy: claimant._id }],
});

// Pending claims on the laptop bag (two competing claimants)
const c1 = await Claim.create(claimIn(items[0], aarav, 'This is my bag. I left it on Tuesday while going to class.', 'Red-tag keychain, DSA notebook, and a Dell charger in the front pocket.'));
const c2 = await Claim.create(claimIn(items[0], kabir, 'I think this is mine, a black backpack.', 'Black bag with a laptop.'));
// Pending response on a lost item
const c3 = await Claim.create(claimIn(items[1], rohan, 'I found a blue Milton bottle near the east gate.', 'It has a rocket sticker.'));
// Approved claim (item is claimed, awaiting handover)
const c4 = await Claim.create({ ...claimIn(items[4], rohan, 'These are my hostel room keys, room 214.', 'Brass key stamped 214 and green carabiner.'), claimStatus: 'approved' });
c4.statusHistory.push({ status: 'approved', changedBy: kabir._id, note: 'Details match' });
await c4.save();
await Item.updateOne({ _id: items[4]._id }, { listingStatus: 'claimed' });
// Completed claim (item returned)
const c5 = await Claim.create({ ...claimIn(items[2], priya, 'This ID card belongs to me.', 'Roll number starts with 21ME.'), claimStatus: 'completed', isActive: false });
c5.statusHistory.push({ status: 'approved', changedBy: meera._id }, { status: 'completed', changedBy: meera._id, note: 'Handed over at cafeteria' });
await c5.save();
await Item.updateOne({ _id: items[2]._id }, { listingStatus: 'returned' });
// Rejected claim
await Claim.create({ ...claimIn(items[5], priya, 'Is this mine?', ''), message: 'I think this calculator is mine, I lost one yesterday.', claimStatus: 'rejected', isActive: false, statusHistory: [{ status: 'pending', changedBy: priya._id }, { status: 'rejected', changedBy: aarav._id, note: 'Could not describe the marking' }] });

const n = (recipient, notificationType, message, item, claim, readStatus = false) => ({ recipient, notificationType, message, relatedItem: item._id, relatedClaim: claim?._id, readStatus });
await Notification.insertMany([
  n(rohan, 'claim_received', 'Aarav Sharma submitted a claim on "Black Dell laptop bag"', items[0], c1),
  n(rohan, 'claim_received', 'Kabir Singh submitted a claim on "Black Dell laptop bag"', items[0], c2),
  n(aarav, 'claim_received', 'Rohan Verma says they found "Blue water bottle (Milton)"', items[1], c3),
  n(rohan, 'claim_approved', 'Your claim on "Set of three keys on a ring" was approved. Check the claim for contact details.', items[4], c4),
  n(priya, 'claim_completed', 'The handover of "Student ID card" was marked complete.', items[2], c5, true),
]);

await Report.create({ reporter: meera._id, reportedItem: items[10]._id, reason: 'fraud', description: 'This looks like a duplicate of another watch listing.' });

console.log('\nSeed complete.\n');
console.log(`Admin:    ${admin.email} / ${process.env.ADMIN_PASSWORD || 'Admin@12345'}`);
console.log(`Students: ${students.map((s) => s.email).join(', ')}  (password: ${STUDENT_PASSWORD})\n`);
await disconnectDB();
