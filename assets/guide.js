/* ==========================================================================
   THE GUIDE: the front page, checkpoints, prices, photos and links live here.

   Making your own version? This is the only file you need to edit.
   Change the text between the quote marks, keep the commas, save, refresh.

     title: ['Hold', 'the date.']   the second half is set in italics
     needs: 'cake'      shows a task only if the couple has that in their day
     cost: [300, 800]   a price range in dollars
     costEach: [1, 5]   a price range per guest
     ask: [ ... ]       questions to put to a vendor before booking
   ========================================================================== */
window.GUIDE = {

  /* ---------- who made this copy ---------- */
  brand: {
    name: 'natsuku',
    kanji: '懐く',
    meaning: 'to grow fond of; to hold dear',
    motto: 'To be fondly remembered.',
    line: 'Wedding photography in Singapore',
    website: 'https://natsukuco.github.io/website/',
    instagram: 'https://instagram.com/natsuku.co',
    instagramName: '@natsuku.co',
    rates: 'https://natsukuco.github.io/natsukutwlcollab/',
    home: 'https://natsukuco.github.io/aiweddingplanner/',
    repo: 'https://github.com/natsukuco/aiweddingplanner'
  },

  /* ---------- the front page ---------- */
  front: {
    label: 'A free wedding guide',
    title: ['Plan the day you’ll', 'fondly remember.'],
    sub: 'Seven checkpoints, from the first conversation to the last thank-you.',
    statement: ['Church, temple, mosque, ballroom or void deck,', 'the order of things is much the same.'],
    about: ['So we don’t guess which one is yours. Name your own ceremonies, choose your own registry, and set aside whatever doesn’t apply. The plan fits itself around what’s left.',
            'There’s nothing to sign up for. Your plan stays on this device until you share it, and you can keep a copy for good.'],
    develops: ['Each checkpoint is a photograph.', 'It develops as you go.'],
    contents: ['In', 'seven parts.'],
    rest: ['And a page for', 'everything else.'],
    end: ['It starts with', 'a date.']
  },

  /* ---------- photographs ----------
     They load from Natsuku's own website, so they aren't part of this repo:
     they're of real couples. For your own version, change `base` to a folder
     of yours and list your files here. Without photos the pages fall back to
     plain colour, and everything still works.
     w: the widths each file comes in, as name-WIDTH.webp
     hero is the front page. cover is on the couple's own cover until they
     choose a photo of themselves.                                           */
  photos: {
    base: '../website/assets/img/',
    credit: 'Photograph by natsuku',
    hero:      { file: 'ts-night',     w: [960, 1600, 2400], alt: 'Two people dancing under a street lamp at night, with the city behind them', tall: { file: 'ts-lamp', w: [600, 1200] } },
    cover:     { file: 'he-veil',      w: [960, 1600, 2400], alt: 'A couple close together under one veil, lit from the side in the dark', tall: { file: 'he-veil-v', w: [600, 1200] } },
    agree:     { file: 'ra-hands',     w: [720, 1440], alt: 'One person holding another’s hands in their lap' },
    book:      { file: 'rs-stairs-bw', w: [720, 1440], alt: 'A couple small against a wide flight of steps, in black and white' },
    style:     { file: 'ra-bouquet',   w: [720, 1440], alt: 'A bouquet of coral roses against white lace' },
    register:  { file: 'rs-ring',      w: [720, 1440], alt: 'A ring going onto a finger' },
    invite:    { file: 'ts-vinyl',     w: [720, 1440], alt: 'Vinyl records signed by wedding guests' },
    arrange:   { file: 'hf-boardwalk', w: [600, 1200], alt: 'A couple turning together on a boardwalk under a wide sky', at: '50% 82%' },
    celebrate: { file: 'ts-dance',     w: [600, 1200], alt: 'A first dance in a ballroom', at: '50% 62%' }
  },

  /* ---------- ceremonies ----------
     Suggestions only. A couple can pick any, none or several, and type their
     own, and the rest of the plan uses whatever they called it.             */
  ceremonies: ['Buddhist blessing', 'Church wedding', 'Civil solemnisation', 'Hindu ceremony', 'Nikah', 'Sikh ceremony', 'Tea ceremony'],

  /* ---------- the parts of a wedding a couple can switch on or off ---------- */
  parts: [
    { id: 'cake',      name: 'Wedding cake',  note: 'something to cut together' },
    { id: 'shoot',     name: 'Outdoor shoot', note: 'an hour with just the two of you' },
    { id: 'honeymoon', name: 'Honeymoon',     note: 'planned with the wedding' }
  ],

  /* ---------- the seven checkpoints ----------
     aim: days before the wedding to finish by, for a year-long plan.
     Shorter plans are squeezed to fit.                                       */
  checkpoints: [
    {
      id: 'agree', name: 'Agree', title: ['Agree on', 'what matters.'], aim: 330,
      goal: 'Settle the date, the money and the three things you’d never give up.',
      reached: ['You want the same wedding.', 'That’s the hardest thing to fix later.'],
      tasks: [
        { id: 'date', title: 'Set your date', form: 'date',
          tip: 'No firm date yet? Put your best guess. Every deadline here moves with it.' },
        { id: 'must', title: 'Pick three things you’d never give up', form: 'must',
          tip: 'Write your lists apart, then compare. The places you differ are the useful part.' },
        { id: 'families', title: 'Talk to both families', form: 'families',
          tip: 'Ask what they’d love to see, what they expect, and who’s paying for what. Do it early, and in person.' },
        { id: 'cers', title: 'Choose your ceremonies', form: 'cers',
          tip: 'One, several or none. Call them what your families call them, and the rest of your plan will too.' },
        { id: 'count', title: 'Agree on a guest number', form: 'count',
          tip: 'This one number decides your venue, your food and most of your budget.' },
        { id: 'budget', title: 'Agree on a total you can live with', form: 'budget',
          tip: 'Be honest rather than hopeful. Leave cash gifts out of the sum, because nobody can promise you those.',
          fact: 'Most hotel or restaurant weddings of 15 to 25 tables land between $30,000 and $60,000.' },
        { id: 'split', title: 'Give every dollar a job', form: 'split', tool: 'money',
          tip: 'Start with a suggested split, then change what doesn’t fit. Your three must-haves get a bigger share.' }
      ]
    },
    {
      id: 'book', name: 'Book', title: ['Hold', 'the date.'], aim: 270,
      goal: 'Book the people and places that only take one wedding a day.',
      reached: ['Your date is held.', 'Everyone who matters has it in their calendar.'],
      tasks: [
        { id: 'venue', title: 'Book your venue', vendor: 'venue',
          tip: 'Stand in the actual room before you pay, at the time of day you’d use it. Deposits rarely come back.',
          ask: ['How many guests does it really hold, seated?',
                'What’s in the price: service charge, GST, parking, corkage?',
                'Can we bring our own caterer, photographer and decorator?',
                'How early can we get in to set up?',
                'Is there a quiet room for changing, prayer or a tired grandparent?',
                'What happens to the deposit if we have to move the date?'] },
        { id: 'catering', title: 'Book your food', vendor: 'catering', costEach: [20, 240], costNote: 'from a buffet to a hotel banquet',
          tip: 'If your venue does the food, put the whole price on one line and set the other aside. Ask for a tasting either way.',
          ask: ['Can you cook for all our guests: halal, vegetarian, no beef, allergies?',
                'Is there a minimum spend, or a minimum number of tables?',
                'Is the tasting included, and for how many of us?',
                'When do you need the final number?'] },
        { id: 'lead', title: 'Book who’s leading each ceremony', form: 'leads', needs: 'cers',
          tip: 'Ask what they need from you, and by when: documents, a rehearsal, anything to bring.',
          ask: ['How long will it take, from start to finish?',
                'Is there a rehearsal?',
                'Is there anything our guests should wear, or know?',
                'Where can our photographer stand, and is there anything we shouldn’t photograph?'] },
        { id: 'photo', title: 'Book your photographer', vendor: 'photo', cost: [900, 5500], promo: true,
          tip: 'Don’t judge by the feed. Ask for one full wedding, start to finish.',
          ask: ['Can we see a full gallery, not only the highlights?',
                'Will you be the one shooting on the day?',
                'Have you photographed a ceremony like ours?',
                'When will we get the edited photos, and are they full resolution?',
                'Can we see work shot in light like our venue’s?'] },
        { id: 'video', title: 'Book your videographer', vendor: 'video', cost: [1000, 4500],
          tip: 'Ask if they’ve worked with your photographer before. Teams who know each other stay out of each other’s frame.',
          ask: ['Can we watch a full-length film as well as a highlight reel?',
                'How many people will be filming?',
                'Is the music licensed, and can we post it?'] },
        { id: 'attire', title: 'Book your outfits', vendor: 'attire', cost: [550, 6000],
          tip: 'Check exactly what a package covers, and drop anything you won’t use.',
          ask: ['Is it rental, made to measure or ready to buy?',
                'How many changes does the package cover?',
                'What do alterations and late returns cost?',
                'Can we bring our own make-up artist?'] },
        { id: 'decor', title: 'Choose your flowers and decor', vendor: 'decor', cost: [2000, 7000], costNote: 'though many banquets include some',
          tip: 'Bring pictures of your outfits. Whatever’s behind you ends up in most of the photos.',
          ask: ['What can move from the ceremony to the reception?',
                'Who sets up, and who clears it away?'] },
        { id: 'emcee', title: 'Book your emcee', vendor: 'emcee', cost: [300, 800],
          tip: 'Give them the full day plan. Rooms go quiet while you change, and a good emcee fills them.',
          ask: ['Which languages can you host in?',
                'Can we hear you host a real wedding?'] },
        { id: 'music', title: 'Book your music', vendor: 'music',
          tip: 'A band, a DJ, a cousin with a good playlist. Check what sound system the venue already has.' }
      ]
    },
    {
      id: 'style', name: 'Style', title: ['Choose', 'how it looks.'], aim: 150,
      goal: 'Settle every outfit, ring and detail, from the ceremony to the last dance.',
      reached: ['You know what you’re wearing.', 'Now stop scrolling for ideas.'],
      tasks: [
        { id: 'looks', title: 'Plan each outfit', tool: 'outfits',
          tip: 'Most couples have two or three. Allow close to an hour away from your guests for each change.' },
        { id: 'beauty', title: 'Book hair and make-up', vendor: 'beauty', cost: [450, 1500],
          tip: 'Ask for photos from a whole wedding day, and do a trial if you can.',
          ask: ['Have you worked with our skin tones and hair types?',
                'Can you do our headpiece, veil, turban or covering?',
                'Will you stay for touch-ups and outfit changes?',
                'Is there an overtime rate?'] },
        { id: 'rings', title: 'Order your rings', line: 'rings', cost: [500, 5000],
          tip: 'Allow 4 to 6 weeks if they’re custom-made.' },
        { id: 'needs', title: 'Gather what each ceremony needs', form: 'needs', needs: 'cers',
          tip: 'Readings, offerings, garlands, a tea set, the right cloth. Both families will know things the internet doesn’t.' },
        { id: 'cake', title: 'Order the cake', vendor: 'cake', cost: [200, 600], needs: 'cake',
          tip: 'Settle the design, the flavour, and who’s getting it to the venue.' },
        { id: 'fittings', title: 'Go for your fittings',
          tip: 'Plan on two if you can. Bring the shoes you’ll wear.' }
      ]
    },
    {
      id: 'register', name: 'Register', title: ['Make it', 'official.'], aim: 75,
      goal: 'Get the paperwork approved, because it isn’t legal without it.',
      reached: ['It’s official.', 'The registry knows your names.'],
      tasks: [
        { id: 'registry', title: 'Choose your registry', form: 'registry',
          tip: 'In Singapore, two Muslims marry through ROMM. Everyone else marries through ROM.' },
        { id: 'course', title: 'Prepare for the marriage, too',
          tip: 'Take the Our Marriage Journey quiz together, then look at a preparation course. It’s optional if you’re both 21 or over, and eligible couples get a $170 rebate.',
          links: [['See the courses', 'https://www.marriage.gov.sg/marriage-programmes']] },
        { id: 'wali', title: 'Get your wali’s consent', needs: 'romm',
          tip: 'The wali is the bride’s lawful guardian, usually her father. If he can’t act, ROMM follows a set order and asks for proof, so call them early.' },
        { id: 'people', title: 'Settle your solemniser and witnesses', form: 'people', needs: 'reg',
          tip: { '': 'You’ll need a licensed solemniser and two witnesses over 21. Choose your registry first, and we’ll show you exactly who.',
                 rom: 'Two witnesses, both over 21, there in person. Marrying outside ROM? Invite a licensed solemniser through the portal when you apply, and wait for their yes.',
                 romm: 'You pick a Kadi or Naib Kadi from the available list when you apply, and popular dates go first. Your witnesses are two Muslim men above 21. The minimum maskahwin is $100 cash, or a gift such as a ring.' } },
        { id: 'docs', title: 'Gather your documents', form: 'docs', tool: 'registry', needs: 'reg',
          tip: 'The registry asks for these with the application itself, so have them ready first.' },
        { id: 'apply', title: 'Apply to marry', form: 'apply', tool: 'registry', needs: 'reg',
          tip: { '': 'Whichever registry you use, apply at least 21 days before the ceremony.',
                 rom: 'It costs $42 if either of you is a citizen or PR, and $380 if you’re both foreigners.',
                 romm: 'It costs $39 if either of you is a citizen or PR, and $128 if you’re both foreigners.' } },
        { id: 'meet', title: 'Meet your Kadi', needs: 'romm',
          tip: 'It’s a face-to-face session called Bersamamu. He stays in touch through your first two years of marriage as well.' },
        { id: 'declare', title: 'Make your declaration', needs: 'reg',
          tip: { '': 'You’ll both confirm your details before the licence is issued, online or in person.',
                 rom: 'If you’re both 21 or over, marrying for the first time, and applied together with Singpass, you can do it online. Finish at least 10 days before. Otherwise it’s an appointment, in person or by video.',
                 romm: 'The couple and the wali verify their details. If you’re eligible you can do it online. Otherwise it’s a video call or a visit.' } }
      ]
    },
    {
      id: 'invite', name: 'Invite', title: ['Gather', 'your people.'], aim: 35,
      goal: 'Know who’s coming, and who’s helping.',
      reached: ['Your people know', 'where to be.'],
      tasks: [
        { id: 'list', title: 'Finish your guest list', tool: 'guests', form: 'list',
          tip: 'One line per household is enough: Aunty Mei + 3.' },
        { id: 'invites', title: 'Send the invitations', line: 'invites', cost: [150, 500],
          tip: 'Six to eight weeks before is about right. Say what to wear, and ask about food.' },
        { id: 'rsvp', title: 'Chase the replies', tool: 'guests', form: 'rsvp',
          tip: 'Push hardest in the last two weeks. You pay for every chair, filled or not.' },
        { id: 'gifts', title: 'Sort out favours', line: 'gifts', costEach: [1, 5],
          tip: 'Order a few more than your headcount, and call in friends for a packing night.' },
        { id: 'two', title: 'Choose two people to run the day', form: 'two',
          tip: 'Calm and decisive. That isn’t always your closest friend.' },
        { id: 'jobs', title: 'Give each helper a job', tool: 'helpers',
          tip: 'You can’t run your own wedding. Write down who does what, so nobody has to ask you on the day.' },
        { id: 'transport', title: 'Plan the transport', line: 'transport',
          tip: 'Cover the two of you, the photo team and the make-up artist. Have one driver who does nothing else.' }
      ]
    },
    {
      id: 'arrange', name: 'Arrange', title: ['Set', 'the day.'], aim: 4,
      goal: 'Get the whole day onto one page, and into the hands of everyone working it.',
      reached: ['Nothing left to organise.', 'Go and rest.'],
      tasks: [
        { id: 'plan', title: 'Build your day, hour by hour', tool: 'day',
          tip: 'We’ve filled in a typical day around your ceremonies. Change what doesn’t fit yours.' },
        { id: 'confirm', title: 'Confirm every vendor', tool: 'vendors',
          tip: 'Send each one the time, the address and what’s still owed.' },
        { id: 'share', title: 'Share the day plan', form: 'share',
          tip: 'Your two right hands, the emcee and every vendor should be looking at the same page.' },
        { id: 'head', title: 'Give the final guest number', form: 'head',
          tip: 'Your caterer or venue will tell you when: anywhere from three days to two weeks before. Send food needs with it.' },
        { id: 'envelope', title: 'Prepare the envelopes',
          tip: 'Balances due on the day, and a thank-you for whoever’s marrying you. Label each one, and give them all to one person.' },
        { id: 'kit', title: 'Pack an emergency kit',
          tip: 'Safety pins, double-sided tape, touch-up make-up, pain relief, a charger and something to eat.' },
        { id: 'remind', title: 'Remind your witnesses', needs: 'reg',
          tip: { '': 'NRICs or passports in hand, and early.', rom: 'NRICs or passports in hand, and early.',
                 romm: 'Your wali, too. NRICs in hand, and early. If you’re 15 minutes late, the Kadi may leave and come back when he’s free.' } }
      ]
    },
    {
      id: 'celebrate', name: 'Celebrate', title: ['Be there', 'for all of it.'], aim: -60,
      goal: 'Enjoy the day, then close it off properly.',
      reached: ['Every picture is developed.', 'Keep them somewhere you’ll look.'],
      tasks: [
        { id: 'married', title: 'Get married',
          tip: 'Eat something. Hold hands. Leave your phone with someone else.' },
        { id: 'thanks', title: 'Thank everyone who carried you',
          tip: 'Helpers first, then vendors. A kind review means a lot to a small business.' },
        { id: 'settle', title: 'Settle the last payments', tool: 'money', form: 'owed',
          tip: 'Check the balances while the day is still fresh.' },
        { id: 'gallery', title: 'Collect your photos and film',
          tip: 'Four to eight weeks is usual. Back them up in two places, and print the ones you love.' },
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
    { id: 'venue',     item: 'Venue',                     group: 'Place and food',         vendor: 'Venue',                    share: 16 },
    { id: 'catering',  item: 'Food and drink',            group: 'Place and food',         vendor: 'Caterer',                  share: 34 },
    { id: 'photo',     item: 'Photography',               group: 'Photo, film and sound',  vendor: 'Photographer',             share: 8 },
    { id: 'video',     item: 'Film',                      group: 'Photo, film and sound',  vendor: 'Videographer',             share: 5 },
    { id: 'emcee',     item: 'Emcee',                     group: 'Photo, film and sound',  vendor: 'Emcee',                    share: 1.5 },
    { id: 'music',     item: 'Music',                     group: 'Photo, film and sound',  vendor: 'Band or DJ',               share: 2 },
    { id: 'attire',    item: 'Outfits',                   group: 'Outfits and rings',      vendor: 'Boutique or tailor',       share: 10 },
    { id: 'beauty',    item: 'Hair and make-up',          group: 'Outfits and rings',      vendor: 'Hair and make-up artist',  share: 3 },
    { id: 'rings',     item: 'Rings',                     group: 'Outfits and rings',      share: 4 },
    { id: 'ceremony',  item: 'Ceremony and registration', group: 'Ceremony',               share: 2 },
    { id: 'decor',     item: 'Flowers and decor',         group: 'Room and guests',        vendor: 'Florist or decorator',     share: 7 },
    { id: 'invites',   item: 'Invitations',               group: 'Room and guests',        share: 1 },
    { id: 'gifts',     item: 'Favours',                   group: 'Room and guests',        share: 1.5 },
    { id: 'cake',      item: 'Wedding cake',              group: 'Room and guests',        vendor: 'Baker',                    share: 1, needs: 'cake' },
    { id: 'transport', item: 'Transport',                 group: 'Everything else',        share: 1 },
    { id: 'honeymoon', item: 'Honeymoon',                 group: 'Everything else',        share: 0, needs: 'honeymoon' },
    { id: 'buffer',    item: 'Buffer for surprises',      group: 'Everything else',        share: 5 }
  ],

  income: [
    { id: 'family', name: 'Help from family' },
    { id: 'gifts',  name: 'Cash gifts, a guess', guess: true },
    { id: 'other',  name: 'Anything else' }
  ],

  /* ---------- a typical wedding day ----------
     Each ceremony a couple names is added by itself, an hour apart from 11 am.
     part: ready, ceremony, party or after                                   */
  day: [
    { t: '08:30', dur: 90, what: 'Getting ready, with prep photos',          part: 'ready', who: 'Hair and make-up artist, photographer' },
    { t: '10:15', dur: 45, what: 'Travel to the ceremony',                   part: 'ready', who: 'Driver', needs: 'cers' },
    { t: '13:00', dur: 45, what: 'Photos with both families',                part: 'ceremony', who: 'Photographer' },
    { t: '13:45', dur: 120, what: 'Lunch, and a rest',                       part: 'ceremony', who: '' },
    { t: '16:30', dur: 60, what: 'Outdoor shoot, just the two of you',       part: 'party', who: 'Photographer', needs: 'shoot' },
    { t: '18:00', dur: 45, what: 'Arrive at the venue and check the room',   part: 'party', who: 'Emcee, all vendors' },
    { t: '18:45', dur: 45, what: 'Guests arrive',                            part: 'party', who: 'Reception table' },
    { t: '19:30', dur: 15, what: 'First walk-in',                            part: 'party', who: 'Emcee, photographer' },
    { t: '19:45', dur: 40, what: 'Dinner is served',                         part: 'party', who: 'Caterer' },
    { t: '20:25', dur: 45, what: 'Change into your second look',             part: 'party', who: 'Hair and make-up artist, emcee' },
    { t: '21:10', dur: 10, what: 'Second walk-in',                           part: 'party', who: 'Emcee' },
    { t: '21:20', dur: 20, what: 'Speeches and toasts',                      part: 'party', who: 'Emcee' },
    { t: '21:40', dur: 10, what: 'Cut the cake',                             part: 'party', who: 'Emcee', needs: 'cake' },
    { t: '21:50', dur: 40, what: 'Photos with every table',                  part: 'party', who: 'Photographer' },
    { t: '22:30', dur: 20, what: 'Last dance and goodbyes',                  part: 'after', who: '' },
    { t: '22:50', dur: 25, what: 'Pack up, and hand over the envelopes',     part: 'after', who: 'Your two right hands' }
  ],
  dayParts: { ready: 'Getting ready', ceremony: 'The ceremony', party: 'The reception', after: 'Afterwards' },

  outfits: [
    { who: 'a', look: 'Ceremony',  notes: '' },
    { who: 'a', look: 'Reception', notes: '' },
    { who: 'b', look: 'Ceremony',  notes: '' },
    { who: 'b', look: 'Reception', notes: '' }
  ],
  outfitHow: ['Part of a package', 'Rent', 'Buy', 'Tailor-made', 'Reworked from family'],

  helperRoles: ['Bridesmaid', 'Groomsman', 'Usher', 'Driver', 'Runner', 'Reception table', 'Family contact', 'Social media'],
  jobs: [
    'Drive the two of you',
    'Drive the photo team and make-up artist',
    'Collect the flowers, cake and favours',
    'Hold the rings, IDs, certificate and envelopes',
    'Look after the reception table',
    'Seat the elders and important guests',
    'Be the contact for both families',
    'Keep the emcee and vendors on time',
    'Call names for the family photos'
  ],

  /* ---------- the two registries: checked against marriage.gov.sg ---------- */
  checked: '28 December 2026',
  registries: {
    rom: {
      name: 'ROM', full: 'Registry of Marriages', forWho: 'At least one of you isn’t Muslim',
      source: 'https://www.marriage.gov.sg/civil/marriage-process',
      noticeDays: 21, months: 6, lasts: '6 months',
      fee: 42, feeForeign: 380, feeChange: 25, changeBy: 3,
      docs: [
        { id: 'ids',     name: 'NRICs or passports for the two of you and both witnesses' },
        { id: 'details', name: 'The date, time and venue' },
        { id: 'yes',     name: 'Your solemniser’s yes, if you’re marrying outside ROM' },
        { id: 'past',    name: 'Divorce papers, or a late spouse’s death certificate, if either of you has been married before' },
        { id: 'card',    name: 'A credit or debit card' }
      ],
      more: 'If either of you isn’t a citizen or PR, one of you needs to have spent 31 days in a row in Singapore before you apply. The steps also differ if either of you is under 21.',
      day: ['Your NRICs or passports', 'Your two witnesses, with theirs', 'Your rings, if you’re exchanging them', 'A ceremonial certificate, if you’d like one to sign. You can print it from your dashboard']
    },
    romm: {
      name: 'ROMM', full: 'Registry of Muslim Marriages', forWho: 'You’re both Muslim',
      source: 'https://www.marriage.gov.sg/muslim/marriage-process',
      noticeDays: 21, days: 150, lasts: '150 days',
      fee: 39, feeForeign: 128, feeChange: 15, changeBy: 8,
      docs: [
        { id: 'ids',     name: 'NRICs or passports for the bride, groom, wali, bride’s mother and both witnesses' },
        { id: 'births',  name: 'Birth certificates for the bride and groom' },
        { id: 'parents', name: 'The marriage certificate of the bride’s parents' },
        { id: 'details', name: 'The date, time and venue, plus your maskahwin and hantaran' },
        { id: 'card',    name: 'A credit or debit card' }
      ],
      more: 'ROMM asks for extra documents if your nikah is held outside ROMM, one of you is a foreigner or work permit holder, either of you has been married before or is a convert, the bride is adopted, or the wali is abroad. The steps also differ if either of you is under 21.',
      day: ['NRICs or passports for the bride, groom, wali and both witnesses', 'The maskahwin', 'Formal or traditional clothes, because the Kadi can decline if he feels it isn’t fitting']
    }
  }
};
