/* ==========================================================================
   THE GUIDE: every word, price and link in the planner lives in this file.

   Making your own version? This is the only file you need to edit.
   Change the text between the quote marks, keep the commas, save, refresh.

     needs: 'kompang'   shows a task only if the couple has that in their day
     cost: [300, 800]   a price range in dollars
     costEach: [1, 5]   a price range per guest
     ask: [ ... ]       questions to put to a vendor before booking
   ========================================================================== */
window.GUIDE = {

  /* ---------- who made this copy ---------- */
  brand: {
    name: 'Natsuku',
    kanji: '懐く',
    motto: 'to be fondly remembered',
    line: 'Wedding photography in Singapore',
    website: 'https://natsukuco.github.io/website/',
    instagram: 'https://instagram.com/natsuku.co',
    instagramName: '@natsuku.co',
    rates: 'https://natsukuco.github.io/natsukutwlcollab/',
    home: 'https://natsukuco.github.io/aiweddingplanner/',
    repo: 'https://github.com/natsukuco/aiweddingplanner'
  },

  /* ---------- the parts of a wedding a couple can switch on or off ---------- */
  parts: [
    { id: 'nikah',     name: 'Nikah',           note: 'the akad and ROMM steps' },
    { id: 'hantaran',  name: 'Hantaran',        note: 'trays exchanged by both families' },
    { id: 'henna',     name: 'Henna',           note: 'berinai before the day' },
    { id: 'kompang',   name: 'Kompang',         note: 'drummers for the walk-in' },
    { id: 'cake',      name: 'Wedding cake',    note: 'a cake-cutting moment' },
    { id: 'shoot',     name: 'Outdoor shoot',   note: 'just the two of you, after' },
    { id: 'honeymoon', name: 'Honeymoon',       note: 'planned with the wedding' }
  ],

  /* ---------- the seven checkpoints ----------
     aim: days before the wedding to finish by, for a year-long plan.
     Shorter plans are squeezed to fit.                                       */
  checkpoints: [
    {
      id: 'bincang', name: 'Bincang', means: 'talk it through', aim: 330,
      motif: 'manggis', motifName: 'tampuk manggis', motifMeans: 'the calyx of a mangosteen',
      goal: 'Agree on the date, the money and the three things you’d never give up.',
      reached: 'You both want the same wedding now. That’s the hardest thing to fix later.',
      tasks: [
        { id: 'date', title: 'Set your date', form: 'date',
          tip: 'No firm date yet? Put your best guess. Every deadline in this plan moves with it.' },
        { id: 'must', title: 'Pick three things you’d never give up', form: 'must',
          tip: 'Write your lists apart, then compare. The places you differ are the useful part.' },
        { id: 'count', title: 'Agree on a guest number', form: 'count',
          tip: 'This one number decides your venue, your caterer and most of your budget.' },
        { id: 'hantaran', title: 'Have the hantaran talk with both families', form: 'hantaran', needs: 'hantaran',
          tip: 'The usual range is $6,000 to $15,000, but it belongs to the families, so let them lead. Settle it early.' },
        { id: 'budget', title: 'Agree on a total you can live with', form: 'budget',
          tip: 'Be honest rather than hopeful. Leave duit salam out of the sum, because nobody can promise you that.' },
        { id: 'split', title: 'Give every dollar a job', form: 'split', tool: 'money',
          tip: 'Start with a suggested split, then change what doesn’t fit. Your must-haves get a bigger share.' }
      ]
    },
    {
      id: 'tempah', name: 'Tempah', means: 'book', aim: 270,
      motif: 'berantai', motifName: 'teluk berantai', motifMeans: 'bays linked in a chain',
      goal: 'Hold your date by booking the people who only take one wedding a day.',
      reached: 'Your date is held. Everyone who matters has it in their calendar.',
      tasks: [
        { id: 'venue', title: 'Book your venue', vendor: 'venue', cost: [5000, 30000],
          tip: 'Stand in the actual room before you pay. Deposits usually don’t come back, and weekdays often cost much less.',
          ask: ['How many guests can it really hold, and in how many sessions?',
                'Is there a prayer space?',
                'Can we bring our own caterer and photographer?',
                'What happens to the deposit if we have to move the date?'] },
        { id: 'catering', title: 'Book your caterer', vendor: 'catering', costEach: [18, 35],
          tip: 'Ask for a tasting. They’ll want your final headcount about 3 to 5 days before.',
          ask: ['Are you halal-certified?',
                'What does the price per guest include: setup, servers, clearing up?',
                'When do you need the final headcount?'] },
        { id: 'photo', title: 'Book your photographer', vendor: 'photo', cost: [2000, 6000], costNote: 'for photo and film together', promo: true,
          tip: 'Don’t judge by the feed. Ask for one full wedding, start to finish.',
          ask: ['Can we see a full event gallery, not only the highlights?',
                'Will you be the one shooting on the day?',
                'When will we get the edited photos?',
                'Are full-resolution files included?',
                'Can we see work shot in light like our venue’s?'] },
        { id: 'video', title: 'Book your videographer', vendor: 'video',
          tip: 'Ask if they’ve worked with your photographer before. Teams who know each other stay out of each other’s frame.',
          ask: ['Can we watch a full-length film as well as a highlight reel?',
                'How many people will be filming?',
                'Is the music licensed, and can we post it?'] },
        { id: 'bridal', title: 'Book your bridal boutique', vendor: 'bridal', cost: [2000, 6000],
          tip: 'Check exactly what the package covers, and drop anything you won’t use.',
          ask: ['Do we have to use your in-house make-up artist?',
                'Is it rental, rent-to-own or made for us?',
                'How many outfit changes does the package cover?',
                'What do overtime and alterations cost?'] },
        { id: 'decor', title: 'Choose your pelamin and flowers', vendor: 'decor',
          tip: 'Bring pictures of your outfits. The pelamin is behind you in most of the photos.' },
        { id: 'emcee', title: 'Book your emcee', vendor: 'emcee', cost: [300, 800],
          tip: 'Give them the full day plan. Rooms go quiet during outfit changes, and a good emcee fills them.' },
        { id: 'kompang', title: 'Book your kompang', vendor: 'kompang', cost: [300, 600], needs: 'kompang',
          tip: 'Groups are taken early for popular dates. Ask how long they’ll play for the walk-in.' }
      ]
    },
    {
      id: 'hias', name: 'Hias', means: 'dress and adorn', aim: 150,
      motif: 'lapan', motifName: 'bunga pecah lapan', motifMeans: 'the eight-petalled flower',
      goal: 'Settle every look, ring and tray, from the nikah to the last outfit change.',
      reached: 'You know what you’re wearing, and when. Now stop scrolling for ideas.',
      tasks: [
        { id: 'outfits', title: 'Plan each outfit', tool: 'outfits',
          tip: 'Most couples have two or three looks. Allow close to an hour away from your guests for each change.' },
        { id: 'mua', title: 'Book your make-up artist', vendor: 'mua', cost: [400, 1200],
          tip: 'Ask for photos from a whole wedding day, and do a trial if you can.',
          ask: ['Have you worked on our skin type and tone?',
                'Will you stay for touch-ups and outfit changes?',
                'Is there an overtime rate?'] },
        { id: 'rings', title: 'Order your rings', line: 'rings', cost: [500, 5000],
          tip: 'Allow 4 to 6 weeks if they’re custom-made.' },
        { id: 'trays', title: 'Prepare the hantaran trays', line: 'trays', needs: 'hantaran',
          tip: 'Agree with the other family on how many trays and what goes in them, then share out the wrapping.' },
        { id: 'cake', title: 'Order the cake', vendor: 'cake', cost: [200, 600], needs: 'cake',
          tip: 'Settle the design, the flavour, and who’s getting it to the venue.' },
        { id: 'henna', title: 'Book your henna artist', vendor: 'henna', cost: [150, 400], needs: 'henna',
          tip: 'Ask how many days before the wedding the stain will look its best.' },
        { id: 'fittings', title: 'Go for your fittings',
          tip: 'Plan on two if you can. Bring the shoes you’ll wear.' }
      ]
    },
    {
      id: 'daftar', name: 'Daftar', means: 'register', aim: 75, needs: 'nikah',
      motif: 'bintang', motifName: 'bunga bintang', motifMeans: 'the star flower',
      goal: 'Get ROMM’s approval, because the nikah can’t go ahead without it.',
      reached: 'It’s official. The registry knows your names.',
      tasks: [
        { id: 'wali', title: 'Get your wali’s consent', needs: 'nikah',
          tip: 'The wali is the bride’s lawful guardian, usually her father. If he can’t act, ROMM follows a set order and asks for proof, so call them early.' },
        { id: 'course', title: 'Prepare for the marriage, too', needs: 'nikah',
          tip: 'Take ROMM’s Our Marriage Journey quiz, then join a programme such as Cinta Abadi. It’s encouraged for first marriages, and eligible couples get a $170 rebate.',
          links: [['See the programmes', 'https://www.marriage.gov.sg/marriage-programmes'], ['Cinta Abadi', 'https://www.cintaabadi.sg/']] },
        { id: 'people', title: 'Settle your Kadi, witnesses and maskahwin', form: 'people', needs: 'nikah',
          tip: 'You pick a Kadi or Naib Kadi from the available list when you apply, and popular dates go first. Any Muslim man above 21 can be a witness. The minimum maskahwin is $100 cash, or a gift such as a ring.' },
        { id: 'docs', title: 'Gather your documents', form: 'docs', tool: 'nikah', needs: 'nikah',
          tip: 'ROMM asks for these with the application itself, so have them ready first.' },
        { id: 'apply', title: 'Apply to ROMM', form: 'apply', tool: 'nikah', needs: 'nikah',
          tip: 'It costs $39 if either of you is a citizen or PR, and $128 if you’re both foreigners.',
          links: [['Apply on marriage.gov.sg', 'https://www.marriage.gov.sg/muslim/marriage-process/submit-marriage-application']] },
        { id: 'meet', title: 'Meet your Kadi', needs: 'nikah',
          tip: 'It’s a face-to-face session called Bersamamu. He stays in touch through your first two years of marriage as well.' },
        { id: 'declare', title: 'Make your declaration with ROMM', needs: 'nikah',
          tip: 'The bride, groom and wali verify their details. If you’re eligible you can do it online. Otherwise it’s a video call or a visit.' }
      ]
    },
    {
      id: 'jemput', name: 'Jemput', means: 'invite', aim: 35,
      motif: 'tabur', motifName: 'bunga tabur', motifMeans: 'scattered flowers',
      goal: 'Know who’s coming, and who’s helping.',
      reached: 'Your people know where to be.',
      tasks: [
        { id: 'list', title: 'Finish your guest list', tool: 'guests', form: 'list',
          tip: 'One line per household is enough: Pak Cik Rahman + 3.' },
        { id: 'invites', title: 'Send the invitations', line: 'invites', cost: [150, 500],
          tip: 'Six to eight weeks before is about right.' },
        { id: 'rsvp', title: 'Chase the replies', tool: 'guests', form: 'rsvp',
          tip: 'Push hardest in the last two weeks. Caterers charge by the head.' },
        { id: 'gifts', title: 'Sort out door gifts', line: 'gifts', costEach: [1, 5],
          tip: 'Order a few more than your headcount, and call in friends for a packing night.' },
        { id: 'two', title: 'Choose two people to run the day', form: 'two',
          tip: 'A maid of honour and a best man who are calm and decisive. That isn’t always your closest friend.' },
        { id: 'jobs', title: 'Give each helper a job', tool: 'helpers',
          tip: 'You can’t run your own wedding. Write down who does what, so nobody has to ask you on the day.' },
        { id: 'transport', title: 'Plan the transport', line: 'transport',
          tip: 'Cover the two of you, the photo team and the make-up artist. Have one driver who does nothing else.' }
      ]
    },
    {
      id: 'atur', name: 'Atur', means: 'arrange', aim: 4,
      motif: 'keluang', motifName: 'siku keluang', motifMeans: 'the flying fox’s elbow',
      goal: 'Get the whole day onto one page, and into the hands of everyone working it.',
      reached: 'Nothing left to organise. Go and rest.',
      tasks: [
        { id: 'plan', title: 'Build your day, hour by hour', tool: 'day',
          tip: 'We’ve filled in a typical Malay wedding day. Change what doesn’t fit yours.' },
        { id: 'confirm', title: 'Confirm every vendor', tool: 'vendors',
          tip: 'Send each one the time, the address and what’s still owed.' },
        { id: 'share', title: 'Share the day plan', form: 'share',
          tip: 'Your two right hands, the emcee and every vendor should be looking at the same page.' },
        { id: 'head', title: 'Give the caterer your final number', form: 'head',
          tip: 'Most want it 3 to 5 days before.' },
        { id: 'envelope', title: 'Prepare the Kadi’s envelope', needs: 'nikah',
          tip: 'It’s an honorarium, so there’s no set price. Around $150 is common. You don’t need one if you’re marrying at ROMM.' },
        { id: 'kit', title: 'Pack an emergency kit',
          tip: 'Safety pins, double-sided tape, touch-up make-up, pain relief, a charger and something to eat.' },
        { id: 'remind', title: 'Remind your wali and witnesses', needs: 'nikah',
          tip: 'NRICs in hand, and early. If you’re 15 minutes late, the Kadi may leave and come back when he’s free.' }
      ]
    },
    {
      id: 'raikan', name: 'Raikan', means: 'celebrate', aim: -60,
      motif: 'rebung', motifName: 'pucuk rebung', motifMeans: 'bamboo shoots',
      goal: 'Be there for the day, then close it off properly.',
      reached: 'Selamat pengantin baru. Your cloth is whole.',
      tasks: [
        { id: 'married', title: 'Get married',
          tip: 'Eat something. Hold hands. Leave your phone with someone else.' },
        { id: 'thanks', title: 'Thank everyone who carried you',
          tip: 'Helpers first, then vendors. A kind review means a lot to a small business.' },
        { id: 'settle', title: 'Settle the last payments', tool: 'money', form: 'owed',
          tip: 'Check the balances while the day is still fresh.' },
        { id: 'gallery', title: 'Collect your photos and film',
          tip: 'Four to eight weeks is usual. Back them up in two places.' },
        { id: 'address', title: 'Update your address', form: 'address',
          tip: 'Only if you’re moving. Tell ICA first, then everyone who posts you things.' },
        { id: 'honeymoon', title: 'Go on your honeymoon', form: 'honeymoon', needs: 'honeymoon',
          tip: 'Check both passports early.' }
      ]
    }
  ],

  /* ---------- money and vendors ----------
     One list feeds both pages, so a price is only ever typed once.
     vendor: the name on the Vendors page (leave it out for things you buy)
     share:  its weight in the suggested split                               */
  lines: [
    { id: 'venue',     item: 'Venue',                 group: 'Venue and food',        vendor: 'Venue',           share: 26 },
    { id: 'catering',  item: 'Catering',              group: 'Venue and food',        vendor: 'Caterer',         share: 28 },
    { id: 'photo',     item: 'Photography',           group: 'Photo, film and stage', vendor: 'Photographer',    share: 8 },
    { id: 'video',     item: 'Videography',           group: 'Photo, film and stage', vendor: 'Videographer',    share: 5 },
    { id: 'emcee',     item: 'Emcee',                 group: 'Photo, film and stage', vendor: 'Emcee',           share: 2 },
    { id: 'kompang',   item: 'Kompang',               group: 'Photo, film and stage', vendor: 'Kompang',         share: 1.5, needs: 'kompang' },
    { id: 'bridal',    item: 'Bride’s outfits',       group: 'Outfits and beauty',    vendor: 'Bridal boutique', share: 9 },
    { id: 'groom',     item: 'Groom’s outfits',       group: 'Outfits and beauty',    vendor: 'Groom’s tailor',  share: 3 },
    { id: 'mua',       item: 'Bride’s make-up',       group: 'Outfits and beauty',    vendor: 'Make-up artist',  share: 3 },
    { id: 'mua2',      item: 'Groom’s make-up',       group: 'Outfits and beauty',    vendor: 'Groom’s make-up artist', share: 1 },
    { id: 'henna',     item: 'Henna',                 group: 'Outfits and beauty',    vendor: 'Henna artist',    share: 1, needs: 'henna' },
    { id: 'kadi',      item: 'Registration and Kadi', group: 'Nikah and tradition',   share: 1, needs: 'nikah' },
    { id: 'rings',     item: 'Rings',                 group: 'Nikah and tradition',   share: 4 },
    { id: 'trays',     item: 'Hantaran trays',        group: 'Nikah and tradition',   share: 2.5, needs: 'hantaran' },
    { id: 'decor',     item: 'Pelamin and flowers',   group: 'Guests and decor',      vendor: 'Decorator',       share: 10 },
    { id: 'invites',   item: 'Invitations',           group: 'Guests and decor',      share: 1 },
    { id: 'gifts',     item: 'Door gifts',            group: 'Guests and decor',      share: 2.5 },
    { id: 'cake',      item: 'Wedding cake',          group: 'Guests and decor',      vendor: 'Baker',           share: 1.5, needs: 'cake' },
    { id: 'transport', item: 'Transport',             group: 'Everything else',       share: 1 },
    { id: 'honeymoon', item: 'Honeymoon',             group: 'Everything else',       share: 0, needs: 'honeymoon' },
    { id: 'buffer',    item: 'Buffer for surprises',  group: 'Everything else',       share: 5 }
  ],

  income: [
    { id: 'hantaran', name: 'Hantaran',            needs: 'hantaran' },
    { id: 'family',   name: 'Help from family' },
    { id: 'salam',    name: 'Duit salam, a guess', guess: true }
  ],

  /* ---------- a typical wedding day ----------
     part: prep, nikah, sanding or last                                      */
  day: [
    { t: '14:30', dur: 75,  what: 'Getting ready, with prep photos',            part: 'prep',    who: 'Photographer, make-up artist' },
    { t: '16:00', dur: 25,  what: 'Arrive at the venue, final setup',           part: 'prep',    who: 'All vendors' },
    { t: '16:25', dur: 15,  what: 'Walk in for the nikah, groom first',         part: 'nikah',   who: 'Photographer', needs: 'nikah' },
    { t: '16:40', dur: 20,  what: 'Akad nikah',                                 part: 'nikah',   who: 'Kadi, wali, both witnesses', needs: 'nikah' },
    { t: '17:00', dur: 10,  what: 'Salam, rings and signing the certificate',   part: 'nikah',   who: '', needs: 'nikah' },
    { t: '17:10', dur: 10,  what: 'Salam restu with parents and elders',        part: 'nikah',   who: '', needs: 'nikah' },
    { t: '17:20', dur: 55,  what: 'Change into songket while guests eat',       part: 'sanding', who: 'Make-up artist, emcee' },
    { t: '18:15', dur: 35,  what: 'Walk in with kompang',                       part: 'sanding', who: 'Kompang', needs: 'kompang' },
    { t: '18:15', dur: 35,  what: 'Walk in for the sanding',                    part: 'sanding', who: 'Emcee', needs: '!kompang' },
    { t: '18:50', dur: 10,  what: 'Photos with close family',                   part: 'sanding', who: 'Photographer' },
    { t: '19:00', dur: 55,  what: 'Photos with guests',                         part: 'sanding', who: 'Photographer' },
    { t: '19:55', dur: 15,  what: 'Dinner and speeches',                        part: 'sanding', who: 'Emcee' },
    { t: '20:10', dur: 50,  what: 'Change into your final look',                part: 'last',    who: 'Make-up artist' },
    { t: '21:00', dur: 10,  what: 'Walk in again',                              part: 'last',    who: 'Emcee' },
    { t: '21:10', dur: 5,   what: 'Cut the cake',                               part: 'last',    who: 'Emcee', needs: 'cake' },
    { t: '21:15', dur: 45,  what: 'More photos with family and guests',         part: 'last',    who: 'Photographer' },
    { t: '22:00', dur: 25,  what: 'Mingle, then the last photos on the pelamin', part: 'last',   who: '' },
    { t: '22:25', dur: 5,   what: 'Closing doa and march out',                  part: 'last',    who: '' },
    { t: '22:30', dur: 120, what: 'Outdoor shoot, just the two of you',         part: 'last',    who: 'Photographer', needs: 'shoot' }
  ],
  dayParts: { prep: 'Getting ready', nikah: 'Nikah', sanding: 'Sanding', last: 'Final look' },

  outfits: [
    { who: 'a', look: 'Nikah',          notes: 'Worn for the akad' },
    { who: 'a', look: 'Songket',        notes: 'Worn for the sanding' },
    { who: 'a', look: 'Final look',     notes: 'Western or modern' },
    { who: 'b', look: 'Nikah',          notes: '' },
    { who: 'b', look: 'Songket',        notes: 'Matched for the sanding' }
  ],
  outfitHow: ['Bridal package', 'Rent', 'Buy', 'Tailor-made', 'Reworked from family'],

  helperRoles: ['Bridesmaid', 'Groomsman', 'Usher', 'Driver', 'Flower girl', 'Ring bearer', 'Family contact', 'Social media'],
  jobs: [
    'Drive the two of you: home, venue, outdoor shoot',
    'Drive the photo team and make-up artist',
    'Collect the flowers, trays, cake and door gifts',
    'Hold the ICs, certificate and envelopes',
    'Know the VIPs and seat them',
    'Be the contact for both families',
    'Keep the emcee and vendors on time',
    'Call names for the family photos'
  ],

  /* ---------- nikah: checked against marriage.gov.sg ---------- */
  nikah: {
    checked: '28 December 2026',
    source: 'https://www.marriage.gov.sg/muslim/marriage-process',
    noticeDays: 21,          // earliest nikah after applying
    validDays: 150,          // how long an application lasts
    fee: 39, feeForeign: 128, feeChange: 15, changeBy: 8,
    docs: [
      { id: 'ids',    name: 'NRICs or passports for the bride, groom, wali, bride’s mother and both witnesses' },
      { id: 'births', name: 'Birth certificates for the bride and groom' },
      { id: 'parents', name: 'The marriage certificate of the bride’s parents' },
      { id: 'details', name: 'The date, time and venue, plus your maskahwin and hantaran' },
      { id: 'card',   name: 'A credit or debit card' }
    ],
    more: ['your nikah is held outside ROMM', 'one of you is a foreigner or a work permit holder', 'either of you has been married before',
           'the bride is adopted', 'the wali is abroad', 'either of you is a convert'],
    day: ['NRICs or passports for the bride, groom, wali and both witnesses', 'The maskahwin', 'Formal or traditional clothes, because the Kadi can decline if he feels it isn’t fitting']
  }
};
